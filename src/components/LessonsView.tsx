import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ListChecks,
  Menu,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { COURSE_OUTCOMES, COURSE_UNITS, GOJO_ASSETS } from '../data/courseData';
import { DIAGRAM_ASSETS, LESSONS } from '../data/lessonsData';
import { useStudy } from '../context/StudyContext';
import { GojoImage } from './GojoImage';
import { TopicDiagram } from './TopicDiagrams';

interface LessonsViewProps {
  initialTopicId?: string;
}

export function LessonsView({ initialTopicId }: LessonsViewProps) {
  const { completedTopics, toggleTopic } = useStudy();
  const [selectedId, setSelectedId] = useState<string>(initialTopicId || LESSONS[0].topicId);
  const [mobileIndexOpen, setMobileIndexOpen] = useState(false);

  // Quick check state
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  // Inline AI Q&A for the current lesson
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (initialTopicId) setSelectedId(initialTopicId);
  }, [initialTopicId]);

  useEffect(() => {
    setPickedOption(null);
    setAiAnswer(null);
    setAiError(null);
    setAiQuestion('');
  }, [selectedId]);

  const isCoGuide = selectedId === 'co-guide';
  const lessonIndex = LESSONS.findIndex((l) => l.topicId === selectedId);
  const lesson = lessonIndex >= 0 ? LESSONS[lessonIndex] : LESSONS[0];
  const prevLesson = lessonIndex > 0 ? LESSONS[lessonIndex - 1] : null;
  const nextLesson = lessonIndex >= 0 && lessonIndex < LESSONS.length - 1 ? LESSONS[lessonIndex + 1] : null;
  const isCompleted = completedTopics.includes(lesson.topicId);

  const selectLesson = (id: string) => {
    setSelectedId(id);
    setMobileIndexOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskLessonAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiQuestion.trim();
    if (!q || aiBusy) return;
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: `I am currently studying Lesson ${lesson.lessonNumber}: "${lesson.title}" (${lesson.unitId}). My question: ${q}`,
          notes: [],
          history: [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reach AI tutor.');
      setAiAnswer(data.answer);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to answer right now.');
    } finally {
      setAiBusy(false);
    }
  };

  const sidebarContent = (
    <div className="space-y-6">
      {COURSE_UNITS.map((unit) => {
        const unitLessons = LESSONS.filter((l) => l.unitId === unit.id);
        const unitDone = unitLessons.filter((l) => completedTopics.includes(l.topicId)).length;
        return (
          <div key={unit.id}>
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-xs font-semibold text-sky-300">
                Unit {unit.number}: {unit.shortTitle}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {unitDone}/{unitLessons.length}
              </span>
            </div>
            <div className="space-y-1">
              {unitLessons.map((item) => {
                const active = selectedId === item.topicId;
                const done = completedTopics.includes(item.topicId);
                return (
                  <button
                    key={item.topicId}
                    onClick={() => selectLesson(item.topicId)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-2.5 text-xs transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-400/18 border border-sky-300/40 text-white font-medium'
                        : 'border border-transparent text-slate-300 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded shrink-0 flex items-center justify-center border ${
                        done
                          ? 'bg-sky-400 border-sky-300 text-[#03060E]'
                          : 'border-sky-400/30 bg-[#040814]'
                      }`}
                    >
                      {done && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span className="leading-snug">
                      <span className="text-sky-300/80 font-mono mr-1.5">{item.lessonNumber}</span>
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Dedicated CO1-CO5 Mastery Guide */}
      <div className="pt-3 border-t border-sky-400/12">
        <button
          onClick={() => selectLesson('co-guide')}
          className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs transition-all cursor-pointer ${
            isCoGuide
              ? 'bg-indigo-500/20 border border-indigo-300/45 text-white font-medium'
              : 'border border-transparent text-slate-300 hover:text-white hover:bg-white/[0.04]'
          }`}
        >
          <ListChecks className="w-4 h-4 text-indigo-300 shrink-0" />
          <span>Course Outcomes Guide (CO1–CO5)</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="pb-20">
      {/* Mobile Lesson Picker Bar */}
      <div className="lg:hidden mb-5">
        <button
          onClick={() => setMobileIndexOpen((o) => !o)}
          className="w-full px-4 py-3 rounded-xl bg-[#0A1226] border border-sky-400/20 flex items-center justify-between text-sm text-white cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Menu className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="truncate">
              {isCoGuide ? 'Course Outcomes Guide' : `${lesson.lessonNumber} · ${lesson.title}`}
            </span>
          </span>
          <span className="text-xs text-sky-300 shrink-0 ml-3">All Lessons</span>
        </button>

        {mobileIndexOpen && (
          <div className="mt-2 rounded-2xl bg-[#0A1226] border border-sky-400/25 p-4 max-h-[65vh] overflow-y-auto">
            <div className="flex justify-end mb-2">
              <button onClick={() => setMobileIndexOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Sidebar Index */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 rounded-2xl bg-[#0A1226]/85 border border-sky-400/15 p-5 max-h-[calc(100vh-120px)] overflow-y-auto">
          {sidebarContent}
        </aside>

        {/* Main Lesson Canvas */}
        <article className="lg:col-span-9 space-y-9 min-w-0">
          {isCoGuide ? (
            <div className="space-y-8">
              <div className="relative rounded-3xl overflow-hidden border border-indigo-400/25 bg-[#050A18] min-h-[210px] flex items-end glow-frame">
                <GojoImage
                  src={DIAGRAM_ASSETS.hackOsLayers}
                  alt="Course Outcomes architecture"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#03060E] via-[#050A18]/78 to-[#050A18]/35" />
                <div className="relative z-10 p-7 sm:p-9">
                  <p className="text-xs font-medium text-sky-300 mb-2">Complete outcome roadmap</p>
                  <h1 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                    Course Outcomes Mastery Guide (CO1–CO5)
                  </h1>
                  <p className="mt-2 text-sm text-slate-300 max-w-2xl">
                    How every single unit, project artifact, and engineering practice connects to your final Hack software stack.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {COURSE_OUTCOMES.map((co) => {
                  const guidance: Record<string, { artifact: string; howToProve: string; lessons: string[] }> = {
                    CO1: {
                      artifact: 'VM Translator (Projects 7 & 8)',
                      howToProve: 'Passes StackArithmetic, MemoryAccess, ProgramFlow, and FunctionCalls (FibonacciElement, StaticsTest) with template methods and peephole optimization.',
                      lessons: ['1.1', '1.2', '1.3', '1.4', '3.3'],
                    },
                    CO2: {
                      artifact: 'Two-Phase Jack Compiler (Projects 10 & 11)',
                      howToProve: 'Tokenizer + LL(1) recursive descent parser + class/subroutine symbol tables emitting valid VM code for objects, arrays, and control flow with clear error spans.',
                      lessons: ['2.1', '2.2', '2.3', '2.4', '3.1', '3.2'],
                    },
                    CO3: {
                      artifact: 'Core Jack OS Libraries (Project 12)',
                      howToProve: 'Implements Memory (alloc/deAlloc), Array, String, Math (multiply/divide/sqrt), Screen (lines/circles), Keyboard, and Sys with clean RAM contracts.',
                      lessons: ['4.1'],
                    },
                    CO4: {
                      artifact: 'High-Level Hack Game & Profiled ROM (Project 9 + Capstone)',
                      howToProve: 'Smooth non-blocking game loop using dirty-rect sprite animation, CPU emulator profiling, and packaged .hack ROM fitting ≤ 32,768 instructions.',
                      lessons: ['4.2', '4.3', '4.4'],
                    },
                    CO5: {
                      artifact: 'Collaborative Git Repo & CI Pipeline',
                      howToProve: 'Tracked issues, feature branches, reviewed pull requests, Makefile/CMake automation, golden diff tests, and clear README architecture documentation.',
                      lessons: ['3.4', '4.4'],
                    },
                  };
                  const g = guidance[co.id];
                  return (
                    <div key={co.id} className="rounded-2xl bg-[#0A1226]/90 border border-sky-400/18 p-6 sm:p-7 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="text-xl font-semibold text-white">
                          <span className="font-mono text-sky-300 mr-3">{co.id}</span>
                          {co.description}
                        </h2>
                      </div>
                      <p className="text-sm text-sky-200/90 font-medium">Primary Deliverable: {g.artifact}</p>
                      <p className="text-sm text-slate-300 leading-relaxed">{g.howToProve}</p>
                      <p className="text-xs text-slate-400 pt-1">
                        Covered in lessons: <span className="font-mono text-sky-300">{g.lessons.join(' · ')}</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Lesson Hero Blueprint Banner */}
              <header className="relative rounded-3xl overflow-hidden border border-sky-400/22 bg-[#050A18] min-h-[220px] flex items-end glow-frame">
                <GojoImage
                  src={lesson.bannerImage}
                  alt={lesson.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#03060E] via-[#040918]/80 to-[#040918]/25" />

                <div className="relative z-10 w-full p-7 sm:p-9 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                  <div className="max-w-2xl">
                    <p className="text-xs font-medium text-sky-300 mb-2 tabular-nums">
                      Lesson {lesson.lessonNumber} · Unit {lesson.unitNumber} · {lesson.hours} hrs · {lesson.outcomes.join(', ')}
                    </p>
                    <h1 className="text-2xl sm:text-4xl font-semibold text-white tracking-tight leading-tight [text-wrap:balance]">
                      {lesson.title}
                    </h1>
                    <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
                      {lesson.tagline}
                    </p>
                  </div>

                  <button
                    onClick={() => void toggleTopic(lesson.topicId)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer transition-all whitespace-nowrap ${
                      isCompleted
                        ? 'bg-sky-400/20 border border-sky-300/50 text-sky-200'
                        : 'bg-sky-400 hover:bg-sky-300 text-[#03060E] glow-btn'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    {isCompleted ? 'Completed' : 'Mark Complete'}
                  </button>
                </div>
              </header>

              {/* Mental Model / Intuition */}
              <section className="rounded-2xl bg-[#0A1226]/90 border border-sky-400/18 p-6 sm:p-7 flex flex-col sm:flex-row items-start gap-5">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-sky-300/45 shrink-0 shadow-[0_0_18px_rgba(56,189,248,0.3)] bg-[#040814]">
                  <GojoImage
                    src={GOJO_ASSETS.avatar}
                    alt="Intuition guide"
                    className="w-full h-full object-cover scale-[1.06]"
                  />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-sky-200 mb-1.5">The Mental Model</h2>
                  <p className="text-[15px] text-slate-200 leading-relaxed">{lesson.mentalModel}</p>
                </div>
              </section>

              {/* Interactive Topic Diagram */}
              <TopicDiagram topicId={lesson.topicId} />

              {/* Core Teaching Subsections */}
              <div className="space-y-8">
                {lesson.sections.map((sec) => (
                  <section
                    key={sec.heading}
                    className="rounded-2xl bg-[#0A1226]/85 border border-sky-400/14 p-6 sm:p-8 space-y-4"
                  >
                    <h2 className="text-xl sm:text-2xl font-semibold text-white">{sec.heading}</h2>
                    <p className="text-[15px] text-slate-300 leading-relaxed">{sec.body}</p>

                    {sec.formula && (
                      <div className="rounded-xl bg-[#040814] border border-sky-400/25 px-5 py-3.5 font-mono text-sm text-sky-200 overflow-x-auto">
                        {sec.formula}
                      </div>
                    )}

                    {sec.bullets && (
                      <ul className="space-y-2.5 pl-5 list-disc text-sm text-slate-200 leading-relaxed">
                        {sec.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}

                    {sec.table && (
                      <div className="overflow-x-auto rounded-xl border border-sky-400/15 bg-[#040814]">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-sky-400/15 text-xs text-sky-300 text-left">
                              {sec.table.headers.map((h) => (
                                <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-sky-400/10">
                            {sec.table.rows.map((row, ri) => (
                              <tr key={ri} className="hover:bg-sky-500/[0.03]">
                                {row.map((cell, ci) => (
                                  <td
                                    key={ci}
                                    className={`px-4 py-3 text-xs sm:text-[13px] leading-relaxed ${
                                      ci === 0 ? 'font-mono text-white font-medium' : 'text-slate-300'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                ))}
              </div>

              {/* Annotated Code Example */}
              <section className="rounded-2xl bg-[#050B1C] border border-sky-400/22 overflow-hidden">
                <div className="px-6 py-4 border-b border-sky-400/14 flex items-center justify-between gap-4">
                  <h2 className="text-base font-semibold text-white">{lesson.codeExample.title}</h2>
                  <span className="text-xs font-mono text-sky-300 uppercase">
                    {lesson.codeExample.language}
                  </span>
                </div>
                <pre className="p-6 bg-[#030712] overflow-x-auto font-mono text-xs sm:text-[13px] text-sky-100 leading-relaxed">
                  <code>{lesson.codeExample.code}</code>
                </pre>
                <div className="px-6 py-4 border-t border-sky-400/12 text-sm text-slate-300 leading-relaxed">
                  {lesson.codeExample.walkthrough}
                </div>
              </section>

              {/* Common Pitfalls */}
              <section className="rounded-2xl bg-[#0E1325]/90 border border-amber-400/25 p-6 sm:p-7 space-y-3">
                <div className="flex items-center gap-2.5 text-amber-200 font-semibold text-base">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <h2>Common Pitfalls to Watch For</h2>
                </div>
                <ul className="space-y-2.5 pl-5 list-disc text-sm text-slate-200 leading-relaxed">
                  {lesson.pitfalls.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </section>

              {/* Interactive Quick Check */}
              <section className="rounded-2xl bg-[#0A1226] border border-sky-400/22 p-6 sm:p-7 space-y-4">
                <h2 className="text-lg font-semibold text-white">Quick Understanding Check</h2>
                <p className="text-sm text-slate-200 leading-relaxed">{lesson.quickCheck.question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {lesson.quickCheck.options.map((opt, idx) => {
                    const answered = pickedOption !== null;
                    const isPicked = pickedOption === idx;
                    const isRight = idx === lesson.quickCheck.correctIndex;
                    let cls = 'bg-[#040814] border-sky-400/18 text-slate-200 hover:border-sky-300/50';
                    if (answered) {
                      if (isRight) cls = 'bg-emerald-500/16 border-emerald-400/50 text-emerald-100';
                      else if (isPicked) cls = 'bg-rose-500/16 border-rose-400/50 text-rose-100';
                      else cls = 'bg-[#040814] border-sky-400/10 text-slate-500';
                    }
                    return (
                      <button
                        key={idx}
                        onClick={() => setPickedOption(idx)}
                        className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {pickedOption !== null && (
                  <div className="flex items-start gap-2.5 pt-2 text-sm text-slate-200">
                    {pickedOption === lesson.quickCheck.correctIndex ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                    )}
                    <p>{lesson.quickCheck.explanation}</p>
                  </div>
                )}
              </section>

              {/* Inline Ask AI About This Lesson */}
              <section className="rounded-2xl bg-[#0A1226]/90 border border-sky-400/18 p-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <BookOpen className="w-4 h-4 text-sky-300" />
                  <span>Still curious? Ask AI about Lesson {lesson.lessonNumber}</span>
                </div>
                <form onSubmit={(e) => void handleAskLessonAi(e)} className="flex gap-3">
                  <input
                    type="text"
                    value={aiQuestion}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    placeholder={`Ask anything about ${lesson.title.toLowerCase()}…`}
                    className="flex-1 rounded-xl bg-[#040814] border border-sky-400/20 focus:border-sky-400 focus:outline-none px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={aiBusy || !aiQuestion.trim()}
                    className="px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {aiBusy ? 'Thinking…' : 'Ask'}
                  </button>
                </form>
                {aiError && <p className="text-xs text-rose-300">{aiError}</p>}
                {aiAnswer && (
                  <div className="rounded-xl bg-[#040814] border border-sky-400/18 p-5 ai-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiAnswer}</ReactMarkdown>
                  </div>
                )}
              </section>

              {/* Previous / Next Navigation */}
              <nav className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-4 border-t border-sky-400/12">
                {prevLesson ? (
                  <button
                    onClick={() => selectLesson(prevLesson.topicId)}
                    className="text-left px-5 py-3.5 rounded-xl bg-[#0A1226] border border-sky-400/18 hover:border-sky-300/45 transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                      <ArrowLeft className="w-3 h-3" /> Previous Lesson
                    </span>
                    <p className="text-sm font-medium text-white mt-0.5">
                      {prevLesson.lessonNumber} · {prevLesson.title}
                    </p>
                  </button>
                ) : (
                  <div />
                )}

                {nextLesson ? (
                  <button
                    onClick={() => selectLesson(nextLesson.topicId)}
                    className="text-right px-5 py-3.5 rounded-xl bg-[#0A1226] border border-sky-400/18 hover:border-sky-300/45 transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] text-sky-300 inline-flex items-center gap-1">
                      Next Lesson <ArrowRight className="w-3 h-3" />
                    </span>
                    <p className="text-sm font-medium text-white mt-0.5">
                      {nextLesson.lessonNumber} · {nextLesson.title}
                    </p>
                  </button>
                ) : (
                  <button
                    onClick={() => selectLesson('co-guide')}
                    className="text-right px-5 py-3.5 rounded-xl bg-indigo-500/16 border border-indigo-400/35 hover:border-indigo-300/60 transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] text-indigo-200 inline-flex items-center gap-1">
                      Final Review <ArrowRight className="w-3 h-3" />
                    </span>
                    <p className="text-sm font-medium text-white mt-0.5">
                      Course Outcomes Guide (CO1–CO5)
                    </p>
                  </button>
                )}
              </nav>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
