export interface TranslationResult {
  asmLines: string[];
  originalVmCount: number;
  optimizedVmCount: number;
  optimizationsApplied: string[];
  instructionCount: number;
  errors: string[];
}

function segmentBase(segment: string): string | null {
  switch (segment) {
    case 'local':
      return 'LCL';
    case 'argument':
      return 'ARG';
    case 'this':
      return 'THIS';
    case 'that':
      return 'THAT';
    default:
      return null;
  }
}

export function translateVmToHackAsm(
  rawSource: string,
  options: { optimize: boolean; fileName?: string }
): TranslationResult {
  const fileName = options.fileName || 'Main';
  const rawLines = rawSource
    .split(/\r?\n/)
    .map((line) => line.replace(/\/\/.*$/, '').trim())
    .filter((line) => line.length > 0);

  const originalVmCount = rawLines.length;
  const optimizationsApplied: string[] = [];
  let vmLines = [...rawLines];

  if (options.optimize) {
    // Pass 1: Constant folding for binary ops (push constant A, push constant B, add|sub|and|or)
    const folded: string[] = [];
    for (let i = 0; i < vmLines.length; i++) {
      const a = vmLines[i]?.match(/^push\s+constant\s+(-?\d+)$/);
      const b = vmLines[i + 1]?.match(/^push\s+constant\s+(-?\d+)$/);
      const op = vmLines[i + 2];
      if (a && b && (op === 'add' || op === 'sub' || op === 'and' || op === 'or')) {
        const va = Number(a[1]);
        const vb = Number(b[1]);
        let res = 0;
        if (op === 'add') res = (va + vb) & 0xffff;
        if (op === 'sub') res = (va - vb) & 0xffff;
        if (op === 'and') res = va & vb;
        if (op === 'or') res = va | vb;
        folded.push(`push constant ${res}`);
        optimizationsApplied.push(`Folded: ${va} ${op} ${vb} → push constant ${res}`);
        i += 2;
        continue;
      }
      folded.push(vmLines[i]);
    }
    vmLines = folded;

    // Pass 2: Dead push X / pop X pair elimination
    const cleaned: string[] = [];
    for (let i = 0; i < vmLines.length; i++) {
      const pushM = vmLines[i]?.match(/^push\s+(\S+)\s+(\d+)$/);
      const popM = vmLines[i + 1]?.match(/^pop\s+(\S+)\s+(\d+)$/);
      if (pushM && popM && pushM[1] === popM[1] && pushM[2] === popM[2]) {
        optimizationsApplied.push(`Removed dead pair: push/pop ${pushM[1]} ${pushM[2]}`);
        i += 1;
        continue;
      }
      cleaned.push(vmLines[i]);
    }
    vmLines = cleaned;
  }

  const asmLines: string[] = [];
  const errors: string[] = [];
  let labelCounter = 0;
  let currentFn = 'global';

  const emitPushD = () => {
    asmLines.push('@SP', 'A=M', 'M=D', '@SP', 'M=M+1');
  };
  const emitPopD = () => {
    asmLines.push('@SP', 'AM=M-1', 'D=M');
  };

  for (let idx = 0; idx < vmLines.length; idx++) {
    const cmd = vmLines[idx];
    const parts = cmd.split(/\s+/);
    const op = parts[0];

    asmLines.push(`// ${cmd}`);

    if (op === 'add' || op === 'sub' || op === 'and' || op === 'or') {
      const sym = op === 'add' ? '+' : op === 'sub' ? '-' : op === 'and' ? '&' : '|';
      emitPopD();
      asmLines.push('A=A-1', op === 'sub' ? 'M=M-D' : `M=M${sym}D`);
    } else if (op === 'neg' || op === 'not') {
      asmLines.push('@SP', 'A=M-1', op === 'neg' ? 'M=-M' : 'M=!M');
    } else if (op === 'eq' || op === 'gt' || op === 'lt') {
      const id = labelCounter++;
      const jump = op === 'eq' ? 'JEQ' : op === 'gt' ? 'JGT' : 'JLT';
      emitPopD();
      asmLines.push(
        'A=A-1',
        'D=M-D',
        `@TRUE_${id}`,
        `D;${jump}`,
        '@SP',
        'A=M-1',
        'M=0',
        `@END_${id}`,
        '0;JMP',
        `(TRUE_${id})`,
        '@SP',
        'A=M-1',
        'M=-1',
        `(END_${id})`
      );
    } else if (op === 'push' && parts.length === 3) {
      const seg = parts[1];
      const val = Number(parts[2]);
      if (Number.isNaN(val)) {
        errors.push(`Line ${idx + 1}: Invalid index "${parts[2]}" in "${cmd}".`);
        continue;
      }
      if (seg === 'constant') {
        asmLines.push(`@${Math.abs(val)}`, val < 0 ? 'D=-A' : 'D=A');
        emitPushD();
      } else if (segmentBase(seg)) {
        const base = segmentBase(seg)!;
        asmLines.push(`@${val}`, 'D=A', `@${base}`, 'A=D+M', 'D=M');
        emitPushD();
      } else if (seg === 'temp') {
        asmLines.push(`@${5 + val}`, 'D=M');
        emitPushD();
      } else if (seg === 'pointer') {
        asmLines.push(val === 0 ? '@THIS' : '@THAT', 'D=M');
        emitPushD();
      } else if (seg === 'static') {
        asmLines.push(`@${fileName}.${val}`, 'D=M');
        emitPushD();
      } else {
        errors.push(`Line ${idx + 1}: Unknown segment "${seg}".`);
      }
    } else if (op === 'pop' && parts.length === 3) {
      const seg = parts[1];
      const val = Number(parts[2]);
      if (Number.isNaN(val)) {
        errors.push(`Line ${idx + 1}: Invalid index "${parts[2]}" in "${cmd}".`);
        continue;
      }
      if (segmentBase(seg)) {
        const base = segmentBase(seg)!;
        asmLines.push(`@${val}`, 'D=A', `@${base}`, 'D=D+M', '@R13', 'M=D');
        emitPopD();
        asmLines.push('@R13', 'A=M', 'M=D');
      } else if (seg === 'temp') {
        emitPopD();
        asmLines.push(`@${5 + val}`, 'M=D');
      } else if (seg === 'pointer') {
        emitPopD();
        asmLines.push(val === 0 ? '@THIS' : '@THAT', 'M=D');
      } else if (seg === 'static') {
        emitPopD();
        asmLines.push(`@${fileName}.${val}`, 'M=D');
      } else {
        errors.push(`Line ${idx + 1}: Cannot pop to segment "${seg}".`);
      }
    } else if (op === 'label' && parts[1]) {
      asmLines.push(`(${currentFn}$${parts[1]})`);
    } else if (op === 'goto' && parts[1]) {
      asmLines.push(`@${currentFn}$${parts[1]}`, '0;JMP');
    } else if (op === 'if-goto' && parts[1]) {
      emitPopD();
      asmLines.push(`@${currentFn}$${parts[1]}`, 'D;JNE');
    } else if (op === 'function' && parts[1]) {
      currentFn = parts[1];
      const nVars = Number(parts[2] || 0);
      asmLines.push(`(${currentFn})`);
      for (let k = 0; k < nVars; k++) {
        asmLines.push('D=0');
        emitPushD();
      }
    } else if (op === 'call' && parts[1]) {
      const target = parts[1];
      const nArgs = Number(parts[2] || 0);
      const retLabel = `${currentFn}$ret.${labelCounter++}`;
      asmLines.push(`@${retLabel}`, 'D=A');
      emitPushD();
      for (const reg of ['LCL', 'ARG', 'THIS', 'THAT']) {
        asmLines.push(`@${reg}`, 'D=M');
        emitPushD();
      }
      asmLines.push('@SP', 'D=M', `@${5 + nArgs}`, 'D=D-A', '@ARG', 'M=D');
      asmLines.push('@SP', 'D=M', '@LCL', 'M=D');
      asmLines.push(`@${target}`, '0;JMP', `(${retLabel})`);
    } else if (op === 'return') {
      asmLines.push(
        '@LCL', 'D=M', '@R13', 'M=D',
        '@5', 'A=D-A', 'D=M', '@R14', 'M=D',
        '@SP', 'AM=M-1', 'D=M', '@ARG', 'A=M', 'M=D',
        '@ARG', 'D=M+1', '@SP', 'M=D',
        '@R13', 'AM=M-1', 'D=M', '@THAT', 'M=D',
        '@R13', 'AM=M-1', 'D=M', '@THIS', 'M=D',
        '@R13', 'AM=M-1', 'D=M', '@ARG', 'M=D',
        '@R13', 'AM=M-1', 'D=M', '@LCL', 'M=D',
        '@R14', 'A=M', '0;JMP'
      );
    } else {
      errors.push(`Line ${idx + 1}: Unrecognized VM command "${cmd}".`);
    }
  }

  const instructionCount = asmLines.filter(
    (l) => !l.startsWith('//') && !l.startsWith('(')
  ).length;

  return {
    asmLines,
    originalVmCount,
    optimizedVmCount: vmLines.length,
    optimizationsApplied,
    instructionCount,
    errors,
  };
}
