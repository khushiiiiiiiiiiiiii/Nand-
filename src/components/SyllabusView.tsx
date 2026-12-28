import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ALL_TOPICS, COURSE_UNITS } from '../data/courseData';
import { useStudy } from '../context/StudyContext';
import type { UnitId } from '../types/study';
import { GojoImage } from './GojoImage';

interface SyllabusViewProps {
  initialFilter?: UnitId | 'all';
  onOpenLesson?: (topicId: string) => void;
}

export function SyllabusView({ initialFilter = 'all', onOpenLesson }: SyllabusViewProps) {
  const {
    completedTopics,
    toggleTopic,
    resetProgress,
    topicNotes,
    saveTopicNote,
    tasks,
    addTask,
    toggleTask,
    deleteTask,
  } = useStudy();

  const [filter, setFilter] = useState<string>(initialFilter);
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [loadingExplainId, setLoadingExplainId] = useState<string | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);

  // Task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskUnit, setTaskUnit] = useState<UnitId>('unit-1');
  const [taskDue, setTaskDue] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [confirmReset, setConfirmReset] = useState(false);

  const visibleUnits =
    filter === 'all' || filter === 'incomplete'
      ? COURSE_UNITS
      : COURSE_UNITS.filter((u) => u.id === filter);

  const doneCount = ALL_TOPICS.filter((t) => completedTopics.includes(t.id)).length;
  const pct = Math.round((doneCount / ALL_TOPICS.length) * 100);

  const openTopic = (topicId: string) => {
    if (expandedTopicId === topicId) {
      setExpandedTopicId(null);
      return;
    }
    setExpandedTopicId(topicId);
    setDraftNote(topicNotes[topicId] || '');
    setExplainError(null);
    setSavedNotice(null);
  };

  const handleSaveNote = async (topicId: string) => {
    await saveTopicNote(topicId, draftNote);
    setSavedNotice(topicId);
    setTimeout(() => setSavedNotice(null), 1800);
  };

  const handleExplainTopic = async (topicId: string, unitTitle: string, topicTitle: string) => {
    setLoadingExplainId(topicId);
    setExplainError(null);
    try {
      const res = await fetch('/api/ai/explain-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unitTitle, topicTitle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load explanation.');
      setAiExplanations((prev) => ({ ...prev, [topicId]: data.explanation }));
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : 'Unable to reach AI tutor.');
    } finally {
      setLoadingExplainId(null);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await addTask({
      title: taskTitle,
      unitId: taskUnit,
      dueDate: taskDue,
      priority: taskPriority,
    });
    setTaskTitle('');
    setTaskDue('');
  };

  return (
    <div className="space-y-12 pb-20">
      {/* Header & Progress Bar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-sky-300/90 mb-2">
            Interactive syllabus · Click any topic to check it off
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight">
            Course Progress & Milestones
          </h1>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right tabular-nums">
            <p className="text-2xl font-semibold text-white">{pct}%</p>
            <p className="text-xs text-slate-400">
              {doneCount} / {ALL_TOPICS.length} topics complete
            </p>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  await resetProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-2 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-medium hover:bg-rose-500/30 cursor-pointer whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-lg bg-white/5 text-slate-300 text-xs font-medium hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A1226] border border-sky-400/20 text-slate-300 hover:text-white hover:border-sky-300/40 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Progress
            </button>
          )}
        </div>
      </section>

      {/* Segmented Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#070E20] border border-sky-400/14 w-fit max-w-full">
        {[
          { id: 'all', label: 'All Units' },
          { id: 'unit-1', label: 'Unit 1' },
          { id: 'unit-2', label: 'Unit 2' },
          { id: 'unit-3', label: 'Unit 3' },
          { id: 'unit-4', label: 'Unit 4' },
          { id: 'incomplete', label: 'Remaining' },
        ].map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-sky-400 text-[#03060E] font-semibold shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Units List */}
      <div className="space-y-10">
        {visibleUnits.map((unit) => {
          const topics =
            filter === 'incomplete'
              ? unit.topics.filter((t) => !completedTopics.includes(t.id))
              : unit.topics;
          if (filter === 'incomplete' && topics.length === 0) return null;

          const unitDone = unit.topics.filter((t) => completedTopics.includes(t.id)).length;
          const unitPct = Math.round((unitDone / unit.topics.length) * 100);

          return (
            <section
              key={unit.id}
              className="rounded-2xl overflow-hidden bg-[#0A1226]/90 border border-sky-400/15"
            >
              {/* Unit Header Banner */}
              <div className="relative h-36 sm:h-40 overflow-hidden bg-[#050A18]">
                <GojoImage
                  src={unit.image}
                  alt={unit.title}
                  className={`w-full h-full object-cover ${
                    unit.id === 'unit-3' ? 'object-[70%_35%]' : 'object-[50%_26%]'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#060C1D]/95 via-[#060C1D]/82 to-[#060C1D]/30" />
                <div className="absolute inset-0 px-6 sm:px-8 flex flex-col justify-center">
                  <p className="text-xs font-medium text-sky-300 tabular-nums mb-1.5">
                    Unit {unit.number} · {unit.hours} hrs · {unit.outcomes.join(', ')}
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <h2 className="text-xl sm:text-2xl font-semibold text-white max-w-2xl">
                      {unit.title}
                    </h2>
                    <span className="text-sm font-semibold text-sky-200 tabular-nums shrink-0">
                      {unitDone}/{unit.topics.length} done ({unitPct}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Topics Checklist */}
              <div className="divide-y divide-sky-400/10">
                {topics.map((topic) => {
                  const checked = completedTopics.includes(topic.id);
                  const expanded = expandedTopicId === topic.id;
                  const hasNote = Boolean(topicNotes[topic.id]?.trim());
                  const explanation = aiExplanations[topic.id];

                  return (
                    <div key={topic.id} className="transition-colors hover:bg-sky-500/[0.03]">
                      <div className="px-6 sm:px-8 py-5 flex items-start gap-4">
                        <button
                          onClick={() => toggleTopic(topic.id)}
                          aria-label={checked ? `Mark "${topic.title}" incomplete` : `Mark "${topic.title}" complete`}
                          className={`mt-0.5 w-6 h-6 rounded-md shrink-0 flex items-center justify-center border transition-all cursor-pointer ${
                            checked
                              ? 'bg-sky-400 border-sky-300 text-[#03060E] glow-bar'
                              : 'border-sky-400/35 bg-[#050A18] hover:border-sky-300'
                          }`}
                        >
                          {checked && <Check className="w-4 h-4 stroke-[2.75]" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <button
                            onClick={() => toggleTopic(topic.id)}
                            className={`text-left text-[15px] sm:text-base font-medium leading-snug transition-colors cursor-pointer ${
                              checked ? 'text-slate-400 line-through decoration-sky-400/50' : 'text-white'
                            }`}
                          >
                            {topic.title}
                          </button>
                          <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                            {topic.hours} hrs · {topic.outcomes.join(', ')}
                            {hasNote ? ' · Personal note saved' : ''}
                          </p>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5">
                          {onOpenLesson && (
                            <button
                              onClick={() => onOpenLesson(topic.id)}
                              className="px-3 py-1.5 rounded-lg bg-sky-400/15 border border-sky-400/30 hover:bg-sky-400/25 text-xs font-medium text-sky-200 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Study Lesson
                            </button>
                          )}
                          <button
                            onClick={() => openTopic(topic.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-sky-200 hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {expanded ? 'Hide' : 'Notes & AI'}
                            {expanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="px-6 sm:px-8 pb-6 pt-1 pl-16 sm:pl-18 space-y-5 bg-[#060C1D]/65">
                          <p className="text-sm text-slate-300 leading-relaxed">{topic.summary}</p>
                          <p className="text-xs text-slate-400">
                            Key concepts: {topic.keyTerms.join(' · ')}
                          </p>

                          {/* AI Explanation Block */}
                          <div className="space-y-3">
                            <button
                              onClick={() => handleExplainTopic(topic.id, unit.title, topic.title)}
                              disabled={loadingExplainId === topic.id}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500/15 border border-sky-400/35 hover:bg-sky-500/25 text-sky-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              {loadingExplainId === topic.id
                                ? 'Generating explanation…'
                                : explanation
                                ? 'Refresh AI Explanation'
                                : 'Explain Topic with AI'}
                            </button>

                            {explainError && (
                              <p className="text-xs text-rose-300">{explainError}</p>
                            )}

                            {explanation && (
                              <div className="rounded-xl bg-[#040814] border border-sky-400/20 p-5 ai-markdown">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {explanation}
                                </ReactMarkdown>
                              </div>
                            )}
                          </div>

                          {/* Personal Takeaway Note */}
                          <div className="space-y-2.5 pt-2">
                            <label className="block text-xs font-medium text-slate-300">
                              Personal takeaway note
                            </label>
                            <textarea
                              value={draftNote}
                              onChange={(e) => setDraftNote(e.target.value)}
                              rows={3}
                              placeholder="Write a summary, bug you solved, or question to review later…"
                              className="w-full rounded-xl bg-[#040814] border border-sky-400/20 focus:border-sky-400 focus:outline-none px-4 py-3 text-sm text-white placeholder:text-slate-500 resize-y"
                            />
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => handleSaveNote(topic.id)}
                                className="px-4 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#03060E] text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Save Note
                              </button>
                              {savedNotice === topic.id && (
                                <span className="text-xs text-sky-300">Saved</span>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Custom Tasks & Collaborative Engineering Milestones (CO5) */}
      <section className="rounded-2xl bg-[#0A1226]/90 border border-sky-400/15 p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-white">Assignments & Milestones</h2>
          <p className="mt-1 text-sm text-slate-400">
            Track project builds, Git pull requests, code reviews (CO5), and upcoming exam prep tasks.
          </p>
        </div>

        <form onSubmit={handleAddTask} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="e.g., Open PR for Jack symbol table tests"
            className="md:col-span-5 rounded-xl bg-[#040814] border border-sky-400/20 focus:border-sky-400 focus:outline-none px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
          />
          <select
            value={taskUnit}
            onChange={(e) => setTaskUnit(e.target.value as UnitId)}
            className="md:col-span-2 rounded-xl bg-[#040814] border border-sky-400/20 focus:border-sky-400 focus:outline-none px-3 py-2.5 text-sm text-white"
          >
            <option value="unit-1">Unit 1</option>
            <option value="unit-2">Unit 2</option>
            <option value="unit-3">Unit 3</option>
            <option value="unit-4">Unit 4</option>
            <option value="general">General</option>
          </select>
          <select
            value={taskPriority}
            onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high')}
            className="md:col-span-2 rounded-xl bg-[#040814] border border-sky-400/20 focus:border-sky-400 focus:outline-none px-3 py-2.5 text-sm text-white"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <input
            type="date"
            value={taskDue}
            onChange={(e) => setTaskDue(e.target.value)}
            className="md:col-span-2 rounded-xl bg-[#040814] border border-sky-400/20 focus:border-sky-400 focus:outline-none px-3 py-2.5 text-sm text-slate-200"
          />
          <button
            type="submit"
            className="md:col-span-1 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] font-semibold text-sm flex items-center justify-center gap-1 py-2.5 px-3 cursor-pointer glow-btn"
            aria-label="Add task"
          >
            <Plus className="w-4 h-4" />
            <span className="md:hidden">Add Task</span>
          </button>
        </form>

        {tasks.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center border-t border-sky-400/10">
            No custom tasks yet. Add your next VM translator milestone, OS class, or PR review above.
          </p>
        ) : (
          <div className="divide-y divide-sky-400/10 border-t border-sky-400/10">
            {tasks.map((task) => (
              <div key={task.id} className="py-4 flex items-center gap-4">
                <button
                  onClick={() => toggleTask(task.id)}
                  className={`w-5 h-5 rounded shrink-0 flex items-center justify-center border transition-all cursor-pointer ${
                    task.completed
                      ? 'bg-sky-400 border-sky-300 text-[#03060E]'
                      : 'border-sky-400/35 bg-[#040814] hover:border-sky-300'
                  }`}
                  aria-label="Toggle task"
                >
                  {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      task.completed ? 'text-slate-500 line-through' : 'text-white'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                    {task.unitId.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())} ·{' '}
                    {task.priority} priority
                    {task.dueDate ? ` · Due ${task.dueDate}` : ''}
                  </p>
                </div>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  aria-label="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
