import { useState } from 'react';
import { BookOpen, ListChecks, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/TopNav';
import { OverviewView } from './components/OverviewView';
import { SyllabusView } from './components/SyllabusView';
import { LessonsView } from './components/LessonsView';
import { FlashcardsView } from './components/FlashcardsView';
import { NotesAiView } from './components/NotesAiView';
import { StudyLabView } from './components/StudyLabView';
import { StudyProvider, useStudy } from './context/StudyContext';
import type { NavTab, UnitId } from './types/study';
import { LESSONS } from './data/lessonsData';

function AppShell() {
  const { user, authBusy, syncError, clearSyncError, signIn, signOut } = useStudy();
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [syllabusFilter, setSyllabusFilter] = useState<UnitId | 'all'>('all');
  const [learnMode, setLearnMode] = useState<'lessons' | 'checklist'>('lessons');
  const [activeLessonId, setActiveLessonId] = useState<string>(LESSONS[0].topicId);

  const handleNavigate = (tab: NavTab, unitFilter?: UnitId | 'all') => {
    if (unitFilter) {
      setSyllabusFilter(unitFilter);
      if (unitFilter !== 'all') {
        const firstLesson = LESSONS.find((l) => l.unitId === unitFilter);
        if (firstLesson) setActiveLessonId(firstLesson.topicId);
      }
      setLearnMode('lessons');
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenLesson = (topicId: string) => {
    setActiveLessonId(topicId);
    setLearnMode('lessons');
    setActiveTab('syllabus');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen limitless-canvas flex flex-col">
      <TopNav
        activeTab={activeTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        user={user}
        onSignIn={() => void signIn()}
        onSignOut={() => void signOut()}
        authBusy={authBusy}
      />

      {syncError && (
        <div className="max-w-[1280px] w-full mx-auto px-5 sm:px-8 pt-5">
          <div className="rounded-xl bg-rose-500/12 border border-rose-400/30 px-4 py-3 flex items-center justify-between gap-4 text-xs text-rose-200">
            <span>{syncError}</span>
            <button onClick={clearSyncError} className="cursor-pointer hover:text-white" aria-label="Dismiss alert">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-5 sm:px-8 pt-9 sm:pt-11">
        {activeTab === 'overview' && <OverviewView onNavigate={handleNavigate} />}
        {activeTab === 'syllabus' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#070E20] border border-sky-400/16 w-fit">
                <button
                  onClick={() => setLearnMode('lessons')}
                  className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    learnMode === 'lessons'
                      ? 'bg-sky-400 text-[#03060E] font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Visual Lessons (16)
                </button>
                <button
                  onClick={() => setLearnMode('checklist')}
                  className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    learnMode === 'checklist'
                      ? 'bg-sky-400 text-[#03060E] font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  Syllabus Checklist
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Complete lessons with diagrams, code, pitfalls & checks—synced with your checklist.
              </p>
            </div>

            {learnMode === 'lessons' ? (
              <LessonsView initialTopicId={activeLessonId} />
            ) : (
              <SyllabusView
                key={syllabusFilter}
                initialFilter={syllabusFilter}
                onOpenLesson={handleOpenLesson}
              />
            )}
          </div>
        )}
        {activeTab === 'flashcards' && <FlashcardsView />}
        {activeTab === 'notes' && <NotesAiView />}
        {activeTab === 'lab' && <StudyLabView />}
      </main>

      <footer className="border-t border-sky-400/10 mt-auto">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>Limitless Stack · Hack Computer Software Stack Course Companion</span>
          <div className="flex items-center gap-5">
            <button onClick={() => handleNavigate('syllabus', 'all')} className="hover:text-sky-300 cursor-pointer">
              Learn
            </button>
            <button onClick={() => handleNavigate('flashcards')} className="hover:text-sky-300 cursor-pointer">
              Flashcards
            </button>
            <button onClick={() => handleNavigate('notes')} className="hover:text-sky-300 cursor-pointer">
              Notes & AI
            </button>
            <button onClick={() => handleNavigate('lab')} className="hover:text-sky-300 cursor-pointer">
              Study Lab
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudyProvider>
        <AppShell />
      </StudyProvider>
    </ErrorBoundary>
  );
}
