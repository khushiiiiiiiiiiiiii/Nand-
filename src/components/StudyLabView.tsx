import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  COURSE_OUTCOMES,
  HACK_RAM_MAP,
  JACK_OS_CLASSES,
  VM_SAMPLE_SNIPPETS,
} from '../data/courseData';
import { translateVmToHackAsm } from '../lib/vmTranslator';
import { useStudy } from '../context/StudyContext';
import type { QuizQuestion } from '../types/study';

type LabSection = 'timer' | 'quiz' | 'sandbox' | 'reference';

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.95);
  } catch {
    // Audio unavailable
  }
}

export function StudyLabView() {
  const {
    notes,
    quizResults,
    recordQuizResult,
    focusMinutesToday,
    totalFocusMinutes,
    logFocusMinutes,
  } = useStudy();

  const [section, setSection] = useState<LabSection>('sandbox');

  // --- Pomodoro State ---
  const [timerMode, setTimerMode] = useState<'focus' | 'short' | 'long'>('focus');
  const modeMinutes = timerMode === 'focus' ? 25 : timerMode === 'short' ? 5 : 15;
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setRunning(false);
    setSecondsLeft(modeMinutes * 60);
  }, [timerMode, modeMinutes]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playChime();
          if (timerMode === 'focus') {
            void logFocusMinutes(25);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, timerMode, logFocusMinutes]);

  const totalSec = modeMinutes * 60;
  const ringProgress = totalSec > 0 ? (totalSec - secondsLeft) / totalSec : 0;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const circumference = 2 * Math.PI * 108;

  // --- AI Quiz State ---
  const [quizUnit, setQuizUnit] = useState<'unit-1' | 'unit-2' | 'unit-3' | 'unit-4' | 'notes' | 'all'>('all');
  const [quizCount, setQuizCount] = useState(5);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [activeQuizTitle, setActiveQuizTitle] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleGenerateQuiz = async () => {
    setQuizLoading(true);
    setQuizError(null);
    setSubmitted(false);
    setAnswers({});
    try {
      const res = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitId: quizUnit,
          count: quizCount,
          notes: quizUnit === 'notes' ? notes.slice(0, 6).map((n) => ({
            title: n.title,
            unitId: n.unitId,
            content: n.content,
          })) : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate quiz.');
      setActiveQuizTitle(data.title || 'Hack Stack Practice Quiz');
      setQuestions(Array.isArray(data.questions) ? data.questions : []);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    const score = questions.reduce(
      (sum, q, idx) => sum + (answers[idx] === q.correctIndex ? 1 : 0),
      0
    );
    setSubmitted(true);
    await recordQuizResult({
      unitId: quizUnit,
      title: activeQuizTitle,
      score,
      total: questions.length,
    });
  };

  // --- VM -> ASM Sandbox State ---
  const [vmCode, setVmCode] = useState(VM_SAMPLE_SNIPPETS[0].code);
  const [optimize, setOptimize] = useState(true);
  const [copied, setCopied] = useState(false);

  const translation = useMemo(
    () => translateVmToHackAsm(vmCode, { optimize, fileName: 'Demo' }),
    [vmCode, optimize]
  );

  const handleCopyAsm = async () => {
    try {
      await navigator.clipboard.writeText(translation.asmLines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-10 pb-20">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-sky-300/90 mb-2">
            Hands-on tools · Translator · Practice quizzes · Focus timer
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight">
            Study Lab
          </h1>
        </div>

        {/* Segmented Tool Switch */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#070E20] border border-sky-400/14 w-fit">
          {[
            { id: 'sandbox', label: 'VM → ASM Sandbox' },
            { id: 'quiz', label: 'Practice Quiz' },
            { id: 'timer', label: 'Focus Timer' },
            { id: 'reference', label: 'Hack Reference' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id as LabSection)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                section === tab.id
                  ? 'bg-sky-400 text-[#03060E] font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* === TAB 1: VM -> ASM SANDBOX === */}
      {section === 'sandbox' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {VM_SAMPLE_SNIPPETS.map((sample) => (
                <button
                  key={sample.label}
                  onClick={() => setVmCode(sample.code)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0A1226] border border-sky-400/18 hover:border-sky-300/45 text-xs text-slate-200 hover:text-white cursor-pointer transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2.5 text-sm text-sky-100 cursor-pointer">
              <input
                type="checkbox"
                checked={optimize}
                onChange={(e) => setOptimize(e.target.checked)}
                className="accent-sky-400 w-4 h-4"
              />
              <span>Enable peephole optimizer</span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Input VM Pane */}
            <div className="rounded-2xl bg-[#0A1226] border border-sky-400/18 flex flex-col overflow-hidden">
              <div className="px-5 py-3.5 border-b border-sky-400/12 flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium text-white">Hack VM Input</span>
                <span className="tabular-nums">{translation.originalVmCount} commands</span>
              </div>
              <textarea
                value={vmCode}
                onChange={(e) => setVmCode(e.target.value)}
                spellCheck={false}
                className="flex-1 min-h-[380px] p-5 bg-[#040814] font-mono text-sm text-sky-100 leading-relaxed focus:outline-none resize-none"
              />
            </div>

            {/* Output ASM Pane */}
            <div className="rounded-2xl bg-[#0A1226] border border-sky-400/25 flex flex-col overflow-hidden glow-frame">
              <div className="px-5 py-3.5 border-b border-sky-400/12 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-medium text-white">Hack Assembly Output</span>
                  <span className="text-sky-300 tabular-nums">
                    {translation.instructionCount} instructions
                  </span>
                </div>
                <button
                  onClick={() => void handleCopyAsm()}
                  className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Copied' : 'Copy ASM'}
                </button>
              </div>
              <pre className="flex-1 min-h-[380px] max-h-[500px] overflow-auto p-5 bg-[#040814] font-mono text-xs sm:text-[13px] leading-relaxed">
                {translation.asmLines.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith('//')
                        ? 'text-sky-300/75 mt-1'
                        : line.startsWith('(')
                        ? 'text-indigo-300 font-semibold'
                        : 'text-slate-100'
                    }
                  >
                    {line}
                  </div>
                ))}
              </pre>
            </div>
          </div>

          {translation.optimizationsApplied.length > 0 && (
            <div className="rounded-2xl bg-[#0A1226]/90 border border-sky-400/20 p-5">
              <p className="text-xs font-semibold text-sky-300 mb-2">
                Peephole optimizations applied ({translation.originalVmCount} → {translation.optimizedVmCount} VM commands)
              </p>
              <ul className="space-y-1 text-xs font-mono text-slate-300">
                {translation.optimizationsApplied.map((opt, i) => (
                  <li key={i}>{opt}</li>
                ))}
              </ul>
            </div>
          )}

          {translation.errors.length > 0 && (
            <div className="rounded-2xl bg-rose-500/10 border border-rose-400/30 p-4 text-xs text-rose-200 space-y-1">
              {translation.errors.map((err, i) => (
                <p key={i}>{err}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* === TAB 2: AI PRACTICE QUIZ === */}
      {section === 'quiz' && (
        <div className="space-y-8">
          <div className="rounded-2xl bg-[#0A1226] border border-sky-400/18 p-6 sm:p-7 flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 max-w-xl">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Quiz Scope</label>
                <select
                  value={quizUnit}
                  onChange={(e) => setQuizUnit(e.target.value as typeof quizUnit)}
                  className="w-full rounded-xl bg-[#040814] border border-sky-400/20 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="all">Full Course (Units 1–4)</option>
                  <option value="unit-1">Unit 1: VM & Translator</option>
                  <option value="unit-2">Unit 2: Compiler Front-End</option>
                  <option value="unit-3">Unit 3: Compiler Back-End</option>
                  <option value="unit-4">Unit 4: OS & Applications</option>
                  <option value="notes" disabled={notes.length === 0}>
                    From My Uploaded Notes ({notes.length})
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Questions</label>
                <select
                  value={quizCount}
                  onChange={(e) => setQuizCount(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#040814] border border-sky-400/20 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value={4}>4 questions</option>
                  <option value={5}>5 questions</option>
                  <option value={8}>8 questions</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => void handleGenerateQuiz()}
              disabled={quizLoading}
              className="px-6 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-sm font-semibold inline-flex items-center justify-center gap-2 glow-btn cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              {quizLoading ? 'Building Quiz…' : 'Generate Quiz'}
            </button>
          </div>

          {quizError && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-400/30 p-4 text-sm text-rose-200">
              {quizError}
            </div>
          )}

          {questions.length > 0 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold text-white">{activeQuizTitle}</h2>
                {submitted && (
                  <span className="text-base font-semibold text-sky-300 tabular-nums glow-text">
                    Score:{' '}
                    {questions.reduce((s, q, i) => s + (answers[i] === q.correctIndex ? 1 : 0), 0)} /{' '}
                    {questions.length}
                  </span>
                )}
              </div>

              {questions.map((q, qi) => {
                const picked = answers[qi];
                const isCorrect = picked === q.correctIndex;
                return (
                  <div
                    key={qi}
                    className="rounded-2xl bg-[#0A1226] border border-sky-400/15 p-6 space-y-4"
                  >
                    <p className="text-base font-medium text-white leading-snug">
                      {qi + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {q.options.map((opt, oi) => {
                        const selected = picked === oi;
                        let style =
                          'bg-[#040814] border-sky-400/15 text-slate-200 hover:border-sky-300/45';
                        if (submitted) {
                          if (oi === q.correctIndex) {
                            style = 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100';
                          } else if (selected && !isCorrect) {
                            style = 'bg-rose-500/15 border-rose-400/50 text-rose-100';
                          } else {
                            style = 'bg-[#040814] border-sky-400/10 text-slate-400';
                          }
                        } else if (selected) {
                          style = 'bg-sky-500/20 border-sky-300 text-white';
                        }

                        return (
                          <button
                            key={oi}
                            disabled={submitted}
                            onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                            className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer disabled:cursor-default ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <div className="pt-2 flex items-start gap-2.5 text-sm text-slate-300">
                        {isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                        )}
                        <p>{q.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}

              {!submitted && (
                <button
                  onClick={() => void handleSubmitQuiz()}
                  disabled={Object.keys(answers).length < questions.length}
                  className="px-6 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-sm font-semibold glow-btn cursor-pointer disabled:opacity-50"
                >
                  Submit Answers
                </button>
              )}
            </div>
          )}

          {/* Quiz Score History */}
          {quizResults.length > 0 && (
            <section className="rounded-2xl bg-[#0A1226]/90 border border-sky-400/15 overflow-hidden">
              <div className="px-6 py-4 border-b border-sky-400/10">
                <h3 className="text-base font-semibold text-white">Recent Quiz History</h3>
              </div>
              <div className="divide-y divide-sky-400/10">
                {quizResults.slice(0, 8).map((r) => (
                  <div key={r.id} className="px-6 py-3.5 flex items-center justify-between text-sm">
                    <div>
                      <p className="text-white font-medium">{r.title}</p>
                      <p className="text-xs text-slate-400">
                        {r.unitId.toUpperCase()} · {new Date(r.createdAtMs).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-sky-300 tabular-nums">
                      {r.score} / {r.total}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* === TAB 3: POMODORO FOCUS TIMER === */}
      {section === 'timer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 rounded-3xl bg-[#0A1226] border border-sky-400/20 p-10 flex flex-col items-center glow-frame">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#040814] border border-sky-400/15 mb-8">
              {[
                { id: 'focus', label: '25m Focus' },
                { id: 'short', label: '5m Break' },
                { id: 'long', label: '15m Long Break' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setTimerMode(m.id as 'focus' | 'short' | 'long')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    timerMode === m.id
                      ? 'bg-sky-400 text-[#03060E] font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="relative w-64 h-64 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240">
                <circle
                  cx="120"
                  cy="120"
                  r="108"
                  stroke="rgba(56,189,248,0.12)"
                  strokeWidth="10"
                  fill="none"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="108"
                  stroke="#38BDF8"
                  strokeWidth="10"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - ringProgress)}
                  style={{
                    filter: 'drop-shadow(0 0 10px rgba(56,189,248,0.75))',
                    transition: 'stroke-dashoffset 0.5s ease',
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-mono font-semibold text-white tabular-nums glow-text">
                  {mm}:{ss}
                </span>
                <span className="mt-2 text-xs text-sky-300/85 capitalize">
                  {timerMode === 'focus' ? 'Deep Study Session' : 'Rest Interval'}
                </span>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-3">
              <button
                onClick={() => setRunning((r) => !r)}
                className="px-7 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-sm font-semibold inline-flex items-center gap-2 glow-btn cursor-pointer"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {running ? 'Pause' : 'Start Timer'}
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(modeMinutes * 60);
                }}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-sky-400/20 text-slate-200 cursor-pointer"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#0A1226] border border-sky-400/15 p-6">
              <p className="text-xs text-slate-400 mb-1.5">Focused Today</p>
              <p className="text-4xl font-semibold text-white tabular-nums">
                {focusMinutesToday} <span className="text-lg font-normal text-slate-400">min</span>
              </p>
            </div>
            <div className="rounded-2xl bg-[#0A1226] border border-sky-400/15 p-6">
              <p className="text-xs text-slate-400 mb-1.5">All-Time Focus Time</p>
              <p className="text-4xl font-semibold text-sky-300 tabular-nums">
                {totalFocusMinutes} <span className="text-lg font-normal text-slate-400">min</span>
              </p>
              <button
                onClick={() => void logFocusMinutes(25)}
                className="mt-4 text-xs text-sky-300 hover:text-sky-200 cursor-pointer"
              >
                + Log a completed 25m session manually
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === TAB 4: HACK REFERENCE === */}
      {section === 'reference' && (
        <div className="space-y-8">
          {/* RAM Map & Call Stack Frame */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-7 rounded-2xl bg-[#0A1226] border border-sky-400/18 overflow-hidden">
              <div className="px-6 py-4 border-b border-sky-400/12">
                <h2 className="text-lg font-semibold text-white">Hack RAM Memory Map</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-sky-400/12 text-xs text-sky-300 text-left">
                      <th className="px-5 py-3 font-medium">Address</th>
                      <th className="px-5 py-3 font-medium">Segment</th>
                      <th className="px-5 py-3 font-medium">Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-400/10">
                    {HACK_RAM_MAP.map((row) => (
                      <tr key={row.range} className="hover:bg-sky-500/[0.03]">
                        <td className="px-5 py-3 font-mono text-xs text-sky-200 tabular-nums whitespace-nowrap">
                          {row.range}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-white font-medium whitespace-nowrap">
                          {row.name}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-300">{row.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Clean Visual VM Call Frame Stack Diagram */}
            <div className="lg:col-span-5 rounded-2xl bg-[#0A1226] border border-sky-400/18 p-6">
              <h2 className="text-lg font-semibold text-white mb-1">VM Call Frame Layout</h2>
              <p className="text-xs text-slate-400 mb-5">Stack grows downward on the diagram (toward higher RAM).</p>
              <div className="space-y-1.5 font-mono text-xs">
                {[
                  { label: 'argument 0 … n-1', ptr: 'ARG →', tone: 'bg-sky-500/12 border-sky-400/30 text-sky-100' },
                  { label: 'return-address', ptr: 'FRAME - 5', tone: 'bg-indigo-500/15 border-indigo-400/30 text-indigo-100' },
                  { label: 'saved LCL', ptr: 'FRAME - 4', tone: 'bg-[#060C1D] border-sky-400/20 text-slate-200' },
                  { label: 'saved ARG', ptr: 'FRAME - 3', tone: 'bg-[#060C1D] border-sky-400/20 text-slate-200' },
                  { label: 'saved THIS', ptr: 'FRAME - 2', tone: 'bg-[#060C1D] border-sky-400/20 text-slate-200' },
                  { label: 'saved THAT', ptr: 'FRAME - 1', tone: 'bg-[#060C1D] border-sky-400/20 text-slate-200' },
                  { label: 'local 0 … k-1', ptr: 'LCL / FRAME →', tone: 'bg-sky-500/16 border-sky-300/40 text-sky-100' },
                  { label: 'callee working stack', ptr: 'SP →', tone: 'bg-blue-500/12 border-sky-400/25 text-slate-200' },
                ].map((slot) => (
                  <div
                    key={slot.label}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-lg border ${slot.tone}`}
                  >
                    <span>{slot.label}</span>
                    <span className="text-[11px] text-sky-300/90 tabular-nums">{slot.ptr}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Jack OS Reference */}
          <div className="rounded-2xl bg-[#0A1226] border border-sky-400/18 overflow-hidden">
            <div className="px-6 py-4 border-b border-sky-400/12">
              <h2 className="text-lg font-semibold text-white">Core Jack OS Classes</h2>
            </div>
            <div className="divide-y divide-sky-400/10">
              {JACK_OS_CLASSES.map((cls) => (
                <div key={cls.name} className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-2">
                  <div className="md:col-span-2 font-mono text-sm font-semibold text-sky-300">
                    {cls.name}
                  </div>
                  <div className="md:col-span-5 font-mono text-xs text-white leading-relaxed">
                    {cls.methods}
                  </div>
                  <div className="md:col-span-5 text-xs text-slate-400 leading-relaxed">
                    {cls.note}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Course Outcomes Quick List */}
          <div className="rounded-2xl bg-[#0A1226] border border-sky-400/18 p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">Course Outcomes Summary</h2>
            {COURSE_OUTCOMES.map((co) => (
              <p key={co.id} className="text-sm text-slate-300">
                <span className="font-mono font-semibold text-sky-300 mr-3">{co.id}</span>
                {co.description}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
