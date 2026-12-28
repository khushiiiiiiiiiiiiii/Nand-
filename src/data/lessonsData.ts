import type { UnitId } from '../types/study';

export const DIAGRAM_ASSETS = {
  vmStackFrame: '/src/assets/images/diagram_vm_stack_frame_1798466076155.jpg',
  compilerPipeline: '/src/assets/images/diagram_compiler_pipeline_1798466076346.jpg',
  objectMemory: '/src/assets/images/diagram_object_memory_1798466077439.jpg',
  hackOsLayers: '/src/assets/images/diagram_hack_os_layers_1798466077898.jpg',
} as const;

export interface LessonTable {
  headers: string[];
  rows: string[][];
}

export interface LessonSection {
  heading: string;
  body: string;
  bullets?: string[];
  table?: LessonTable;
  formula?: string;
}

export interface LessonCodeExample {
  title: string;
  language: string;
  code: string;
  walkthrough: string;
}

export interface LessonQuickCheck {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TopicLesson {
  topicId: string;
  unitId: Exclude<UnitId, 'general'>;
  unitNumber: number;
  lessonNumber: string;
  title: string;
  hours: number;
  outcomes: string[];
  bannerImage: string;
  tagline: string;
  mentalModel: string;
  sections: LessonSection[];
  codeExample: LessonCodeExample;
  pitfalls: string[];
  quickCheck: LessonQuickCheck;
}

export const LESSONS: TopicLesson[] = [
  // ================= UNIT 1 =================
  {
    topicId: 'u1-t1',
    unitId: 'unit-1',
    unitNumber: 1,
    lessonNumber: '1.1',
    title: 'VM Command Taxonomy',
    hours: 2.5,
    outcomes: ['CO1'],
    bannerImage: DIAGRAM_ASSETS.vmStackFrame,
    tagline: 'Every high-level program compiles down to just four simple families of stack commands.',
    mentalModel:
      'Think of the Hack Virtual Machine as a tiny, disciplined calculator with one towering stack of 16-bit numbers and 8 labeled memory drawers. Instead of wrestling with raw CPU registers in a compiler, the compiler only emits clean stack commands like "push x", "push y", and "add"—leaving hardware translation to one single VM Translator.',
    sections: [
      {
        heading: 'The 4 Command Families',
        body: 'The entire Jack language—loops, objects, arrays, and OS graphics—reduces to four categories of VM commands:',
        table: {
          headers: ['Family', 'Commands', 'What It Does'],
          rows: [
            ['Arithmetic / Logic', 'add, sub, neg, eq, gt, lt, and, or, not', 'Pops 1 or 2 operands from the stack, computes the result, pushes it back.'],
            ['Memory Access', 'push segment index, pop segment index', 'Moves a 16-bit word between the stack top and one of 8 virtual segments.'],
            ['Program Flow', 'label name, goto name, if-goto name', 'Supports structured if/else and while loops using scoped jump targets.'],
            ['Function Calling', 'function f k, call f n, return', 'Manages local slots, call frames, recursion, and returning values.'],
          ],
        },
      },
      {
        heading: 'The 8 Virtual Memory Segments',
        body: 'Each segment isolates a specific kind of variable so compiled code never collides in RAM:',
        table: {
          headers: ['Segment', 'RAM Mapping', 'Purpose'],
          rows: [
            ['constant', 'Virtual (0..32767)', 'Push-only literal integers (pop constant is illegal).'],
            ['local', 'Base = LCL (RAM[1])', 'Current function local variables declared with var.'],
            ['argument', 'Base = ARG (RAM[2])', 'Arguments passed by the caller to the current function.'],
            ['this', 'Base = THIS (RAM[3])', 'Fields of the active object instance on the heap.'],
            ['that', 'Base = THAT (RAM[4])', 'Currently indexed array element on the heap.'],
            ['temp', 'RAM[5] – RAM[12]', '8 fixed scratch slots (e.g., discarding void returns to temp 0).'],
            ['pointer', '0 → THIS, 1 → THAT', 'Reads or sets the base addresses in RAM[3] and RAM[4].'],
            ['static', 'FileName.index (RAM[16..255])', 'Class-level static variables shared across all instances.'],
          ],
        },
      },
      {
        heading: 'Boolean & Operand Ordering Rules',
        body: 'In Hack VM, comparisons represent true as -1 (all 16 bits set: 1111111111111111) and false as 0. For binary subtraction and comparisons (sub, gt, lt), the second-from-top value (x) is the left operand and the topmost value (y) is the right operand.',
        formula: 'push x ; push y ; sub   ⟹   computes  x − y   (NOT y − x)',
      },
    ],
    codeExample: {
      title: 'Evaluating (7 + 8) − 3 and storing in local 0',
      language: 'vm',
      code: `push constant 7     // stack: [7]
push constant 8     // stack: [7, 8]
add                 // pops 8 and 7, pushes 15  -> [15]
push constant 3     // stack: [15, 3]
sub                 // pops y=3, x=15, pushes x-y -> [12]
pop local 0         // RAM[LCL + 0] = 12, stack: []`,
      walkthrough:
        'Notice there are zero registers or memory addresses in the VM code. Every binary operator consumes two values and leaves one result, keeping expressions easy to nest arbitrarily deeply.',
    },
    pitfalls: [
      'Swapping operand order on `sub`, `gt`, or `lt`—remember `y` is popped first (top of stack), so `M=M-D` computes `x - y`.',
      'Using `1` instead of `-1` for `true`. Hack bitwise `not` flips `0` → `-1` and `-1` → `0`.',
      'Forgetting that `static i` must be scoped per `.vm` file name (`ClassName.i`) so two classes never share static slot 0.',
    ],
    quickCheck: {
      question: 'Which VM command stores the value `true` on the Hack VM stack after evaluating `push 10; push 4; gt`?',
      options: ['1', '-1', '0', '6'],
      correctIndex: 1,
      explanation: '10 > 4 is true, and the Hack VM encodes boolean true as -1 (all 16 bits = 1, i.e., 0xFFFF).',
    },
  },
  {
    topicId: 'u1-t2',
    unitId: 'unit-1',
    unitNumber: 1,
    lessonNumber: '1.2',
    title: 'Call Stack Layout, Frame Pointers & Recursion',
    hours: 3,
    outcomes: ['CO1'],
    bannerImage: DIAGRAM_ASSETS.vmStackFrame,
    tagline: 'Save five pointers on entry, restore them on exit—that is all recursion requires.',
    mentalModel:
      'Imagine stacking transparent glass folders on a desk whenever you call a function. Before opening a new folder, you bookmark where you were (return address) and clip your old rulers (LCL, ARG, THIS, THAT) inside the folder. When the function finishes, it hands back its answer, tears off its folder, and restores every bookmark exactly as it was.',
    sections: [
      {
        heading: 'The 5-Word Saved Frame',
        body: 'When function A executes `call B nArgs`, the caller has already pushed `nArgs` arguments. The VM translator then pushes 5 state words so B can run freely without overwriting A:',
        bullets: [
          'return-address: unique label immediately following the jump to B',
          'saved LCL: caller’s RAM[1]',
          'saved ARG: caller’s RAM[2]',
          'saved THIS: caller’s RAM[3]',
          'saved THAT: caller’s RAM[4]',
        ],
        formula: 'ARG = SP − 5 − nArgs     |     LCL = SP     |     goto B',
      },
      {
        heading: 'Entering & Returning Safely',
        body: 'Inside `function B kVars`, the callee pushes `0` exactly `kVars` times to initialize its local variables. On `return`, the translator uses two scratch registers—commonly `R13` for `FRAME` and `R14` for `retAddr`—to unwind in strict order:',
        bullets: [
          'FRAME (R13) = LCL',
          'retAddr (R14) = *(FRAME − 5)  — MUST happen before writing *ARG!',
          '*ARG = pop()  — places callee return value where caller’s arg 0 lived',
          'SP = ARG + 1  — resets caller stack pointer right past the return value',
          'Restore THAT = *(FRAME−1), THIS = *(FRAME−2), ARG = *(FRAME−3), LCL = *(FRAME−4)',
          'goto retAddr (jump to R14)',
        ],
      },
      {
        heading: 'Why Recursion Works Automatically',
        body: 'When `factorial(3)` calls `factorial(2)`, both invocations share the exact same assembly instructions in ROM—but each gets its own completely separate frame on the RAM stack with its own `argument 0`, `local` slots, and saved pointers. No global variables are overwritten.',
      },
    ],
    codeExample: {
      title: 'Hack ASM sequence for VM `return`',
      language: 'asm',
      code: `@LCL
D=M
@R13
M=D             // R13 (FRAME) = LCL
@5
A=D-A
D=M
@R14
M=D             // R14 (retAddr) = *(FRAME - 5)
@SP
AM=M-1
D=M
@ARG
A=M
M=D             // *ARG = return value
@ARG
D=M+1
@SP
M=D             // SP = ARG + 1
@R13
AM=M-1
D=M
@THAT
M=D             // restore THAT (and repeat for THIS, ARG, LCL)
@R14
A=M
0;JMP           // jump back to caller`,
      walkthrough:
        'Using `AM=M-1` both decrements the frame cursor (`R13`) and loads the address into `A` in one single Hack instruction—saving instructions inside every return block.',
    },
    pitfalls: [
      'The classic 0-argument bug: if `nArgs == 0`, then `ARG` points directly at `FRAME - 5` (the return address slot!). Writing `*ARG = pop()` before caching `retAddr` destroys your return address and creates an infinite loop.',
      'Reusing a single static return label per function name instead of incrementing a unique call counter—breaks recursion and multiple call sites.',
    ],
    quickCheck: {
      question: 'When a callee returns after being called with `nArgs = 0`, where does `*ARG = pop()` write?',
      options: [
        'Into RAM[0] (SP)',
        'Directly on top of the saved return-address slot (FRAME - 5)',
        'Into the caller’s local 0 slot',
        'Into RAM[5] (temp 0)',
      ],
      correctIndex: 1,
      explanation: 'Because ARG = SP - 5 - 0, ARG points to the exact slot holding return-address. Saving retAddr in R14 first prevents corrupting it.',
    },
  },
  {
    topicId: 'u1-t3',
    unitId: 'unit-1',
    unitNumber: 1,
    lessonNumber: '1.3',
    title: 'Code-Generation Patterns for VM → ASM (Template Method)',
    hours: 2.5,
    outcomes: ['CO1'],
    bannerImage: DIAGRAM_ASSETS.vmStackFrame,
    tagline: 'Design reusable assembly templates instead of duplicating brittle string blocks.',
    mentalModel:
      'Think of your VM Translator as a printing press with interchangeable stamps. Every `push local i`, `push argument i`, `push this i`, and `push that i` is the exact same shape—only the segment register symbol (`LCL`, `ARG`, `THIS`, `THAT`) changes. Factoring out shared templates slashes bugs and makes optimization effortless.',
    sections: [
      {
        heading: 'Core Module Architecture',
        body: 'A clean Nand2Tetris VM Translator splits responsibilities into three focused components:',
        bullets: [
          'Parser: strips `//` comments and whitespace, classifies each command type, exposes `arg1()` and `arg2()`.',
          'CodeWriter: implements the Template Method pattern—shared helpers like `emitPushD()`, `emitPopD()`, `writeSegmentPush(base, index)`, and `writeCompare(jump)`.',
          'Main Driver: accepts either a single `.vm` file or a directory of `.vm` files; emits bootstrap code (`SP=256; call Sys.init 0`) when translating a directory.',
        ],
      },
      {
        heading: 'Unique Label Scoping',
        body: 'Two different comparison commands (`eq`, `gt`, `lt`) or two functions containing `label LOOP` must never emit duplicate assembly symbols. Always scope labels cleanly:',
        table: {
          headers: ['Construct', 'Recommended ASM Symbol Format', 'Why'],
          rows: [
            ['Comparison jump', 'CMP_TRUE_0 / CMP_END_0', 'Monotonic counter prevents collisions across all files.'],
            ['Function return', 'Main.foo$ret.3', 'Unique per call site even across recursive calls.'],
            ['User branch label', 'Main.foo$LOOP', 'Scoped to enclosing function name per VM spec.'],
            ['Static variable', 'Ball.0', 'Scoped to current .vm filename (without extension).'],
          ],
        },
      },
      {
        heading: 'Bootstrap Initialization',
        body: 'When executing a multi-file Hack program (like your OS + game), the CPU always starts at ROM address 0. Your bootstrap template must set `SP = 256` and emit a full `call Sys.init 0` frame so `Sys.init` can initialize all OS classes before jumping to `Main.main`.',
      },
    ],
    codeExample: {
      title: 'Shared Template Method for Segment Pop (local / argument / this / that)',
      language: 'ts',
      code: `function writeIndirectPop(baseSymbol: 'LCL' | 'ARG' | 'THIS' | 'THAT', index: number): string[] {
  return [
    \`@\${index}\`, 'D=A',
    \`@\${baseSymbol}\`, 'D=D+M',  // compute target RAM address
    '@R13', 'M=D',                // park target address in scratch R13
    '@SP', 'AM=M-1', 'D=M',       // pop top of stack into D
    '@R13', 'A=M', 'M=D',         // write D to saved target address
  ];
}`,
      walkthrough:
        'Hack only has one address register (`A`). Storing the computed destination address `base + index` in `R13` lets us safely reuse `A` to pop from `SP` before writing the value home.',
    },
    pitfalls: [
      'Using `goto Sys.init` instead of `call Sys.init 0` in bootstrap code (note: official tests expect `SP=256` and `call Sys.init 0` so `LCL` is properly initialized!).',
      'Forgetting to call `setFileName(name)` when looping through a directory of `.vm` files—causes static variable clashes.',
    ],
    quickCheck: {
      question: 'Why does `pop local 3` temporarily store `LCL + 3` in `R13`?',
      options: [
        'Because local variables live inside ROM instead of RAM',
        'Because Hack only has one address register `A`, which is needed to pop `@SP`',
        'Because R13 automatically increments SP',
        'Because arithmetic cannot touch LCL',
      ],
      correctIndex: 1,
      explanation: 'Hack cannot hold two RAM addresses simultaneously in A and D for an indirect write, so R13 holds the target address while SP is popped into D.',
    },
  },
  {
    topicId: 'u1-t4',
    unitId: 'unit-1',
    unitNumber: 1,
    lessonNumber: '1.4',
    title: 'Industrial Parallel: JVM Bytecode & WebAssembly',
    hours: 2,
    outcomes: ['CO1'],
    bannerImage: DIAGRAM_ASSETS.vmStackFrame,
    tagline: 'The exact two-tier VM architecture you are building powers Java, Kotlin, and the modern browser.',
    mentalModel:
      'Building a VM Translator is not an academic toy—it is the simplified blueprint behind the Java Virtual Machine (JVM) and WebAssembly (Wasm). Every one of them solves the same problem: decouple N source languages from M hardware CPUs so you write N + M translators instead of N × M.',
    sections: [
      {
        heading: 'Side-by-Side Comparison',
        body: 'Notice how every concept you built in Hack VM maps directly to real industrial runtimes:',
        table: {
          headers: ['Feature', 'Hack VM', 'JVM Bytecode', 'WebAssembly (Wasm)'],
          rows: [
            ['Data Types', 'Single untyped 16-bit int', 'Typed (i32, i64, f32, f64, refs)', 'Typed (i32, i64, f32, f64, v128)'],
            ['Execution Model', 'AOT translated to Hack ASM', 'Interpreted + JIT (HotSpot)', 'Compiled to native CPU inside sandbox'],
            ['Control Flow', 'Flat labels + goto / if-goto', 'Relative byte offsets', 'Structured block / loop / if / br'],
            ['Safety / Verification', 'None (trusts compiler)', 'Bytecode verifier + bounds checks', 'Validated stack + bounds-checked linear memory'],
            ['Memory Model', 'Direct RAM segments', 'GC-managed heap + frames', 'Sandboxed linear byte array'],
          ],
        },
      },
      {
        heading: 'Why Industrial VMs Add Structured Control Flow & Types',
        body: 'Hack VM skips type checks and allows arbitrary `goto` jumps to keep the translator simple. WebAssembly enforces structured blocks (`loop`, `block`, `if`) and static stack types so the browser can validate untrusted web binaries in a single fast linear pass—impossible with arbitrary spaghetti jumps.',
      },
    ],
    codeExample: {
      title: 'Adding two numbers across all 3 virtual machines',
      language: 'text',
      code: `// Hack VM (untyped 16-bit)
push local 0
push local 1
add

// JVM Bytecode (typed 32-bit int)
iload_0
iload_1
iadd

// WebAssembly Text Format (WAT, explicit i32)
local.get 0
local.get 1
i32.add`,
      walkthrough:
        'Look how identical the mental model is! All three use a stack-based instruction stream referencing indexed local variable slots before popping two operands and pushing their sum.',
    },
    pitfalls: [
      'Confusing AOT translation (Hack VM → `.asm` before runtime) with JIT compilation (JVM compiling hot methods while running).',
      'Assuming Wasm can access arbitrary host pointers like Hack `Memory.peek(address)`—Wasm isolates everything inside bounds-checked linear memory.',
    ],
    quickCheck: {
      question: 'Which key safety advantage does WebAssembly have over the Hack VM?',
      options: [
        'It only supports 16-bit integers',
        'It validates types and uses structured blocks with bounds-checked linear memory',
        'It uses goto labels instead of blocks',
        'It skips function call frames completely',
      ],
      correctIndex: 1,
      explanation: 'Wasm validates operand types at load time, enforces structured control flow, and restricts memory access to a sandboxed linear memory buffer.',
    },
  },

  // ================= UNIT 2 =================
  {
    topicId: 'u2-t1',
    unitId: 'unit-2',
    unitNumber: 2,
    lessonNumber: '2.1',
    title: 'Lexical Analysis (Token Regex & Finite-State Scanners)',
    hours: 3,
    outcomes: ['CO2'],
    bannerImage: DIAGRAM_ASSETS.compilerPipeline,
    tagline: 'Turn a flat stream of characters into clean, typed tokens—ignoring whitespace and comments.',
    mentalModel:
      'Reading a novel letter-by-letter is exhausting; your brain instantly groups letters into words, punctuation, and numbers. A lexer (tokenizer) does the exact same job for Jack source code so the parser never has to think about spaces, tabs, `//` comments, or `/* ... */` blocks again.',
    sections: [
      {
        heading: 'The 5 Jack Token Categories',
        body: 'Every valid Jack program decomposes into exactly five token types:',
        table: {
          headers: ['Token Type', 'Regex Pattern', 'Examples'],
          rows: [
            ['KEYWORD', '\\b(class|constructor|function|method|field|static|var|int|char|boolean|void|true|false|null|this|let|do|if|else|while|return)\\b', 'class, let, while, return'],
            ['SYMBOL', '[\\{\\}\\(\\)\\[\\]\\.\\,\\;\\+\\-\\*\\/\\&\\|\\<\\>\\=\\~]', '{, }, (, ), +, ;, ='],
            ['INT_CONST', '\\d+  (range 0..32767)', '0, 42, 16384'],
            ['STRING_CONST', '"[^"\\n]*"', '"Hello Hack"'],
            ['IDENTIFIER', '[A-Za-z_][A-Za-z0-9_]*', 'score, Main, draw_line'],
          ],
        },
      },
      {
        heading: 'Maximal Munch & Finite-State Scanning',
        body: 'In a deterministic finite automaton (DFA) scanner, you always keep consuming characters while the current rule stays valid (**maximal munch**). That way `className` is scanned as one `IDENTIFIER`, never split into keyword `class` + identifier `Name`. Always strip `// ...`, `/* ... */`, and `/** ... */` API doc comments before emitting tokens—without stripping comment markers hidden inside string literals like `"http://x"`!',
      },
    ],
    codeExample: {
      title: 'Tokenizing a Jack assignment statement',
      language: 'xml',
      code: `// Input:  let score = 42;  // player points

<keyword> let </keyword>
<identifier> score </identifier>
<symbol> = </symbol>
<integerConstant> 42 </integerConstant>
<symbol> ; </symbol>`,
      walkthrough:
        'Notice the comment `// player points` and extra whitespace vanish completely. Your compiler receives a tidy array of 5 typed token objects, each carrying its original `line` and `column` for error messages.',
    },
    pitfalls: [
      'Running a naive global regex comment stripper that accidentally wipes out `//` inside a double-quoted string constant.',
      'Checking keyword match before reading the full identifier—turns `returnValue` into keyword `return` + identifier `Value`.',
      'Forgetting XML escaping in Project 10 (`<` → `&lt;`, `>` → `&gt;`, `&` → `&amp;`).',
    ],
    quickCheck: {
      question: 'Why must a lexer use maximal munch when matching `className`?',
      options: [
        'To strip trailing semicolons automatically',
        'To read it as one IDENTIFIER instead of keyword `class` followed by `Name`',
        'To convert identifiers to lowercase',
        'To validate integer overflow',
      ],
      correctIndex: 1,
      explanation: 'Maximal munch reads the longest valid lexeme first (`className`), then checks whether that complete word is in the keyword set.',
    },
  },
  {
    topicId: 'u2-t2',
    unitId: 'unit-2',
    unitNumber: 2,
    lessonNumber: '2.2',
    title: 'LL(1) Recursive-Descent Parsing; Parse Tree vs AST',
    hours: 3,
    outcomes: ['CO2'],
    bannerImage: DIAGRAM_ASSETS.compilerPipeline,
    tagline: 'One function per grammar rule turns flat tokens into nested program meaning.',
    mentalModel:
      'Think of Jack grammar as a set of Russian nesting dolls: a `class` contains `subroutineDec`s, which contain `statements`, which contain `expression`s, which contain `term`s. Recursive descent simply writes one clean method (`compileClass`, `compileIf`, `compileExpression`) for each doll—calling inner methods naturally.',
    sections: [
      {
        heading: 'Why Jack Is Nearly LL(1)',
        body: 'LL(1) means scanning **L**eft-to-right, constructing a **L**eftmost derivation using **1** lookahead token. For almost every Jack rule, peeking at the single next token tells you exactly which branch to call (`let`, `if`, `while`, `do`, `return`). The one famous exception is inside `compileTerm()` when the current token is an identifier:',
        table: {
          headers: ['Lookahead Token After `ident`', 'Grammar Rule Matched'],
          rows: [
            ['[', 'Array indexing: `varName[expression]`'],
            ['(', 'Local subroutine call: `subName(expressionList)`'],
            ['.', 'Qualified call: `ClassOrVar.subName(expressionList)`'],
            ['anything else (+, ;, ), …)', 'Plain variable read: `varName`'],
          ],
        },
      },
      {
        heading: 'Parse Tree vs Abstract Syntax Tree (AST)',
        body: 'A **parse tree** retains every concrete token including punctuation (`(`, `)`, `;`, `{`, `}`)—great for debugging syntax in Project 10. An **AST** drops redundant syntax and keeps only semantic nodes (`Assign`, `BinaryOp(+)`, `Call`), making type checking, optimization, and VM emission far cleaner.',
      },
    ],
    codeExample: {
      title: 'Recursive-descent `compileExpression()` emitting left-to-right',
      language: 'ts',
      code: `function compileExpression(): ExprNode {
  let node = compileTerm();
  while (isBinaryOp(currentToken())) {
    const op = consumeSymbol();       // '+', '-', '*', '/', '&', '|', '<', '>', '='
    const right = compileTerm();
    node = { kind: 'binary', op, left: node, right };
  }
  return node;
}`,
      walkthrough:
        'Because Jack deliberately defines NO operator precedence (expressions evaluate strictly left-to-right unless grouped with parentheses), a single `while` loop parses chained expressions cleanly in just 7 lines!',
    },
    pitfalls: [
      'Forgetting that Jack has no operator precedence: `2 + 3 * 4` in Jack evaluates as `(2 + 3) * 4 = 20`, NOT `14`! Use parentheses whenever precedence matters.',
      'Not saving/peeking the second token (LL(2)) cleanly before advancing, causing off-by-one token consumption bugs.',
    ],
    quickCheck: {
      question: 'When inside `compileTerm()`, the current token is an identifier `foo`. What single extra token distinguishes `foo[i]` from `foo.bar()`?',
      options: ['The previous token', 'The next lookahead token (`[` vs `.`)', 'The file extension', 'The symbol table index'],
      correctIndex: 1,
      explanation: 'One extra lookahead token (LL(2)) immediately resolves all four identifier cases: `[`, `(`, `.`, or plain variable.',
    },
  },
  {
    topicId: 'u2-t3',
    unitId: 'unit-2',
    unitNumber: 2,
    lessonNumber: '2.3',
    title: 'Symbol Tables & Scope Handling',
    hours: 3,
    outcomes: ['CO2'],
    bannerImage: DIAGRAM_ASSETS.compilerPipeline,
    tagline: 'Replace human variable names with `(kind, type, index)` coordinates across two nested scopes.',
    mentalModel:
      'Think of the Symbol Table as a compiler’s address book with two sticky notes: a **Class sheet** (`static` and `field`) that stays pinned while compiling the entire `.jack` file, and a **Subroutine sheet** (`arg` and `var`) that gets wiped clean with an eraser every time a new method or function begins.',
    sections: [
      {
        heading: 'The 4 Jack Variable Kinds',
        body: 'Every variable declared in Jack belongs to one of four kinds, each with its own independent 0-based running counter:',
        table: {
          headers: ['Kind', 'Scope Table', 'Mapped VM Segment', 'Reset When'],
          rows: [
            ['static', 'Class Table', 'static', 'New class begins'],
            ['field', 'Class Table', 'this', 'New class begins'],
            ['arg', 'Subroutine Table', 'argument', 'New subroutine begins'],
            ['var', 'Subroutine Table', 'local', 'New subroutine begins'],
          ],
        },
      },
      {
        heading: 'Lookup Order & Shadowing',
        body: 'Whenever your compiler resolves a variable name, always search the **subroutine table first**, then fall back to the **class table**. If a parameter `x` has the same name as a class `field x`, the parameter cleanly shadows the field inside that subroutine. For a `method` (not `function` or `constructor`), always pre-insert `this` as `argument 0` before parsing declared parameters so the first real parameter gets `argument 1`!',
      },
    ],
    codeExample: {
      title: 'Two-scope lookup inside SymbolTable',
      language: 'ts',
      code: `startSubroutine(kind: 'constructor' | 'function' | 'method', className: string) {
  this.subroutineScope.clear();
  this.counts.arg = 0;
  this.counts.var = 0;
  if (kind === 'method') {
    this.define('this', className, 'arg'); // occupies argument 0!
  }
}

lookup(name: string): SymbolEntry | undefined {
  return this.subroutineScope.get(name) ?? this.classScope.get(name);
}`,
      walkthrough:
        'Reserving `argument 0` automatically inside `startSubroutine` when `kind === "method"` eliminates off-by-one bugs across every single method parameter in the entire compiler.',
    },
    pitfalls: [
      'Forgetting to reserve `argument 0` for `this` in methods—shifts every parameter index down by 1!',
      'Using one shared index counter instead of four separate counters (`static`, `field`, `arg`, `var`).',
      'Not clearing the subroutine table when moving from one method to the next.',
    ],
    quickCheck: {
      question: 'In a Jack `method void move(int dx, int dy)`, what VM segment and index maps to `dx`?',
      options: ['argument 0', 'argument 1', 'local 0', 'this 0'],
      correctIndex: 1,
      explanation: 'In every Jack method, `argument 0` holds the hidden `this` object pointer, so the first explicit parameter `dx` is stored at `argument 1`.',
    },
  },
  {
    topicId: 'u2-t4',
    unitId: 'unit-2',
    unitNumber: 2,
    lessonNumber: '2.4',
    title: 'Semantic Checks & Error-Reporting Architecture',
    hours: 3,
    outcomes: ['CO2'],
    bannerImage: DIAGRAM_ASSETS.compilerPipeline,
    tagline: 'Catch impossible programs before emitting broken VM code—with exact line and column diagnostics.',
    mentalModel:
      'A sentence can be grammatically perfect ("The stack ate my compiler") yet make no sense. Semantic analysis checks meaning beyond grammar: Was this variable declared? Are you calling a method with the right number of arguments? Does every non-void function return a value?',
    sections: [
      {
        heading: 'Essential Semantic Checks',
        body: 'Beyond pure syntax parsing, a production-grade Jack compiler validates:',
        bullets: [
          'Undeclared identifier lookup failures (variable used without appearing in subroutine or class table).',
          'Duplicate declarations inside the same scope (e.g., two `var int x;` lines in one method).',
          'Invalid `this` or `field` access inside a static `function` (no object instance exists!).',
          'Missing `return` statement at the end of a non-void subroutine or returning a value from `void`.',
          'Integer literal range check (`0 <= value <= 32767`) so constants fit signed 16-bit Hack words.',
        ],
      },
      {
        heading: 'Structured Diagnostic Architecture',
        body: 'Never throw a cryptic `SyntaxError` with no context. Attach a `{ file, line, column, length }` span to every token produced by the lexer, propagate spans into AST nodes, and collect errors into a structured diagnostics array so students can read all errors in one build instead of fixing them one crash at a time.',
      },
    ],
    codeExample: {
      title: 'Actionable Compiler Diagnostic Output',
      language: 'text',
      code: `Error [E204]: Cannot access field 'x' inside static function 'Point.origin'
  --> Point.jack:14:12
   |
14 |     return x + 1;
   |            ^ 'x' is a field (this 0), unavailable without an object instance
   |
Help: Change 'function' to 'method' or pass a Point instance as an argument.`,
      walkthrough:
        'A clear error reports four things: error code, exact file/line/column span, source line caret, and a concrete fix suggestion.',
    },
    pitfalls: [
      'Stopping compilation on the very first error without attempting panic-mode synchronization (e.g., skipping to the next `;` or `}`).',
      'Allowing `field` reads inside `function` subroutines—emits garbage reads from an uninitialized `THIS` pointer!',
    ],
    quickCheck: {
      question: 'Why must a compiler forbid accessing a `field` variable inside a Jack `function`?',
      options: [
        'Because `function`s cannot contain arithmetic',
        'Because static `function`s do not receive a `this` object pointer in `argument 0`',
        'Because fields can only hold strings',
        'Because static variables occupy ROM',
      ],
      correctIndex: 1,
      explanation: 'A `function` in Jack is static (class-level) and never anchors `pointer 0` (`THIS`) to an object instance, so reading a `field` accesses undefined RAM.',
    },
  },

  // ================= UNIT 3 =================
  {
    topicId: 'u3-t1',
    unitId: 'unit-3',
    unitNumber: 3,
    lessonNumber: '3.1',
    title: 'VM-Code Emission Rules (Expressions, Control Flow, Methods)',
    hours: 3,
    outcomes: ['CO2'],
    bannerImage: DIAGRAM_ASSETS.objectMemory,
    tagline: 'Post-order AST walks and unique control labels translate any Jack code directly into stack VM.',
    mentalModel:
      'Think of code emission as reading a family tree from the bottom leaves up. To emit `a + b`, first emit `a`, then emit `b`, then emit `+`. For `if` and `while`, invent fresh unique labels and wire conditional jumps around the nested blocks.',
    sections: [
      {
        heading: 'Core Translation Rules',
        body: 'Every Jack construct lowers deterministically to a small VM template:',
        table: {
          headers: ['Jack Construct', 'Emitted VM Pattern'],
          rows: [
            ['exp1 op exp2', 'code(exp1) ; code(exp2) ; op (note: `*` → call Math.multiply 2, `/` → call Math.divide 2)'],
            ['-exp  /  ~exp', 'code(exp) ; neg   |   code(exp) ; not'],
            ['let a[i] = rhs', 'push a ; code(i) ; add ; code(rhs) ; pop temp 0 ; pop pointer 1 ; push temp 0 ; pop that 0'],
            ['do foo(args)', 'code(args) ; call foo nArgs ; pop temp 0 (discard void return)'],
            ['return; (void)', 'push constant 0 ; return'],
            ['string literal', 'push len ; call String.new 1 ; for each char: push ascii ; call String.appendChar 2'],
          ],
        },
      },
      {
        heading: 'Safe Array Assignment (`let a[i] = b[j]`)',
        body: 'Never set `pointer 1` (`THAT`) *before* evaluating the right-hand side `rhs`! If `rhs` also indexes an array `b[j]`, it will overwrite `THAT` and store your result at the wrong memory address. Always compute `addr = a + i` first, evaluate `rhs` onto the stack, stash `rhs` into `temp 0`, set `pointer 1 = addr`, then push `temp 0` and `pop that 0`!',
      },
    ],
    codeExample: {
      title: 'Compiling a Jack `while` loop into VM',
      language: 'vm',
      code: `// Jack: while (i < n) { let i = i + 1; }
label WHILE_EXP_0
push local 0        // i
push argument 0     // n
lt
not                 // invert condition to jump out when false
if-goto WHILE_END_0
push local 0
push constant 1
add
pop local 0
goto WHILE_EXP_0
label WHILE_END_0`,
      walkthrough:
        'Emitting `not` before `if-goto WHILE_END_0` flips the jump so the loop body flows naturally straight through with zero extra unconditional jumps per iteration.',
    },
    pitfalls: [
      'Overwriting `pointer 1` (`THAT`) while compiling nested array assignments like `let a[i] = b[j]`.',
      'Forgetting `pop temp 0` after a `do` statement—slowly leaks 1 word per call until the stack overflows!',
      'Using `mul` or `div` VM instructions—Hack VM does NOT have them; emit `call Math.multiply 2` and `call Math.divide 2`.',
    ],
    quickCheck: {
      question: 'When compiling `let a[i] = b[j]`, why must the result of `b[j]` be temporarily saved in `temp 0`?',
      options: [
        'Because `b[j]` is a 32-bit float',
        'Because evaluating `b[j]` modifies `pointer 1` (`THAT`), so setting `THAT` for `a[i]` first would corrupt it',
        'Because Hack has no `add` instruction',
        'To satisfy static typing',
      ],
      correctIndex: 1,
      explanation: 'Evaluating the RHS (`b[j]`) overwrites THAT, so we keep the LHS target address safely on the stack, stash the RHS value in temp 0, then update THAT and write `pop that 0`.',
    },
  },
  {
    topicId: 'u3-t2',
    unitId: 'unit-3',
    unitNumber: 3,
    lessonNumber: '3.2',
    title: 'Object Model: "this", Dynamic Dispatch & Constructors',
    hours: 3.5,
    outcomes: ['CO2'],
    bannerImage: DIAGRAM_ASSETS.objectMemory,
    tagline: 'Objects are just contiguous blocks of heap RAM anchored by `pointer 0` (`THIS`).',
    mentalModel:
      'There is no magic behind object-oriented programming. An object like a `Square` with 3 fields (`x, y, size`) is simply 3 consecutive RAM words on the heap at some address like `2050`. Calling `sq.move()` just quietly hands `2050` as hidden argument 0 so `move` knows which object’s fields to touch.',
    sections: [
      {
        heading: 'Constructor vs Method vs Static Function',
        body: 'Jack’s three subroutine kinds differ strictly in how they initialize and return `THIS` (`pointer 0`):',
        table: {
          headers: ['Kind', 'Prologue (Anchor THIS)', 'Call Convention', 'Return'],
          rows: [
            ['constructor', 'push nFields ; call Memory.alloc 1 ; pop pointer 0', 'Called via Class.new(args) with nArgs', 'Returns `pointer 0` (the new object address)'],
            ['method', 'push argument 0 ; pop pointer 0', 'Called via obj.fn(args) passing obj as arg 0 (nArgs + 1)', 'Returns declared value or 0'],
            ['function', 'None (no object context)', 'Called via Class.fn(args) with nArgs', 'Returns declared value or 0'],
          ],
        },
      },
      {
        heading: 'Dynamic Dispatch & Calling Another Method on `this`',
        body: 'Inside a method, calling a sibling method like `do draw();` without a dot means the target is the **current object**. Emit `push pointer 0` as hidden argument 0, then emit explicit args, then `call CurrentClass.draw (nArgs + 1)`.',
      },
    ],
    codeExample: {
      title: 'Jack constructor with 3 fields lowered to VM',
      language: 'vm',
      code: `// class Point { field int x, y, z; constructor Point new(int ax, int ay, int az) ... }
function Point.new 0
push constant 3         // 3 field words
call Memory.alloc 1     // allocates heap block, pushes base address
pop pointer 0           // anchors THIS = base address
push argument 0
pop this 0              // field x
push argument 1
pop this 1              // field y
push argument 2
pop this 2              // field z
push pointer 0          // return newly allocated object reference
return`,
      walkthrough:
        'Notice `static` variables are NOT counted in `Memory.alloc`—only `field` variables occupy per-instance heap RAM. Static variables live once globally in the `static` segment.',
    },
    pitfalls: [
      'Counting `static` variables in `Memory.alloc(nFields)`—wastes heap memory on every single object created.',
      'Forgetting to pass `push pointer 0` when a method calls another method on the same class (`do draw();`).',
      'Passing `nArgs` instead of `nArgs + 1` in the `call` instruction for a method.',
    ],
    quickCheck: {
      question: 'A class has 2 `static` variables and 4 `field` variables. What constant must its constructor push before `call Memory.alloc 1`?',
      options: ['2', '4', '6', '5'],
      correctIndex: 1,
      explanation: 'Only `field` variables belong inside each heap-allocated object instance, so Memory.alloc requests 4 words.',
    },
  },
  {
    topicId: 'u3-t3',
    unitId: 'unit-3',
    unitNumber: 3,
    lessonNumber: '3.3',
    title: 'Peephole Optimizations: Constant Folding & Dead Push/Pop',
    hours: 3,
    outcomes: ['CO1', 'CO2'],
    bannerImage: DIAGRAM_ASSETS.objectMemory,
    tagline: 'Slide a tiny 2–3 instruction window over your output to shrink ROM size and boost FPS.',
    mentalModel:
      'Naive compilers generate honest, repetitive code—like computing `2 + 3` at runtime or pushing `local 0` and immediately popping it back into `local 0`. A peephole optimizer slides a magnifying glass over just a few consecutive lines and replaces wasteful patterns with cleaner equivalents.',
    sections: [
      {
        heading: 'High-Impact Hack Stack Optimizations',
        body: 'Because the Hack ROM is strictly capped at 32,768 instructions, even simple peephole passes often save 20%–35% of ROM space:',
        table: {
          headers: ['Optimization Pass', 'Before', 'After', 'Savings'],
          rows: [
            ['Constant Folding', 'push const 7 ; push const 8 ; add', 'push const 15', '~12 ASM instructions'],
            ['Dead Push/Pop Pair', 'push local 0 ; pop local 0', '(deleted)', '~18 ASM instructions'],
            ['Redundant Temp Round-Trip', 'pop temp 0 ; push temp 0', '(leave on stack)', '~10 ASM instructions'],
            ['Strength Reduction', 'push x ; push 2 ; call Math.multiply 2', 'push x ; push x ; add', 'Massive cycle drop'],
            ['Push/Pop Constant Copy', 'push const 0 ; pop local i', 'D=0 ; @LCL ; A=D+M ; M=0', 'Direct zeroing'],
          ],
        },
      },
      {
        heading: 'Iterating to a Fixed Point',
        body: 'Folding `push 2; push 3; add` into `push 5` often unlocks a second fold with the next operation (`push 5; push 4; sub` → `push 1`). Run your sliding-window pass in a loop until a full sweep makes zero changes (a fixed point).',
      },
    ],
    codeExample: {
      title: 'Fixed-point constant folding pass',
      language: 'ts',
      code: `let changed = true;
while (changed) {
  changed = false;
  for (let i = 0; i < ops.length - 2; i++) {
    if (isPushConst(ops[i]) && isPushConst(ops[i + 1]) && isFoldable(ops[i + 2])) {
      ops.splice(i, 3, { op: 'push', seg: 'constant', val: evalOp(ops[i], ops[i + 1], ops[i + 2]) });
      changed = true;
    }
  }
}`,
      walkthrough:
        'Try this exact optimization live inside the **Study Lab → VM → ASM Sandbox** tab by toggling "Enable peephole optimizer"!',
    },
    pitfalls: [
      'Folding across a `label` target—another jump might enter the middle of the window, altering semantics!',
      'Not wrapping folded results to signed 16-bit integer behavior (overflow / two’s complement).',
    ],
    quickCheck: {
      question: 'Why must a peephole optimizer NEVER delete instructions across a `label` boundary?',
      options: [
        'Because labels use too much heap memory',
        'Because a `goto` or `if-goto` elsewhere can jump straight to the label, bypassing earlier instructions',
        'Because labels are only comments',
        'Because the CPU rejects folded constants after labels',
      ],
      correctIndex: 1,
      explanation: 'Any branch target starts a new basic block; combining instructions across it could change behavior when execution jumps in at the label.',
    },
  },
  {
    topicId: 'u3-t4',
    unitId: 'unit-3',
    unitNumber: 3,
    lessonNumber: '3.4',
    title: 'Build Pipelines (Make/CMake), Testing & Collaborative Engineering',
    hours: 2.5,
    outcomes: ['CO5'],
    bannerImage: DIAGRAM_ASSETS.objectMemory,
    tagline: 'Automate Jack → VM → ASM verification and ship cleanly with issues, PRs, and code reviews.',
    mentalModel:
      'Hand-running five CLI tools after every edit guarantees mistakes. A Makefile or CMake pipeline turns your entire stack into a single command (`make test`), while Git branches, pull requests, and golden diff tests let teams work on the compiler, VM translator, and OS simultaneously without breaking each other.',
    sections: [
      {
        heading: 'Automated End-to-End Pipeline Stages',
        body: 'Each stage transforms artifacts and immediately asserts correctness against golden expected files:',
        bullets: [
          '1. Compile `.jack` sources into `.vm` files with your Jack Compiler.',
          '2. Run unit & integration tests (Seven, ConvertToBin, Square, Average, Pong, ComplexArrays).',
          '3. Translate `.vm` + OS `.vm` files into a single `.asm` file with your VM Translator.',
          '4. Assemble `.asm` into `.hack` machine code and verify ROM size ≤ 32,768 instructions.',
          '5. Run automated diff assertions inside the headless VM / CPU Emulator in CI.',
        ],
      },
      {
        heading: 'Collaborative Engineering Workflow (CO5)',
        body: 'Treat your software stack like a real engineering team project:',
        bullets: [
          'Issues: break work into scoped tickets (e.g., "Support unary neg in ExpressionEmitter").',
          'Feature Branches: branch per task (`feat/symbol-table`, `fix/0-arg-return`) with atomic commits.',
          'Pull Requests: include summary, test results, and ROM instruction delta in every PR description.',
          'Code Review: review peer PRs for edge cases (nested calls, label scoping, memory leaks).',
        ],
      },
    ],
    codeExample: {
      title: 'Minimal Makefile automating the Hack software stack',
      language: 'makefile',
      code: `.PHONY: all test clean

all: build/game.hack

build/vm: src/*.jack
	@mkdir -p build/vm
	./bin/jackc src/ -o build/vm/

build/game.asm: build/vm os/*.vm
	./bin/vmtranslator build/vm/ -o build/game.asm

build/game.hack: build/game.asm
	./bin/assembler build/game.asm -o build/game.hack

test: all
	./tests/run_golden_tests.sh

clean:
	rm -rf build/`,
      walkthrough:
        'Dependency arrows guarantee Make only rebuilds the stages whose input files actually changed—saving time during rapid debugging loops.',
    },
    pitfalls: [
      'Committing generated `.asm` or `.hack` build binaries directly into Git instead of ignoring `build/` via `.gitignore`.',
      'Merging PRs without re-running the full regression suite (a small change in `writeCall` can silently break `Pong`).',
    ],
    quickCheck: {
      question: 'What is the primary purpose of running golden diff tests automatically on every Pull Request?',
      options: [
        'To replace documentation',
        'To catch regressions in VM/ASM/compiler output before merging into main',
        'To bypass code reviews',
        'To increase ROM size',
      ],
      correctIndex: 1,
      explanation: 'Automated CI golden tests verify that new changes preserve correctness across all existing programs before code enters the main branch.',
    },
  },

  // ================= UNIT 4 =================
  {
    topicId: 'u4-t1',
    unitId: 'unit-4',
    unitNumber: 4,
    lessonNumber: '4.1',
    title: 'Core Jack OS Classes (Memory, Array, String, Math, Screen, Keyboard, Sys)',
    hours: 4,
    outcomes: ['CO3'],
    bannerImage: DIAGRAM_ASSETS.hackOsLayers,
    tagline: 'Seven tiny Jack classes turn bare RAM words into a complete operating system.',
    mentalModel:
      'Think of the Hack OS as a thin protective blanket laid right over raw RAM. Hardware gives you zero multiplication, zero pixel-drawing, zero heap allocator, and zero strings—only 16-bit words. These seven classes implement every abstraction right in Jack itself!',
    sections: [
      {
        heading: 'The 7 Core OS Services',
        body: 'Every high-level Jack application depends on these libraries (plus `Output` for 11×8 bitmap text):',
        table: {
          headers: ['OS Class', 'Core Algorithm / Hardware Contract'],
          rows: [
            ['Memory', 'Creates `ram = 0` array trick for `peek`/`poke`. Free-list heap allocator from RAM[2048..16383] storing `[next, size]` headers.'],
            ['Array', 'Wraps `Memory.alloc(size)` and `Memory.deAlloc(this)` to allocate contiguous blocks.'],
            ['String', 'Stores char buffer + `len` + `maxLen`. `intValue()` multiplies accumulator by 10 + digit; `setInt()` recurses via mod 10.'],
            ['Math', 'Uses precomputed `twoToThe[0..15]` bitmask array. `multiply` uses O(16) shift-and-add; `divide` doubles `y` recursively; `sqrt` tests bits 7..0.'],
            ['Screen', 'Writes bitmasks directly into RAM[16384..24575] (512×256 px, 32 words/row, LSB leftmost). Bresenham algorithm for lines & circles.'],
            ['Keyboard', 'Polls RAM[24576] (`keyPressed()`). `readChar()` waits for press + release and echoes to screen.'],
            ['Sys', '`init()` boots Memory → Math → Screen → Output → Keyboard → Main.main → halt(). `wait()` runs calibrated busy loop.'],
          ],
        },
      },
      {
        heading: 'Screen Pixel Coordinate Formula',
        body: 'Each row of the 512-pixel-wide monochrome screen spans `512 / 16 = 32` consecutive 16-bit RAM words starting at `16384`:',
        formula: 'wordAddr = 16384 + (y × 32) + (x / 16)     |     bitMask = twoToThe[x mod 16]',
      },
    ],
    codeExample: {
      title: 'Memory.peek / poke & Math.multiply in pure Jack',
      language: 'jack',
      code: `// Memory.jack — bypassing type checks to index all of RAM
function void init() {
    let ram = 0;           // array base pointer = RAM[0]!
    let freeList = 2048;   // heap start
    let ram[freeList] = 0; // next = null
    let ram[freeList + 1] = 14334; // size = 16384 - 2048 - 2
    return;
}
function int peek(int address) { return ram[address]; }
function void poke(int address, int value) { let ram[address] = value; return; }

// Math.jack — O(16) shift-and-add multiply
function int multiply(int x, int y) {
    var int sum, shiftedX, i;
    let sum = 0;
    let shiftedX = x;
    let i = 0;
    while (i < 16) {
        if (~((y & twoToThe[i]) = 0)) { let sum = sum + shiftedX; }
        let shiftedX = shiftedX + shiftedX;
        let i = i + 1;
    }
    return sum;
}`,
      walkthrough:
        'Setting `let ram = 0;` lets Jack index any raw address `ram[address]` directly because Jack compiles `ram[i]` as `*(0 + i)` without bounds checks!',
    },
    pitfalls: [
      'Calling `Screen.init()` or `Output.init()` before `Memory.init()` and `Math.init()`—crashes because OS classes allocate arrays and use `twoToThe`.',
      'Forgetting negative number sign handling in `Math.divide` or overflowing `2 * y < 0`.',
      'Reversing bit order in `Screen.drawPixel`—bit 0 (LSB) is the **leftmost** pixel of the 16-pixel word!',
    ],
    quickCheck: {
      question: 'Which RAM word stores pixel `(x = 35, y = 2)` on the Hack Screen?',
      options: ['16384 + 64 + 2 = 16450', '16384 + 35 + 2 = 16421', '16384 + 32 + 3 = 16419', '24576'],
      correctIndex: 0,
      explanation: 'wordAddr = 16384 + (y * 32) + floor(x / 16) = 16384 + (2 * 32) + floor(35 / 16) = 16384 + 64 + 2 = 16450 (bit 3 inside that word).',
    },
  },
  {
    topicId: 'u4-t2',
    unitId: 'unit-4',
    unitNumber: 4,
    lessonNumber: '4.2',
    title: 'Event-Loop Pattern, Graphics Primitives & Sprite Animation',
    hours: 2.5,
    outcomes: ['CO4'],
    bannerImage: DIAGRAM_ASSETS.hackOsLayers,
    tagline: 'Poll keyboard without blocking, erase only what moved, and pace frames smoothly.',
    mentalModel:
      'Think of a flipbook animator on a tight budget. Clearing the entire 512×256 screen (`8,192` RAM writes) every frame makes Hack crawl. Instead, draw only the moving sprite: erase its old bounding box (or poke 0 directly over its 16×16 words), update `(x, y)`, draw the new sprite, and pause briefly with `Sys.wait`.',
    sections: [
      {
        heading: 'The Non-Blocking Game Loop',
        body: 'Unlike `Keyboard.readChar()` (which freezes your entire game waiting for a human to type), real-time games use `Keyboard.keyPressed()` inside a continuous loop:',
        bullets: [
          '1. Poll Input: read `key = Keyboard.keyPressed()` (returns 0 immediately if no key is held).',
          '2. Update Physics: adjust player velocity, apply gravity/bounds, detect collisions.',
          '3. Erase Dirty Region: draw white over only the previous sprite pixels (or restore background words).',
          '4. Draw New Frame: draw sprite bitmap directly using `Memory.poke` into `16384 + memAddress` for max speed.',
          '5. Pace Loop: call `Sys.wait(16)` so animation speed stays consistent across CPU emulator speeds.',
        ],
      },
      {
        heading: 'Direct Word Poking for Fast Sprites',
        body: 'Calling `Screen.drawPixel()` 256 times for a 16×16 sprite runs 256 function calls + multiplies + divisions! Precomputing 16-bit integer row bitmaps (using Jack Bitmap Editor patterns) and calling `Memory.poke(memAddress + offset, rowValue)` draws an entire 16-pixel horizontal row in one single write.',
      },
    ],
    codeExample: {
      title: 'Fast 16×16 sprite draw + non-blocking game loop',
      language: 'jack',
      code: `method void run() {
    var char key;
    while (~exit) {
        let key = Keyboard.keyPressed();     // non-blocking poll!
        if (key = 130) { do player.moveLeft(); }
        if (key = 132) { do player.moveRight(); }
        if (key = 81)  { let exit = true; }  // 'Q' quits cleanly
        do updateWorld();
        do Sys.wait(20);
    }
    return;
}`,
      walkthrough:
        'Hack arrow key codes are fixed: Left = `130`, Up = `131`, Right = `132`, Down = `133`, Space = `32`, Esc = `140`.',
    },
    pitfalls: [
      'Calling `Screen.clearScreen()` inside the main `while` loop—causes severe flickering and sluggish FPS.',
      'Forgetting to call `dispose()` on temporary `String` or `Array` objects inside game loops—fills up Heap RAM[2048..16383] until `ERR 6 (Heap overflow)`.',
    ],
    quickCheck: {
      question: 'Why should real-time Jack games use `Keyboard.keyPressed()` instead of `Keyboard.readChar()`?',
      options: [
        'Because `readChar()` only works in uppercase',
        'Because `keyPressed()` is non-blocking so enemies and animations keep updating when no key is pressed',
        'Because `readChar()` skips arrow keys',
        'Because `keyPressed()` draws automatically',
      ],
      correctIndex: 1,
      explanation: '`readChar()` halts execution until a key is pressed and released, freezing the game loop. `keyPressed()` immediately returns 0 or the active key code.',
    },
  },
  {
    topicId: 'u4-t3',
    unitId: 'unit-4',
    unitNumber: 4,
    lessonNumber: '4.3',
    title: 'Profiling & Performance Tuning with CPU Emulator Statistics',
    hours: 2.5,
    outcomes: ['CO4'],
    bannerImage: DIAGRAM_ASSETS.hackOsLayers,
    tagline: 'Measure where cycles and ROM instructions vanish—optimize the hottest 10% first.',
    mentalModel:
      'Guessing where a program is slow wastes hours. On the Hack platform, you have two finite budgets: **32,768 ROM instructions** (program size) and **CPU cycles per frame** (speed). Profiling reveals the exact loops and OS calls consuming 80% of runtime.',
    sections: [
      {
        heading: 'Top Hotspots on the Hack Platform',
        body: 'In almost every Jack game, profiling reveals the same four bottlenecks:',
        table: {
          headers: ['Bottleneck', 'Why It Is Slow', 'Targeted Fix'],
          rows: [
            ['`x * 32` inside draw loops', 'Calls `Math.multiply(y, 32)` (16 loop iterations + call overhead)', 'Replace with 5 additions (`y+y`) or track `rowAddr += 32`!'],
            ['Repeated `drawPixel` calls', 'Full call frame per single pixel', 'Write horizontal lines/rects word-by-word via `Memory.poke`'],
            ['Full-screen `clearScreen()`', 'Writes 8,192 words every frame', 'Dirty-rectangle erase only moving sprites'],
            ['Deeply nested OS classes', 'Unused OS helpers bloat ROM past 32K', 'Run peephole optimizer & avoid unnecessary string allocations'],
          ],
        },
      },
      {
        heading: 'ROM Size Budget Awareness',
        body: 'The Hack PC register is 15 bits wide for ROM addresses (`0..32767`). Even if your Jack code compiles cleanly to `.vm`, translating all 8 OS classes + your game can exceed 32K instructions unless your VM translator produces tight assembly and runs peephole optimization.',
      },
    ],
    codeExample: {
      title: 'Replacing Math.multiply inside a sprite loop with incremental addition',
      language: 'jack',
      code: `// SLOW: calls Math.multiply & Math.divide every single row
let addr = 16384 + (y * 32) + (x / 16);

// FAST: compute starting address once, advance row by +32
let addr = 16384 + rowOffset + colWord;
do Memory.poke(addr, 16383);
let addr = addr + 32;  // 1 fast ADD instead of Math.multiply!`,
      walkthrough:
        'Incrementing `addr = addr + 32` avoids a full VM call frame plus 16 iterations of `Math.multiply` on every single sprite row—often doubling frame rate instantly!',
    },
    pitfalls: [
      'Micro-optimizing cold initialization code (`Sys.init`) while ignoring inner rendering loops that run 60 times per second.',
      'Allocating a new `String` inside the main loop just to display a score—causes heap fragmentation and slow garbage/deAlloc pressure.',
    ],
    quickCheck: {
      question: 'What is the maximum number of Hack assembly instructions that fit inside Hack ROM?',
      options: ['4,096', '16,384', '32,768 (32K)', '65,536 (64K)'],
      correctIndex: 2,
      explanation: 'Hack addresses instructions from 0 to 32,767 (32K instructions). Exceeding it breaks the assembled ROM image.',
    },
  },
  {
    topicId: 'u4-t4',
    unitId: 'unit-4',
    unitNumber: 4,
    lessonNumber: '4.4',
    title: 'Packaging Applications: ROM Image, Documentation & Demo Showcase',
    hours: 2,
    outcomes: ['CO4', 'CO5'],
    bannerImage: DIAGRAM_ASSETS.hackOsLayers,
    tagline: 'Ship a reproducible `.hack` ROM image backed by clear architecture docs and a playable demo.',
    mentalModel:
      'Building the stack is half the win; packaging it cleanly lets any grader, peer, or recruiter run your game in one click and understand the entire journey from `.jack` source to blinking pixels on the Hack CPU.',
    sections: [
      {
        heading: 'Final Release Artifacts Checklist',
        body: 'Before submitting or presenting your Hack software stack capstone, package these five deliverables:',
        bullets: [
          'Playable `.hack` ROM image assembled from your own Jack compiler + VM translator + OS classes.',
          'Clean repository structure separating `/compiler`, `/vm-translator`, `/os`, `/game`, and `/tests`.',
          'One-command reproducible build script (`Makefile` / `CMakeLists.txt` / README steps).',
          'Architecture diagram & short design doc explaining your peephole passes, heap allocator, and profiling gains.',
          'Demo showcase: gameplay controls, known limits, ROM instruction count, and CPU emulator walkthrough screenshots or video.',
        ],
      },
      {
        heading: 'Connecting All 5 Course Outcomes (CO1–CO5)',
        body: 'Your final packaged demo proves every single course outcome together: CO1 (VM → optimized ASM), CO2 (Jack → VM compiler with symbol management), CO3 (7 OS classes), CO4 (debugged & profiled Hack game), and CO5 (Git issues, pull requests, and peer code reviews).',
      },
    ],
    codeExample: {
      title: 'Clean capstone repository structure',
      language: 'text',
      code: `hack-software-stack/
├── vm-translator/     # CO1: Parser, CodeWriter, Peephole optimizer
├── jack-compiler/     # CO2: Tokenizer, LL(1) Parser, SymbolTable, VMWriter
├── jack-os/           # CO3: Memory, Array, String, Math, Screen, Keyboard, Sys, Output
├── game-app/          # CO4: High-level Jack game + assets
├── dist/game.hack     # Final packaged ROM image (<= 32,768 instructions)
├── tests/             # Automated golden diff tests (CI on PR)
├── Makefile           # One-command pipeline build
└── README.md          # CO5: Architecture notes, controls, profiling stats`,
      walkthrough:
        'Keeping every stage cleanly decoupled makes it effortless to swap in test OS files while debugging your game, then link your own OS classes for the final `.hack` release.',
    },
    pitfalls: [
      'Testing your game only with the built-in VM Emulator OS instead of linking and testing your own compiled `.jack` OS classes.',
      'Forgetting to document exact keyboard controls or quit/restart keys in the README.',
    ],
    quickCheck: {
      question: 'Which final file format is loaded directly into the Hack CPU Emulator ROM?',
      options: ['.jack', '.vm', '.asm', '.hack (16-bit binary instructions)'],
      correctIndex: 3,
      explanation: 'The complete pipeline compiles `.jack` → `.vm` → `.asm` → `.hack`, and the `.hack` binary ROM image executes on the Hack CPU Emulator.',
    },
  },
];

export const LESSON_MAP = Object.fromEntries(LESSONS.map((l) => [l.topicId, l]));
