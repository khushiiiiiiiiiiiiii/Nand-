import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

function DiagramFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-[#050B1C] border border-sky-400/22 overflow-hidden glow-frame">
      <div className="px-5 py-3.5 border-b border-sky-400/12 bg-[#071026]/85 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <span className="text-sm font-semibold text-white">{title}</span>
        <span className="text-xs text-sky-300/85">{subtitle}</span>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </div>
  );
}

/* 1.1 VM Command Taxonomy Explorer */
function VmTaxonomyDiagram() {
  const [cat, setCat] = useState<'arith' | 'mem' | 'flow' | 'fn'>('arith');
  const data = {
    arith: {
      stackBefore: ['15', '3'],
      op: 'sub',
      stackAfter: ['12'],
      note: 'Pops y=3 (top), pops x=15, computes x - y = 12, pushes 12.',
      cmds: ['add', 'sub', 'neg', 'eq', 'gt', 'lt', 'and', 'or', 'not'],
    },
    mem: {
      stackBefore: ['42'],
      op: 'pop local 1',
      stackAfter: [],
      note: 'Writes top of stack (42) into RAM[LCL + 1] and decrements SP.',
      cmds: ['constant', 'local', 'argument', 'this', 'that', 'temp', 'pointer', 'static'],
    },
    flow: {
      stackBefore: ['-1 (true)'],
      op: 'if-goto LOOP',
      stackAfter: [],
      note: 'Pops condition; if value ≠ 0, jumps to label inside current function.',
      cmds: ['label name', 'goto name', 'if-goto name'],
    },
    fn: {
      stackBefore: ['arg0', 'arg1'],
      op: 'call Math.max 2',
      stackAfter: ['retAddr', 'LCL', 'ARG', 'THIS', 'THAT'],
      note: 'Saves 5-word caller frame, shifts ARG = SP - 5 - 2, sets LCL = SP, jumps.',
      cmds: ['function f k', 'call f n', 'return'],
    },
  }[cat];

  return (
    <DiagramFrame title="Interactive VM Command Taxonomy" subtitle="Click any command family">
      <div className="flex flex-wrap gap-1.5 mb-6">
        {[
          { id: 'arith', label: 'Arithmetic / Logic' },
          { id: 'mem', label: 'Memory Access' },
          { id: 'flow', label: 'Branching' },
          { id: 'fn', label: 'Function Calls' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setCat(t.id as typeof cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              cat === t.id
                ? 'bg-sky-400 text-[#03060E] font-semibold'
                : 'bg-[#0B1633] text-slate-300 hover:text-white border border-sky-400/15'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
        <div className="md:col-span-3 rounded-xl bg-[#09132B] border border-sky-400/18 p-4">
          <p className="text-[11px] text-slate-400 mb-2">Stack Before</p>
          <div className="space-y-1.5 font-mono text-xs">
            {data.stackBefore.length === 0 ? (
              <div className="text-slate-500 text-center py-3">(empty)</div>
            ) : (
              data.stackBefore.map((v, i) => (
                <div key={i} className="px-3 py-2 rounded-lg bg-sky-500/12 border border-sky-400/25 text-sky-100 text-center">
                  {v}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="md:col-span-5 text-center space-y-3 py-2">
          <div className="inline-block px-4 py-2 rounded-xl bg-sky-400/18 border border-sky-300/45 font-mono text-sm font-semibold text-sky-200 glow-bar">
            {data.op}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed max-w-xs mx-auto">{data.note}</p>
          <p className="text-[11px] font-mono text-sky-300/75">{data.cmds.join(' · ')}</p>
        </div>

        <div className="md:col-span-3 rounded-xl bg-[#09132B] border border-sky-400/18 p-4">
          <p className="text-[11px] text-slate-400 mb-2">Stack After</p>
          <div className="space-y-1.5 font-mono text-xs">
            {data.stackAfter.length === 0 ? (
              <div className="text-slate-500 text-center py-3">(popped)</div>
            ) : (
              data.stackAfter.map((v, i) => (
                <div key={i} className="px-3 py-2 rounded-lg bg-indigo-500/16 border border-indigo-400/35 text-indigo-100 text-center">
                  {v}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DiagramFrame>
  );
}

/* 1.2 Step-by-Step Call Stack Frame Tracer */
function CallStackTracer() {
  const steps = [
    {
      label: '1. Push args',
      desc: 'Caller pushes nArgs (here 1 argument: n = 3) onto the stack before jumping.',
      slots: [
        { name: 'Main locals', ptr: 'caller LCL', cls: 'bg-[#09132B] border-sky-400/15 text-slate-300' },
        { name: 'arg 0 = 3', ptr: 'SP - 1', cls: 'bg-sky-500/20 border-sky-300/45 text-sky-100' },
      ],
    },
    {
      label: '2. Save frame (5 words)',
      desc: 'VM pushes return address, LCL, ARG, THIS, and THAT so caller state stays completely safe.',
      slots: [
        { name: 'Main locals', ptr: '', cls: 'bg-[#09132B] border-sky-400/15 text-slate-400' },
        { name: 'arg 0 = 3', ptr: 'ARG →', cls: 'bg-sky-500/15 border-sky-400/30 text-sky-100' },
        { name: 'return-address', ptr: 'FRAME - 5', cls: 'bg-indigo-500/18 border-indigo-400/40 text-indigo-100' },
        { name: 'saved LCL, ARG, THIS, THAT', ptr: 'FRAME - 4..1', cls: 'bg-[#0D1A3A] border-sky-400/25 text-slate-200' },
      ],
    },
    {
      label: '3. Reposition LCL & ARG',
      desc: 'Set ARG = SP - 5 - nArgs, LCL = SP, initialize callee locals to 0, jump to Fact.n.',
      slots: [
        { name: 'arg 0 = 3', ptr: 'new ARG →', cls: 'bg-sky-500/18 border-sky-300/40 text-sky-100' },
        { name: 'return-addr + 4 saved ptrs', ptr: 'saved frame', cls: 'bg-indigo-500/15 border-indigo-400/30 text-indigo-100' },
        { name: 'local 0 = 0 (initialized)', ptr: 'new LCL / FRAME →', cls: 'bg-cyan-500/18 border-cyan-300/45 text-cyan-100' },
        { name: 'callee working stack', ptr: 'SP →', cls: 'bg-[#09132B] border-sky-400/20 text-slate-300' },
      ],
    },
    {
      label: '4. Save retAddr & *ARG = pop()',
      desc: 'CRITICAL: Save R14 = *(FRAME - 5) FIRST, then overwrite *ARG with the return value (6).',
      slots: [
        { name: 'return value = 6', ptr: '*ARG = pop()', cls: 'bg-emerald-500/18 border-emerald-400/45 text-emerald-100' },
        { name: 'R14 = return-address', ptr: 'SP = ARG + 1 →', cls: 'bg-indigo-500/18 border-indigo-400/35 text-indigo-100' },
        { name: 'restoring THAT, THIS, ARG, LCL', ptr: 'from FRAME-1..-4', cls: 'bg-[#09132B] border-sky-400/15 text-slate-400' },
      ],
    },
    {
      label: '5. Unwind & jump back',
      desc: 'All 4 caller pointers restored. Jump to R14. Caller sees ONLY the return value (6) on top of its stack!',
      slots: [
        { name: 'Main locals (intact)', ptr: 'LCL restored →', cls: 'bg-[#09132B] border-sky-400/20 text-slate-200' },
        { name: '6 (returned answer)', ptr: 'top of stack / SP-1', cls: 'bg-sky-400/25 border-sky-300/60 text-white font-semibold' },
      ],
    },
  ];
  const [step, setStep] = useState(0);
  const current = steps[step];

  return (
    <DiagramFrame title="Interactive Call Stack & Frame Pointer Tracer" subtitle={`Step ${step + 1} of ${steps.length}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <span className="text-sm font-medium text-sky-200">{current.label}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="p-2 rounded-lg bg-[#0A142C] border border-sky-400/20 text-slate-200 disabled:opacity-40 cursor-pointer"
            aria-label="Previous step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
            disabled={step === steps.length - 1}
            className="p-2 rounded-lg bg-sky-400 text-[#03060E] disabled:opacity-40 cursor-pointer"
            aria-label="Next step"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-300 mb-5 leading-relaxed">{current.desc}</p>

      <div className="space-y-2 max-w-xl mx-auto font-mono text-xs">
        {current.slots.map((slot, i) => (
          <div key={i} className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${slot.cls}`}>
            <span>{slot.name}</span>
            <span className="text-[11px] opacity-90">{slot.ptr}</span>
          </div>
        ))}
      </div>
    </DiagramFrame>
  );
}

/* 1.3 Template Method Pipeline */
function TemplateMethodDiagram() {
  const [seg, setSeg] = useState<'local' | 'argument' | 'this' | 'that'>('local');
  const baseMap = { local: 'LCL', argument: 'ARG', this: 'THIS', that: 'THAT' };
  const base = baseMap[seg];
  return (
    <DiagramFrame title="Template Method: One Function, Four Segments" subtitle="Pick a segment to inspect generated ASM">
      <div className="flex flex-wrap gap-2 mb-5">
        {(['local', 'argument', 'this', 'that'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSeg(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
              seg === s ? 'bg-sky-400 text-[#03060E] font-semibold' : 'bg-[#0B1633] text-slate-300 border border-sky-400/15'
            }`}
          >
            push {s} 2
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="rounded-xl bg-[#09132B] border border-sky-400/18 p-4 text-center">
          <p className="text-[11px] text-slate-400">Parser Output</p>
          <p className="mt-2 font-mono text-sm text-sky-200">C_PUSH("{seg}", 2)</p>
        </div>
        <div className="rounded-xl bg-sky-500/12 border border-sky-300/35 p-4 text-center">
          <p className="text-[11px] text-sky-300">Shared Template</p>
          <p className="mt-2 font-mono text-xs text-white">writeSegmentPush(base="{base}", i=2)</p>
        </div>
        <pre className="rounded-xl bg-[#030712] border border-sky-400/20 p-4 font-mono text-xs text-sky-100 leading-relaxed">
{`@2
D=A
@${base}
A=D+M
D=M
@SP
A=M
M=D
@SP
M=M+1`}
        </pre>
      </div>
    </DiagramFrame>
  );
}

/* 1.4 VM vs JVM vs Wasm */
function IndustrialVmDiagram() {
  return (
    <DiagramFrame title="Two-Tier Compilation: N + M Instead of N × M" subtitle="Shared industrial pattern">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
        {[
          { title: 'Languages (Front-End)', items: ['Jack', 'Java / Kotlin', 'Rust / C++ / Go'], tone: 'border-sky-400/25 bg-sky-500/10' },
          { title: 'Intermediate VM Layer', items: ['Hack VM (.vm)', 'JVM Bytecode (.class)', 'WebAssembly (.wasm)'], tone: 'border-cyan-300/45 bg-cyan-500/14 glow-bar' },
          { title: 'Hardware Targets', items: ['Hack CPU (.asm)', 'x86 / ARM via HotSpot', 'Browser Sandbox CPU'], tone: 'border-indigo-400/30 bg-indigo-500/12' },
        ].map((col) => (
          <div key={col.title} className={`rounded-xl border p-4 ${col.tone}`}>
            <p className="text-xs font-semibold text-white mb-3">{col.title}</p>
            <div className="space-y-2 text-xs font-mono text-sky-100">
              {col.items.map((it) => (
                <div key={it} className="py-1.5 px-2.5 rounded-lg bg-[#040916]/75 border border-white/5">
                  {it}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </DiagramFrame>
  );
}

/* 2.1 DFA Lexer Stepper */
function LexerDfaDiagram() {
  const tokens = [
    { raw: 'let', kind: 'KEYWORD', state: 'READ_IDENT → KEYWORD_MATCH' },
    { raw: 'score', kind: 'IDENTIFIER', state: 'READ_IDENT → MAXIMAL_MUNCH' },
    { raw: '=', kind: 'SYMBOL', state: 'SINGLE_CHAR_SYMBOL' },
    { raw: '42', kind: 'INT_CONST', state: 'READ_DIGITS (0..32767)' },
    { raw: ';', kind: 'SYMBOL', state: 'SINGLE_CHAR_SYMBOL' },
  ];
  const [idx, setIdx] = useState(0);
  const t = tokens[idx];

  return (
    <DiagramFrame title="Interactive DFA Scanner: `let score = 42;`" subtitle="Click any token to inspect scanner state">
      <div className="flex flex-wrap items-center gap-2.5 font-mono text-base mb-5">
        {tokens.map((tok, i) => (
          <button
            key={i}
            onClick={() => setIdx(i)}
            className={`px-4 py-2 rounded-xl border transition-all cursor-pointer ${
              i === idx
                ? 'bg-sky-400 text-[#03060E] border-sky-200 font-bold glow-bar'
                : 'bg-[#09132B] text-sky-100 border-sky-400/20 hover:border-sky-300/50'
            }`}
          >
            {tok.raw}
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-[#040814] border border-sky-400/18 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
        <span className="text-sky-300">State: {t.state}</span>
        <span className="text-white font-semibold">Emits → &lt;{t.kind}&gt; {t.raw} &lt;/{t.kind}&gt;</span>
      </div>
    </DiagramFrame>
  );
}

/* 2.2 Parse Tree vs AST SVG */
function ParseVsAstDiagram() {
  return (
    <DiagramFrame title="Parse Tree vs Abstract Syntax Tree (AST)" subtitle="Expression: (x + 2)">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#040814] border border-sky-400/16 p-4">
          <p className="text-xs font-medium text-slate-300 mb-3 text-center">Concrete Parse Tree (keeps punctuation)</p>
          <svg viewBox="0 0 280 155" className="w-full h-auto">
            <g stroke="rgba(96,165,250,0.4)" strokeWidth="1.5">
              <line x1="140" y1="26" x2="40" y2="70" />
              <line x1="140" y1="26" x2="105" y2="70" />
              <line x1="140" y1="26" x2="140" y2="70" />
              <line x1="140" y1="26" x2="175" y2="70" />
              <line x1="140" y1="26" x2="240" y2="70" />
              <line x1="105" y1="90" x2="105" y2="128" />
              <line x1="175" y1="90" x2="175" y2="128" />
            </g>
            {[
              { x: 140, y: 20, label: 'term', w: 54 },
              { x: 40, y: 76, label: '(', w: 28 },
              { x: 105, y: 76, label: 'term', w: 46 },
              { x: 140, y: 76, label: '+', w: 28 },
              { x: 175, y: 76, label: 'term', w: 46 },
              { x: 240, y: 76, label: ')', w: 28 },
              { x: 105, y: 134, label: 'x', w: 30 },
              { x: 175, y: 134, label: '2', w: 30 },
            ].map((n, i) => (
              <g key={i}>
                <rect x={n.x - n.w / 2} y={n.y - 12} width={n.w} height="24" rx="6" fill="#0A1530" stroke="rgba(96,165,250,0.4)" />
                <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#DBEAFE" fontSize="11" fontFamily="JetBrains Mono">{n.label}</text>
              </g>
            ))}
          </svg>
        </div>

        <div className="rounded-xl bg-[#040814] border border-sky-300/30 p-4">
          <p className="text-xs font-medium text-sky-300 mb-3 text-center">Abstract Syntax Tree (pure meaning)</p>
          <svg viewBox="0 0 280 155" className="w-full h-auto">
            <g stroke="rgba(56,189,248,0.65)" strokeWidth="2">
              <line x1="140" y1="44" x2="80" y2="112" />
              <line x1="140" y1="44" x2="200" y2="112" />
            </g>
            <circle cx="140" cy="44" r="22" fill="#0C244A" stroke="#38BDF8" strokeWidth="2" />
            <text x="140" y="49" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontFamily="JetBrains Mono">+</text>

            <rect x="52" y="96" width="56" height="32" rx="8" fill="#0C1C3D" stroke="#60A5FA" />
            <text x="80" y="116" textAnchor="middle" fill="#E0F2FE" fontSize="13" fontFamily="JetBrains Mono">var x</text>

            <rect x="172" y="96" width="56" height="32" rx="8" fill="#0C1C3D" stroke="#60A5FA" />
            <text x="200" y="116" textAnchor="middle" fill="#E0F2FE" fontSize="13" fontFamily="JetBrains Mono">int 2</text>
          </svg>
        </div>
      </div>
    </DiagramFrame>
  );
}

/* 2.3 Two-Scope Symbol Table Shadowing Visualizer */
function SymbolTableDiagram() {
  const [queryName, setQueryName] = useState<'x' | 'y' | 'count' | 'temp'>('x');
  const resolved = {
    x: 'Found in SUBROUTINE scope → arg 1 (shadows class field `x`!)',
    y: 'Not in subroutine scope → fell back to CLASS scope → field 1 (this 1)',
    count: 'Not in subroutine scope → fell back to CLASS scope → static 0',
    temp: 'Found in SUBROUTINE scope → var 0 (local 0)',
  }[queryName];

  return (
    <DiagramFrame title="Two-Scope Symbol Table Lookup" subtitle="Click an identifier to trace scope shadowing">
      <div className="flex flex-wrap gap-2 mb-5">
        {(['x', 'y', 'count', 'temp'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setQueryName(k)}
            className={`px-3.5 py-1.5 rounded-lg font-mono text-xs cursor-pointer ${
              queryName === k ? 'bg-sky-400 text-[#03060E] font-semibold' : 'bg-[#0B1633] text-slate-200 border border-sky-400/15'
            }`}
          >
            lookup("{k}")
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 font-mono text-xs">
        <div className="rounded-xl bg-[#09132B] border border-sky-400/20 p-4">
          <p className="text-sky-300 font-semibold mb-2">1. Subroutine Scope (checked FIRST)</p>
          <div className="space-y-1.5 text-slate-200">
            <div className={`px-3 py-1.5 rounded ${queryName === 'x' ? 'bg-sky-400/25 border border-sky-300/60' : 'bg-[#040814]'}`}>this | Point | arg | 0</div>
            <div className={`px-3 py-1.5 rounded ${queryName === 'x' ? 'bg-sky-400/25 border border-sky-300/60 text-white' : 'bg-[#040814]'}`}>x | int | arg | 1</div>
            <div className={`px-3 py-1.5 rounded ${queryName === 'temp' ? 'bg-sky-400/25 border border-sky-300/60 text-white' : 'bg-[#040814]'}`}>temp | int | var | 0</div>
          </div>
        </div>
        <div className="rounded-xl bg-[#09132B] border border-indigo-400/22 p-4">
          <p className="text-indigo-300 font-semibold mb-2">2. Class Scope (fallback)</p>
          <div className="space-y-1.5 text-slate-200">
            <div className={`px-3 py-1.5 rounded ${queryName === 'count' ? 'bg-indigo-400/25 border border-indigo-300/60 text-white' : 'bg-[#040814]'}`}>count | int | static | 0</div>
            <div className="px-3 py-1.5 rounded bg-[#040814] text-slate-400">x | int | field | 0 (shadowed)</div>
            <div className={`px-3 py-1.5 rounded ${queryName === 'y' ? 'bg-indigo-400/25 border border-indigo-300/60 text-white' : 'bg-[#040814]'}`}>y | int | field | 1</div>
          </div>
        </div>
      </div>

      <p className="text-xs font-mono text-sky-200 bg-[#040814] border border-sky-400/18 rounded-xl px-4 py-3">{resolved}</p>
    </DiagramFrame>
  );
}

/* 2.4 Semantic & Diagnostic Flow */
function SemanticPipelineDiagram() {
  return (
    <DiagramFrame title="Compiler Diagnostics Flow" subtitle="Tracking file:line:col across every phase">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-center text-xs">
        {[
          { step: '1. Lexer', detail: 'Attaches {line, col} span to every token' },
          { step: '2. Parser', detail: 'Checks grammar & reports unexpected tokens' },
          { step: '3. Semantic Pass', detail: 'Scope lookup, void returns, field in function' },
          { step: '4. Diagnostic Bag', detail: 'Prints all errors with caret & fix hint' },
        ].map((p) => (
          <div key={p.step} className="rounded-xl bg-[#09132B] border border-sky-400/22 p-4">
            <p className="font-semibold text-sky-300 mb-1.5">{p.step}</p>
            <p className="text-slate-300 leading-relaxed">{p.detail}</p>
          </div>
        ))}
      </div>
    </DiagramFrame>
  );
}

/* 3.1 Post-order AST -> VM Emitter */
function PostfixEmitterDiagram() {
  const [step, setStep] = useState(4);
  const ops = ['push local a', 'push local b', 'add', 'push constant 2', 'call Math.multiply 2'];
  return (
    <DiagramFrame title="Post-Order Expression Emission: `(a + b) * 2`" subtitle="Step through left → right → operator">
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {ops.map((op, i) => (
          <button
            key={op}
            onClick={() => setStep(i)}
            className={`px-3 py-1.5 rounded-lg font-mono text-xs cursor-pointer transition-all ${
              i <= step
                ? 'bg-sky-400/20 border border-sky-300/45 text-sky-100'
                : 'bg-[#09132B] border border-sky-400/12 text-slate-500'
            }`}
          >
            {i + 1}. {op}
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-[#040814] border border-sky-400/18 p-4 font-mono text-xs text-sky-200">
        Emitted so far: {ops.slice(0, step + 1).join('  ;  ')}
      </div>
    </DiagramFrame>
  );
}

/* 3.2 Object Model Heap Diagram */
function ObjectModelDiagram() {
  const [kind, setKind] = useState<'ctor' | 'method' | 'fn'>('ctor');
  const info = {
    ctor: { title: 'constructor Point new(ax, ay)', line1: 'push constant 2  // 2 fields only', line2: 'call Memory.alloc 1 → returns 2050', line3: 'pop pointer 0  // THIS = 2050' },
    method: { title: 'method void shift(dx)', line1: 'caller passes obj ref (2050) as arg 0', line2: 'push argument 0', line3: 'pop pointer 0  // THIS = 2050' },
    fn: { title: 'function int distance(p1, p2)', line1: 'no hidden arg 0', line2: 'THIS pointer is UNSET', line3: 'cannot access fields directly' },
  }[kind];

  return (
    <DiagramFrame title="Object Heap Model & `THIS` Anchoring" subtitle="Compare constructor, method, and function">
      <div className="flex flex-wrap gap-2 mb-5">
        {[
          { id: 'ctor', label: 'constructor' },
          { id: 'method', label: 'method' },
          { id: 'fn', label: 'function (static)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setKind(t.id as typeof kind)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
              kind === t.id ? 'bg-sky-400 text-[#03060E] font-semibold' : 'bg-[#0B1633] text-slate-300 border border-sky-400/15'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 rounded-xl bg-[#040814] border border-sky-400/20 p-4 font-mono text-xs space-y-2">
          <p className="text-sky-300 font-semibold">{info.title}</p>
          <p className="text-slate-200">{info.line1}</p>
          <p className="text-slate-200">{info.line2}</p>
          <p className="text-cyan-200">{info.line3}</p>
        </div>

        <div className="md:col-span-2 text-center font-mono text-xs text-sky-300">
          {kind === 'fn' ? '✕ no link' : 'THIS = 2050 →'}
        </div>

        <div className="md:col-span-5 rounded-xl bg-[#09132B] border border-indigo-400/28 p-4 font-mono text-xs space-y-1.5">
          <p className="text-indigo-300 mb-2">Heap RAM Block</p>
          <div className="px-3 py-2 rounded bg-[#040814] border border-indigo-400/20 flex justify-between">
            <span>RAM[2050] (this 0)</span><span className="text-white">field x</span>
          </div>
          <div className="px-3 py-2 rounded bg-[#040814] border border-indigo-400/20 flex justify-between">
            <span>RAM[2051] (this 1)</span><span className="text-white">field y</span>
          </div>
        </div>
      </div>
    </DiagramFrame>
  );
}

/* 3.3 Peephole Toggle */
function PeepholeDiagram() {
  const [opt, setOpt] = useState(true);
  return (
    <DiagramFrame title="Peephole Sliding-Window Optimizer" subtitle="Toggle optimization to inspect savings">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-slate-300">
          {opt ? 'Optimized: 2 VM commands (~10 Hack ASM lines)' : 'Unoptimized: 6 VM commands (~38 Hack ASM lines)'}
        </span>
        <button
          onClick={() => setOpt((o) => !o)}
          className="px-4 py-1.5 rounded-lg bg-sky-400 text-[#03060E] text-xs font-semibold cursor-pointer"
        >
          {opt ? 'Show Unoptimized' : 'Apply Peephole Pass'}
        </button>
      </div>
      <pre className="rounded-xl bg-[#040814] border border-sky-400/20 p-4 font-mono text-xs leading-relaxed">
        {opt ? (
          <>
            <div className="text-sky-300">push constant 15   // folded 7 + 8</div>
            <div className="text-sky-300">pop local 0</div>
            <div className="text-slate-500 mt-1">// dead push/pop local 0 removed</div>
          </>
        ) : (
          <>
            <div className="text-amber-200">push constant 7</div>
            <div className="text-amber-200">push constant 8</div>
            <div className="text-amber-200">add</div>
            <div className="text-slate-100">pop local 0</div>
            <div className="text-rose-300">push local 0</div>
            <div className="text-rose-300">pop local 0</div>
          </>
        )}
      </pre>
    </DiagramFrame>
  );
}

/* 3.4 Build & CI Pipeline */
function PipelineCiDiagram() {
  return (
    <DiagramFrame title="Automated Make / CI Pipeline & Collaborative Workflow (CO5)" subtitle="End-to-end delivery">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center text-xs font-mono">
        {[
          { t: '1. .jack', s: 'Feature branch' },
          { t: '2. jackc', s: 'Emits .vm' },
          { t: '3. vmtrans', s: 'Emits .asm' },
          { t: '4. assembler', s: '≤ 32K .hack' },
          { t: '5. CI & PR', s: 'Golden diffs' },
        ].map((box, i) => (
          <div key={box.t} className={`rounded-xl border p-3.5 ${i === 4 ? 'bg-indigo-500/15 border-indigo-300/40' : 'bg-[#09132B] border-sky-400/22'}`}>
            <p className="font-semibold text-white">{box.t}</p>
            <p className="text-[11px] text-sky-300/85 mt-1 font-sans">{box.s}</p>
          </div>
        ))}
      </div>
    </DiagramFrame>
  );
}

/* 4.1 7-Class Jack OS Explorer */
function OsClassesDiagram() {
  const [cls, setCls] = useState('Memory');
  const map: Record<string, { role: string; detail: string; key: string }> = {
    Memory: { role: 'Heap Free-List + Raw RAM', detail: 'RAM[2048..16383] linked blocks: [nextPtr, blockSize]. `ram = 0` array enables peek/poke.', key: 'RAM[2048] = freeList' },
    Array: { role: 'Contiguous Heap Wrapper', detail: 'Thin zero-overhead wrapper calling Memory.alloc(size) and Memory.deAlloc(this).', key: 'a[i] ⟹ *(a + i)' },
    String: { role: 'Dynamic Char Buffer', detail: 'Tracks current length, max capacity, ASCII intValue(), and recursive setInt().', key: 'ASCII "0" = 48' },
    Math: { role: 'Bit-Shift Arithmetic', detail: 'O(16) multiply via precomputed twoToThe[0..15], recursive divide, binary-search sqrt.', key: '2^i bitmask table' },
    Screen: { role: '512×256 Framebuffer', detail: 'Each row is 32 16-bit words starting at RAM[16384]. LSB = leftmost pixel.', key: '16384 + y*32 + x/16' },
    Keyboard: { role: 'Memory-Mapped Input', detail: 'Polls RAM[24576] for active scan code (0 if idle). Arrow keys = 130..133.', key: 'RAM[24576] = KBD' },
    Sys: { role: 'Boot & Control', detail: 'Initializes Memory → Math → Screen → Output → Keyboard → Main.main → halt().', key: 'Sys.wait(ms)' },
  };
  const info = map[cls];
  return (
    <DiagramFrame title="Interactive 7-Class Jack OS Architecture" subtitle="Click any OS class">
      <div className="flex flex-wrap gap-2 mb-5">
        {Object.keys(map).map((k) => (
          <button
            key={k}
            onClick={() => setCls(k)}
            className={`px-3.5 py-1.5 rounded-lg font-mono text-xs cursor-pointer ${
              cls === k ? 'bg-sky-400 text-[#03060E] font-semibold' : 'bg-[#0B1633] text-slate-200 border border-sky-400/15'
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-[#040814] border border-sky-400/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-white">{cls}.jack — {info.role}</p>
          <p className="text-sm text-slate-300 mt-1 leading-relaxed">{info.detail}</p>
        </div>
        <div className="px-4 py-2 rounded-lg bg-sky-500/15 border border-sky-300/35 font-mono text-xs text-sky-200 shrink-0">
          {info.key}
        </div>
      </div>
    </DiagramFrame>
  );
}

/* 4.2 Interactive 16-Pixel Screen Word Bitmask Builder */
function ScreenBitmaskDiagram() {
  const [bits, setBits] = useState<boolean[]>([
    false, false, true, true, true, true, false, false,
    false, false, true, true, true, true, false, false,
  ]);
  const rawUnsigned = bits.reduce((acc, on, i) => (on ? acc + (1 << i) : acc), 0);
  const signedHack = rawUnsigned > 32767 ? rawUnsigned - 65536 : rawUnsigned;

  return (
    <DiagramFrame title="Interactive Hack Screen Word (`RAM[16384]`)" subtitle="Click pixels to see live 16-bit integer value">
      <div className="grid grid-cols-8 sm:grid-cols-[repeat(16,minmax(0,1fr))] gap-1.5 mb-5">
        {bits.map((on, i) => (
          <button
            key={i}
            onClick={() => setBits((prev) => prev.map((b, idx) => (idx === i ? !b : b)))}
            className={`aspect-square rounded border flex flex-col items-center justify-center text-[10px] font-mono cursor-pointer transition-all ${
              on
                ? 'bg-sky-300 border-sky-200 text-[#03060E] font-bold shadow-[0_0_10px_rgba(56,189,248,0.6)]'
                : 'bg-[#040814] border-sky-400/20 text-slate-500 hover:border-sky-300/50'
            }`}
            title={`Bit ${i} (LSB = leftmost pixel)`}
          >
            {i}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
        <span className="text-sky-200">
          do Memory.poke(16384, <strong className="text-white">{signedHack}</strong>);
        </span>
        <button
          onClick={() => setBits(Array(16).fill(false))}
          className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Clear Word
        </button>
      </div>
    </DiagramFrame>
  );
}

/* 4.3 ROM Budget Profiling Chart */
function RomProfilingDiagram() {
  const [optimized, setOptimized] = useState(false);
  const bars = optimized
    ? [
        { label: 'Game Logic', value: 7800, color: 'bg-sky-400' },
        { label: 'Jack OS Libraries', value: 14200, color: 'bg-blue-500' },
        { label: 'Bootstrap & Frames', value: 1600, color: 'bg-indigo-400' },
      ]
    : [
        { label: 'Game Logic', value: 12400, color: 'bg-rose-400' },
        { label: 'Jack OS Libraries', value: 21500, color: 'bg-amber-400' },
        { label: 'Bootstrap & Frames', value: 2600, color: 'bg-indigo-400' },
      ];
  const total = bars.reduce((s, b) => s + b.value, 0);
  const pct = Math.min(100, Math.round((total / 32768) * 100));

  return (
    <DiagramFrame title="Hack 32K ROM Instruction Budget (Illustrative Example)" subtitle="Compare before vs after optimization">
      <div className="flex items-center justify-between mb-4">
        <span className={`text-xs font-mono font-semibold ${total > 32768 ? 'text-rose-300' : 'text-sky-300'}`}>
          {total.toLocaleString()} / 32,768 ROM instructions {total > 32768 ? '(OVERFLOW!)' : '(FITS!)'}
        </span>
        <button
          onClick={() => setOptimized((o) => !o)}
          className="px-3.5 py-1.5 rounded-lg bg-sky-400 text-[#03060E] text-xs font-semibold cursor-pointer"
        >
          {optimized ? 'Show Unoptimized' : 'Apply Optimizations'}
        </button>
      </div>
      <div className="h-5 w-full rounded-full bg-[#030712] border border-sky-400/20 overflow-hidden flex mb-4">
        {bars.map((b) => (
          <div
            key={b.label}
            className={`${b.color} h-full transition-all duration-300`}
            style={{ width: `${Math.min(100, (b.value / 32768) * 100)}%` }}
            title={`${b.label}: ${b.value}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-5 text-xs text-slate-300 font-mono">
        {bars.map((b) => (
          <span key={b.label}>
            {b.label}: {b.value.toLocaleString()} ({pct === 100 && total > 32768 ? 'over' : `${Math.round((b.value / 32768) * 100)}%`})
          </span>
        ))}
      </div>
    </DiagramFrame>
  );
}

/* 4.4 Packaging Blueprint */
function PackagingDiagram() {
  return (
    <DiagramFrame title="Final ROM Packaging Pipeline" subtitle="Source code to playable Hack game">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs text-center">
        {[
          { title: 'Source', sub: 'Game .jack + OS .jack' },
          { title: 'Compiled VM', sub: 'Your Jack Compiler' },
          { title: 'Hack Assembly', sub: 'VM Translator + Optimizer' },
          { title: 'Release Bundle', sub: 'game.hack + README + Demo' },
        ].map((step, i) => (
          <div key={step.title} className={`rounded-xl border p-4 ${i === 3 ? 'bg-sky-500/15 border-sky-300/45' : 'bg-[#09132B] border-sky-400/20'}`}>
            <p className="font-semibold text-white">{step.title}</p>
            <p className="text-slate-300 mt-1">{step.sub}</p>
          </div>
        ))}
      </div>
    </DiagramFrame>
  );
}

export function TopicDiagram({ topicId }: { topicId: string }) {
  switch (topicId) {
    case 'u1-t1': return <VmTaxonomyDiagram />;
    case 'u1-t2': return <CallStackTracer />;
    case 'u1-t3': return <TemplateMethodDiagram />;
    case 'u1-t4': return <IndustrialVmDiagram />;
    case 'u2-t1': return <LexerDfaDiagram />;
    case 'u2-t2': return <ParseVsAstDiagram />;
    case 'u2-t3': return <SymbolTableDiagram />;
    case 'u2-t4': return <SemanticPipelineDiagram />;
    case 'u3-t1': return <PostfixEmitterDiagram />;
    case 'u3-t2': return <ObjectModelDiagram />;
    case 'u3-t3': return <PeepholeDiagram />;
    case 'u3-t4': return <PipelineCiDiagram />;
    case 'u4-t1': return <OsClassesDiagram />;
    case 'u4-t2': return <ScreenBitmaskDiagram />;
    case 'u4-t3': return <RomProfilingDiagram />;
    case 'u4-t4': return <PackagingDiagram />;
    default: return null;
  }
}
