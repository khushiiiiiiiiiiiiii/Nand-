import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { GOJO_ASSETS } from '../data/courseData';
import { useStudy } from '../context/StudyContext';
import type { CardStatus, FlashcardItem, UnitId } from '../types/study';
import { GojoImage } from './GojoImage';

export function FlashcardsView() {
  const { flashcards, notes, rateFlashcard, addFlashcard, deleteFlashcard } = useStudy();

  const [deckFilter, setDeckFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Create card modal
  const [showCreate, setShowCreate] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newUnit, setNewUnit] = useState<UnitId>('unit-1');

  // AI generation panel
  const [showAiGen, setShowAiGen] = useState(false);
  const [aiUnit, setAiUnit] = useState<string>('unit-1');
  const [aiCount, setAiCount] = useState<number>(5);
  const [aiFocus, setAiFocus] = useState('');
  const [aiUseNotes, setAiUseNotes] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const deck = useMemo(() => {
    return flashcards.filter((card) => {
      if (deckFilter === 'due' && card.status === 'mastered') return false;
      if (deckFilter === 'custom' && card.isBuiltIn) return false;
      if (deckFilter.startsWith('unit-') && card.unitId !== deckFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return card.front.toLowerCase().includes(q) || card.back.toLowerCase().includes(q);
      }
      return true;
    });
  }, [flashcards, deckFilter, searchQuery]);

  const safeIndex = deck.length > 0 ? Math.min(index, deck.length - 1) : 0;
  const activeCard: FlashcardItem | undefined = deck[safeIndex];

  useEffect(() => {
    setFlipped(false);
  }, [safeIndex, deckFilter]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (!activeCard) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === 'ArrowRight') {
        setIndex((i) => (deck.length ? (i + 1) % deck.length : 0));
      } else if (e.code === 'ArrowLeft') {
        setIndex((i) => (deck.length ? (i - 1 + deck.length) % deck.length : 0));
      } else if (flipped && e.key === '1') {
        void handleRate('learning');
      } else if (flipped && e.key === '2') {
        void handleRate('review');
      } else if (flipped && e.key === '3') {
        void handleRate('mastered');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleRate = async (status: CardStatus) => {
    if (!activeCard) return;
    await rateFlashcard(activeCard, status);
    setFlipped(false);
    if (deck.length > 1) {
      setIndex((i) => (i + 1) % deck.length);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    await addFlashcard({
      front: newFront,
      back: newBack,
      unitId: newUnit,
      sourceNoteTitle: 'Custom Card',
    });
    setNewFront('');
    setNewBack('');
    setShowCreate(false);
  };

  const handleGenerateAiCards = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiBusy(true);
    setAiMessage(null);
    try {
      const selectedNotes = aiUseNotes ? notes.slice(0, 6) : [];
      const res = await fetch('/api/ai/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitId: aiUnit,
          count: aiCount,
          focusPrompt: aiFocus,
          notes: selectedNotes.map((n) => ({
            title: n.title,
            unitId: n.unitId,
            content: n.content,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate flashcards.');
      const generated: Array<{ front: string; back: string; unitId: UnitId }> = data.cards || [];
      for (const c of generated) {
        if (c.front && c.back) {
          await addFlashcard({
            front: c.front,
            back: c.back,
            unitId: c.unitId || 'general',
            sourceNoteTitle: aiUseNotes && notes.length > 0 ? 'AI · From Notes' : `AI · ${aiUnit}`,
          });
        }
      }
      setAiMessage(`Added ${generated.length} new flashcards to your deck.`);
      setAiFocus('');
      setDeckFilter('custom');
      setIndex(0);
    } catch (err) {
      setAiMessage(err instanceof Error ? err.message : 'Failed to generate flashcards.');
    } finally {
      setAiBusy(false);
    }
  };

  const masteredCount = flashcards.filter((c) => c.status === 'mastered').length;
  const learningCount = flashcards.filter((c) => c.status === 'learning').length;

  return (
    <div className="space-y-10 pb-20">
      {/* Gojo Banner Header */}
      <section className="relative rounded-3xl overflow-hidden border border-sky-400/20 bg-[#050A18] min-h-[190px] flex items-center">
        <GojoImage
          src={GOJO_ASSETS.flashcardsBanner}
          alt="Gojo Satoru studying under infinity skies"
          className="absolute inset-0 w-full h-full object-cover object-[24%_36%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#03060E]/92 via-[#050B1C]/82 to-[#050B1C]/45" />
        <div className="relative z-10 w-full px-7 sm:px-10 py-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-sky-300 mb-2 tabular-nums">
              {flashcards.length} total cards · {masteredCount} mastered · {learningCount} learning
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight">
              Flashcards Studio
            </h1>
            <p className="mt-2 text-sm text-slate-300 max-w-xl">
              Press Space to flip, arrows to move, and 1 / 2 / 3 to rate recall confidence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => {
                setShowAiGen((s) => !s);
                setShowCreate(false);
              }}
              className="px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-xs font-semibold inline-flex items-center gap-2 glow-btn cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate with AI
            </button>
            <button
              onClick={() => {
                setShowCreate((s) => !s);
                setShowAiGen(false);
              }}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-sky-400/25 text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-sky-300" />
              New Card
            </button>
          </div>
        </div>
      </section>

      {/* AI Generator Panel */}
      {showAiGen && (
        <form
          onSubmit={handleGenerateAiCards}
          className="rounded-2xl bg-[#0A1226] border border-sky-400/30 p-6 sm:p-7 space-y-5 glow-frame"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">Generate Flashcards with AI</h2>
            <button
              type="button"
              onClick={() => setShowAiGen(false)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Course Unit</label>
              <select
                value={aiUnit}
                onChange={(e) => setAiUnit(e.target.value)}
                className="w-full rounded-xl bg-[#040814] border border-sky-400/20 px-3.5 py-2.5 text-sm text-white"
              >
                <option value="all">All Units</option>
                <option value="unit-1">Unit 1: VM & Translator</option>
                <option value="unit-2">Unit 2: Compiler Front-End</option>
                <option value="unit-3">Unit 3: Compiler Back-End</option>
                <option value="unit-4">Unit 4: OS & Applications</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Card Count</label>
              <select
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                className="w-full rounded-xl bg-[#040814] border border-sky-400/20 px-3.5 py-2.5 text-sm text-white"
              >
                <option value={3}>3 cards</option>
                <option value={5}>5 cards</option>
                <option value={8}>8 cards</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer pb-2.5">
                <input
                  type="checkbox"
                  checked={aiUseNotes}
                  onChange={(e) => setAiUseNotes(e.target.checked)}
                  disabled={notes.length === 0}
                  className="accent-sky-400 w-4 h-4"
                />
                <span>Use my uploaded notes ({notes.length})</span>
              </label>
            </div>
          </div>

          <input
            type="text"
            value={aiFocus}
            onChange={(e) => setAiFocus(e.target.value)}
            placeholder="Optional focus (e.g., recursive call frames, symbol table scopes, Bresenham lines)"
            className="w-full rounded-xl bg-[#040814] border border-sky-400/20 px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
          />

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={aiBusy}
              className="px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-sm font-semibold cursor-pointer glow-btn disabled:opacity-60"
            >
              {aiBusy ? 'Generating Cards…' : 'Create Cards'}
            </button>
            {aiMessage && <span className="text-xs text-sky-300">{aiMessage}</span>}
          </div>
        </form>
      )}

      {/* Manual Create Card Panel */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#0A1226] border border-sky-400/25 p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Create New Flashcard</h2>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Front (Question)</label>
              <textarea
                required
                rows={3}
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                placeholder="Ask a focused recall question…"
                className="w-full rounded-xl bg-[#040814] border border-sky-400/20 px-4 py-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Back (Answer)</label>
              <textarea
                required
                rows={3}
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                placeholder="Write a crisp, accurate answer…"
                className="w-full rounded-xl bg-[#040814] border border-sky-400/20 px-4 py-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <select
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value as UnitId)}
              className="rounded-xl bg-[#040814] border border-sky-400/20 px-3.5 py-2 text-sm text-white"
            >
              <option value="unit-1">Unit 1: VM & Translator</option>
              <option value="unit-2">Unit 2: Compiler Front-End</option>
              <option value="unit-3">Unit 3: Compiler Back-End</option>
              <option value="unit-4">Unit 4: OS & Applications</option>
              <option value="general">General</option>
            </select>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-sm font-semibold cursor-pointer glow-btn"
            >
              Save Flashcard
            </button>
          </div>
        </form>
      )}

      {/* Deck Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#070E20] border border-sky-400/14">
          {[
            { id: 'all', label: 'All Cards' },
            { id: 'due', label: 'Due for Review' },
            { id: 'unit-1', label: 'Unit 1' },
            { id: 'unit-2', label: 'Unit 2' },
            { id: 'unit-3', label: 'Unit 3' },
            { id: 'unit-4', label: 'Unit 4' },
            { id: 'custom', label: 'Custom / AI' },
          ].map((tab) => {
            const active = deckFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setDeckFilter(tab.id);
                  setIndex(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-400 text-[#03060E] font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIndex(0);
            }}
            placeholder="Search cards…"
            className="w-full rounded-xl bg-[#070E20] border border-sky-400/18 pl-10 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
      </div>

      {/* 3D Flip Card Stage */}
      <section className="flex flex-col items-center">
        {activeCard ? (
          <>
            <div className="w-full max-w-2xl perspective-1200">
              <div
                onClick={() => setFlipped((f) => !f)}
                className={`relative w-full min-h-[300px] sm:min-h-[330px] cursor-pointer transition-transform duration-500 transform-style-3d ${
                  flipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face */}
                <div className="absolute inset-0 backface-hidden rounded-3xl bg-gradient-to-br from-[#0D1A38] via-[#091228] to-[#050A18] border border-sky-400/25 p-8 sm:p-10 flex flex-col justify-between glow-frame">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      {activeCard.unitId.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())} ·{' '}
                      {activeCard.sourceNoteTitle}
                    </span>
                    <span className="capitalize text-sky-300">{activeCard.status}</span>
                  </div>

                  <p className="text-xl sm:text-2xl font-medium text-white text-center leading-snug my-6 [text-wrap:balance]">
                    {activeCard.front}
                  </p>

                  <div className="flex items-center justify-center gap-2 text-xs text-sky-300/80">
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Click card or press Space to reveal answer</span>
                  </div>
                </div>

                {/* Back Face */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-[#0E2048] via-[#0A1530] to-[#060C1D] border border-sky-300/45 p-8 sm:p-10 flex flex-col justify-between shadow-[0_0_50px_-14px_rgba(56,189,248,0.4)]">
                  <div className="flex items-center justify-between text-xs text-sky-300/90">
                    <span>Answer</span>
                    <span className="tabular-nums">Reviewed {activeCard.reviews}×</span>
                  </div>

                  <p className="text-base sm:text-lg text-sky-50 leading-relaxed text-center my-6 whitespace-pre-wrap">
                    {activeCard.back}
                  </p>

                  <div className="text-center text-xs text-slate-400">
                    Rate your recall below to advance
                  </div>
                </div>
              </div>
            </div>

            {/* Recall Controls */}
            <div className="mt-7 w-full max-w-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIndex((i) => (i - 1 + deck.length) % deck.length)}
                  className="p-2.5 rounded-xl bg-[#0A1226] border border-sky-400/20 text-slate-200 hover:border-sky-300/50 cursor-pointer"
                  aria-label="Previous card"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3 text-sm text-slate-300 tabular-nums">
                  {safeIndex + 1} / {deck.length}
                </span>
                <button
                  onClick={() => setIndex((i) => (i + 1) % deck.length)}
                  className="p-2.5 rounded-xl bg-[#0A1226] border border-sky-400/20 text-slate-200 hover:border-sky-300/50 cursor-pointer"
                  aria-label="Next card"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => handleRate('learning')}
                  className="px-4 py-2 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 hover:bg-rose-500/25 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  Again (1)
                </button>
                <button
                  onClick={() => handleRate('review')}
                  className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  Good (2)
                </button>
                <button
                  onClick={() => handleRate('mastered')}
                  className="px-4 py-2 rounded-xl bg-sky-400/20 border border-sky-300/45 text-sky-200 hover:bg-sky-400/30 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Mastered (3)
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="w-full max-w-2xl rounded-3xl bg-[#0A1226] border border-sky-400/15 p-12 text-center">
            <p className="text-lg font-medium text-white mb-2">No flashcards in this view</p>
            <p className="text-sm text-slate-400 mb-6">
              Switch filters, create a custom card, or generate cards with AI from your notes.
            </p>
            <button
              onClick={() => {
                setDeckFilter('all');
                setSearchQuery('');
              }}
              className="px-5 py-2.5 rounded-xl bg-sky-400 text-[#03060E] text-sm font-semibold cursor-pointer"
            >
              Show All Cards
            </button>
          </div>
        )}
      </section>

      {/* Deck List Browser */}
      {deck.length > 0 && (
        <section className="rounded-2xl bg-[#0A1226]/90 border border-sky-400/15 overflow-hidden">
          <div className="px-6 py-4 border-b border-sky-400/10 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Deck Browser</h2>
            <span className="text-xs text-slate-400 tabular-nums">{deck.length} cards shown</span>
          </div>
          <div className="divide-y divide-sky-400/10 max-h-[380px] overflow-y-auto">
            {deck.map((card, i) => (
              <div
                key={card.id}
                className={`px-6 py-4 flex items-center gap-4 hover:bg-sky-500/[0.04] transition-colors ${
                  i === safeIndex ? 'bg-sky-500/[0.06]' : ''
                }`}
              >
                <button
                  onClick={() => {
                    setIndex(i);
                    setFlipped(false);
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                  className="flex-1 text-left min-w-0 cursor-pointer"
                >
                  <p className="text-sm font-medium text-white truncate">{card.front}</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    {card.unitId.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())} ·{' '}
                    {card.status} · {card.reviews} reviews
                  </p>
                </button>
                {!card.isBuiltIn && (
                  <button
                    onClick={() => deleteFlashcard(card.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                    aria-label="Delete flashcard"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
