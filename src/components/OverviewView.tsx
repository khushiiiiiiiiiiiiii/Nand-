import { ArrowRight, BookOpen, Brain, Check, FileText, Layers, Timer } from 'lucide-react';
import {
  ALL_TOPICS,
  COURSE_OUTCOMES,
  COURSE_UNITS,
  GOJO_ASSETS,
  TOTAL_HOURS,
} from '../data/courseData';
import { useStudy } from '../context/StudyContext';
import type { NavTab, UnitId } from '../types/study';
import { GojoImage } from './GojoImage';

interface OverviewViewProps {
  onNavigate: (tab: NavTab, unitFilter?: UnitId | 'all') => void;
}

export function OverviewView({ onNavigate }: OverviewViewProps) {
  const {
    completedTopics,
    flashcards,
    notes,
    focusMinutesToday,
    quizResults,
    user,
  } = useStudy();

  const totalTopics = ALL_TOPICS.length;
  const doneTopics = ALL_TOPICS.filter((t) => completedTopics.includes(t.id)).length;
  const overallPct = Math.round((doneTopics / totalTopics) * 100);

  const completedHours = ALL_TOPICS.filter((t) => completedTopics.includes(t.id)).reduce(
    (sum, t) => sum + t.hours,
    0
  );
  const masteredCards = flashcards.filter((c) => c.status === 'mastered').length;

  return (
    <div className="space-y-14 pb-20">
      {/* Hero Banner with Gojo Satoru Artwork */}
      <section className="relative rounded-3xl overflow-hidden border border-sky-400/20 bg-[#050A18] glow-frame min-h-[380px] lg:min-h-[430px] flex items-stretch">
        {/* Background artwork cropped cleanly to remove subtle top/bottom bars */}
        <div className="absolute inset-0">
          <GojoImage
            src={GOJO_ASSETS.hero}
            alt="Gojo Satoru amid glowing blue infinity rings"
            className="w-full h-full object-cover object-[76%_28%] scale-[1.18]"
            fallbackLabel="Limitless Stack"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#03060E] via-[#040917]/90 to-[#040917]/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#03060E]/85 via-transparent to-[#03060E]/20" />
        </div>

        {/* Left Content Anchor */}
        <div className="relative z-10 flex flex-col justify-center max-w-2xl px-7 py-12 sm:px-12 lg:px-14">
          <p className="text-xs font-medium tracking-wide text-sky-300/90 mb-4">
            45 hours · 4 units · Hack computer software stack
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold text-white tracking-tight leading-[1.08] [text-wrap:balance] glow-text">
            Build the complete software stack from scratch
          </h1>
          <p className="mt-5 text-base sm:text-[17px] text-slate-300/95 leading-relaxed max-w-xl">
            Master the Virtual Machine translator, two-phase Jack compiler, and core OS libraries—backed by spaced-repetition flashcards, uploaded notes, and live AI answers.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              onClick={() => onNavigate('syllabus', 'all')}
              className="px-6 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-sm font-semibold inline-flex items-center gap-2 glow-btn cursor-pointer"
            >
              Start Learning
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('notes')}
              className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-sky-400/25 text-sky-100 text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-sky-300" />
              Upload Notes & Ask AI
            </button>
          </div>

          {!user && (
            <p className="mt-6 text-xs text-slate-400">
              Studying in local browser mode. Sign in at the top right to sync across devices.
            </p>
          )}
        </div>
      </section>

      {/* 4-Column Progress Metrics Strip */}
      <section aria-label="Study metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="rounded-2xl bg-[#0A1226]/85 border border-sky-400/14 p-6">
          <p className="text-xs text-slate-400 mb-2">Course Progress</p>
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="text-3xl font-semibold text-white">{overallPct}%</span>
            <span className="text-sm text-sky-300/90">
              {doneTopics} of {totalTopics} topics
            </span>
          </div>
          <div className="mt-4 h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-300 glow-bar transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#0A1226]/85 border border-sky-400/14 p-6">
          <p className="text-xs text-slate-400 mb-2">Hours Completed</p>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-semibold text-white">
              {Number.isInteger(completedHours) ? completedHours : completedHours.toFixed(1)}
            </span>
            <span className="text-sm text-slate-400">/ {TOTAL_HOURS} hrs</span>
          </div>
          <p className="mt-4 text-xs text-slate-400 tabular-nums">
            {focusMinutesToday} min focused today
          </p>
        </div>

        <div className="rounded-2xl bg-[#0A1226]/85 border border-sky-400/14 p-6">
          <p className="text-xs text-slate-400 mb-2">Flashcards Mastered</p>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-semibold text-white">{masteredCards}</span>
            <span className="text-sm text-slate-400">/ {flashcards.length} cards</span>
          </div>
          <button
            onClick={() => onNavigate('flashcards')}
            className="mt-4 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors cursor-pointer"
          >
            Review deck →
          </button>
        </div>

        <div className="rounded-2xl bg-[#0A1226]/85 border border-sky-400/14 p-6">
          <p className="text-xs text-slate-400 mb-2">Notes & Quizzes</p>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-semibold text-white">{notes.length}</span>
            <span className="text-sm text-slate-400">
              {notes.length === 1 ? 'note saved' : 'notes saved'}
            </span>
          </div>
          <p className="mt-4 text-xs text-slate-400 tabular-nums">
            {quizResults.length > 0
              ? `Last quiz: ${quizResults[0].score}/${quizResults[0].total}`
              : 'No quizzes taken yet'}
          </p>
        </div>
      </section>

      {/* Course Units 2x2 Spacious Grid */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Course Units
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Select a unit to check off completed topics, add personal notes, or ask AI for explanations.
            </p>
          </div>
          <button
            onClick={() => onNavigate('syllabus', 'all')}
            className="text-sm font-medium text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open full checklist →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {COURSE_UNITS.map((unit) => {
            const unitDone = unit.topics.filter((t) => completedTopics.includes(t.id)).length;
            const unitPct = Math.round((unitDone / unit.topics.length) * 100);
            const cropClass =
              unit.id === 'unit-3'
                ? 'object-[68%_32%] scale-[1.08]'
                : unit.id === 'unit-2'
                ? 'object-[38%_28%]'
                : 'object-[50%_22%]';

            return (
              <article
                key={unit.id}
                onClick={() => onNavigate('syllabus', unit.id)}
                className="group rounded-2xl overflow-hidden bg-[#0A1226] border border-sky-400/15 glow-frame-hover cursor-pointer flex flex-col"
              >
                <div className="relative h-52 overflow-hidden bg-[#050A18]">
                  <GojoImage
                    src={unit.image}
                    alt={`Unit ${unit.number} artwork`}
                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${cropClass}`}
                    fallbackLabel={`Unit ${unit.number}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A1226] via-[#0A1226]/35 to-transparent" />
                  <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-4">
                    <span className="text-xs font-medium text-sky-300 tabular-nums">
                      Unit {unit.number} · {unit.hours} hrs · {unit.outcomes.join(', ')}
                    </span>
                    <span className="text-xs font-semibold text-white tabular-nums">
                      {unitPct}%
                    </span>
                  </div>
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <h3 className="text-xl font-semibold text-white group-hover:text-sky-200 transition-colors leading-snug">
                    {unit.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-300/85 leading-relaxed flex-1">
                    {unit.description}
                  </p>

                  <div className="mt-6">
                    <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-300 glow-bar transition-all duration-300"
                        style={{ width: `${unitPct}%` }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                      <span className="tabular-nums">
                        {unitDone} of {unit.topics.length} topics checked off
                      </span>
                      <span className="text-sky-300/90 group-hover:translate-x-0.5 transition-transform">
                        Open unit →
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Course Outcomes & Quick Study Links */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-2xl bg-[#0A1226]/90 border border-sky-400/15 p-7 sm:p-8">
          <h2 className="text-2xl font-semibold text-white mb-2">Course Outcomes</h2>
          <p className="text-sm text-slate-400 mb-6">
            Progress updates automatically as you complete related syllabus topics.
          </p>

          <div className="divide-y divide-sky-400/10">
            {COURSE_OUTCOMES.map((co) => {
              const linkedTopics = ALL_TOPICS.filter((t) => t.outcomes.includes(co.id));
              const doneLinked = linkedTopics.filter((t) => completedTopics.includes(t.id)).length;
              const complete = linkedTopics.length > 0 && doneLinked === linkedTopics.length;
              return (
                <div key={co.id} className="py-4 flex items-start gap-4">
                  <div
                    className={`w-12 shrink-0 text-sm font-mono font-semibold pt-0.5 tabular-nums ${
                      complete ? 'text-sky-300 glow-text' : 'text-sky-400/80'
                    }`}
                  >
                    {co.id}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-200 leading-relaxed">{co.description}</p>
                  </div>
                  <div className="shrink-0 flex items-center gap-1.5 text-xs text-slate-400 tabular-nums pt-0.5">
                    {complete && <Check className="w-3.5 h-3.5 text-sky-300" />}
                    <span>
                      {doneLinked}/{linkedTopics.length}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Quick Study Workspace */}
        <div className="lg:col-span-5 rounded-2xl overflow-hidden bg-[#0A1226]/90 border border-sky-400/15 flex flex-col">
          <div className="relative h-40 overflow-hidden">
            <GojoImage
              src={GOJO_ASSETS.flashcardsBanner}
              alt="Gojo Satoru quiet late-night study scene"
              className="w-full h-full object-cover object-[28%_35%]"
              fallbackLabel="Study Workspace"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A1226] via-[#0A1226]/40 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6">
              <h2 className="text-xl font-semibold text-white">Study Workspace</h2>
            </div>
          </div>

          <div className="p-6 divide-y divide-sky-400/10">
            <button
              onClick={() => onNavigate('notes')}
              className="w-full py-4 flex items-center gap-4 text-left group cursor-pointer"
            >
              <Brain className="w-5 h-5 text-sky-300 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                  Upload Notes & AI Answers
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Upload PDFs, photos, Markdown, or Jack/VM code for grounded Q&A.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-300 transition-colors shrink-0" />
            </button>

            <button
              onClick={() => onNavigate('flashcards')}
              className="w-full py-4 flex items-center gap-4 text-left group cursor-pointer"
            >
              <Layers className="w-5 h-5 text-sky-300 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                  Spaced-Repetition Flashcards
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Review 20 core Hack stack cards or generate new ones from your notes.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-300 transition-colors shrink-0" />
            </button>

            <button
              onClick={() => onNavigate('lab')}
              className="w-full py-4 flex items-center gap-4 text-left group cursor-pointer"
            >
              <Timer className="w-5 h-5 text-sky-300 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                  Study Lab & VM Sandbox
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pomodoro focus timer, AI quizzes, VM → ASM translator, and RAM map.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-300 transition-colors shrink-0" />
            </button>

            <button
              onClick={() => onNavigate('syllabus', 'all')}
              className="w-full py-4 flex items-center gap-4 text-left group cursor-pointer"
            >
              <BookOpen className="w-5 h-5 text-sky-300 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white group-hover:text-sky-200 transition-colors">
                  Syllabus Checklist & Milestones
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Track every unit topic and custom assignment or PR deadline.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-300 transition-colors shrink-0" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
