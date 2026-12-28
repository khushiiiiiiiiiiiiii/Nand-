import { useRef, useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Check,
  Eye,
  FileCode,
  FileImage,
  FileText,
  Plus,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { GOJO_ASSETS } from '../data/courseData';
import { useStudy } from '../context/StudyContext';
import type { NoteFileType, StudyNote, UnitId } from '../types/study';
import { GojoImage } from './GojoImage';

function fileTypeIcon(ft: NoteFileType) {
  if (ft === 'image') return <FileImage className="w-4 h-4 text-sky-300 shrink-0" />;
  if (ft === 'code') return <FileCode className="w-4 h-4 text-indigo-300 shrink-0" />;
  return <FileText className="w-4 h-4 text-sky-300 shrink-0" />;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

const STARTER_PROMPTS = [
  'Summarize my selected notes into bullet points',
  'Walk me through a recursive VM call and return frame',
  'Compare static, field, arg, and var symbol tables',
  'Quiz me with 3 tricky questions on these notes',
];

export function NotesAiView() {
  const { notes, chats, addNote, deleteNote, addChatMessage, clearChat } = useStudy();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [uploadUnit, setUploadUnit] = useState<UnitId>('unit-1');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Manual note creator
  const [showWriteModal, setShowWriteModal] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftUnit, setDraftUnit] = useState<UnitId>('unit-1');
  const [draftContent, setDraftContent] = useState('');

  // Note preview modal
  const [previewNote, setPreviewNote] = useState<StudyNote | null>(null);

  // AI chat
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    // Clean up deleted IDs from selection
    setSelectedNoteIds((prev) => prev.filter((id) => notes.some((n) => n.id === id)));
  }, [notes]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats.length, asking]);

  const toggleNoteSelection = (id: string) => {
    setSelectedNoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setUploadStatus(null);
    setUploading(true);

    try {
      for (const file of Array.from(fileList)) {
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`"${file.name}" exceeds the 10 MB limit.`);
        }
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        const isImage = ['png', 'jpg', 'jpeg', 'webp'].includes(ext) || file.type.startsWith('image/');
        const isPdf = ext === 'pdf' || file.type === 'application/pdf';
        const isCode = ['jack', 'vm', 'asm', 'hdl', 'c', 'py', 'ts', 'js'].includes(ext);

        if (isImage || isPdf) {
          setUploadStatus(`Reading "${file.name}" with AI…`);
          const base64Data = await readFileAsBase64(file);
          const mimeType = isPdf ? 'application/pdf' : file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`;
          const res = await fetch('/api/ai/extract-note', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mimeType,
              base64Data,
              fileName: file.name,
              unitId: uploadUnit,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || `Could not read "${file.name}".`);
          const saved = await addNote({
            title: file.name.replace(/\.[^.]+$/, ''),
            unitId: uploadUnit,
            fileType: isPdf ? 'pdf' : 'image',
            fileName: file.name,
            content: data.content,
            summary: data.summary || '',
          });
          setSelectedNoteIds((prev) => [...prev, saved.id]);
        } else {
          setUploadStatus(`Saving "${file.name}"…`);
          const text = await file.text();
          if (!text.trim()) {
            throw new Error(`"${file.name}" appears to be empty.`);
          }
          const clipped = text.slice(0, 115000);
          const fileType: NoteFileType = ext === 'md' ? 'markdown' : isCode ? 'code' : 'text';
          const saved = await addNote({
            title: file.name.replace(/\.[^.]+$/, ''),
            unitId: uploadUnit,
            fileType,
            fileName: file.name,
            content: clipped,
            summary: clipped.replace(/\s+/g, ' ').slice(0, 260),
          });
          setSelectedNoteIds((prev) => [...prev, saved.id]);
        }
      }
      setUploadStatus('Notes uploaded and selected for AI Q&A.');
      setTimeout(() => setUploadStatus(null), 3500);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveManualNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim() || !draftContent.trim()) return;
    const saved = await addNote({
      title: draftTitle,
      unitId: draftUnit,
      fileType: 'markdown',
      fileName: 'pasted-note.md',
      content: draftContent,
      summary: draftContent.replace(/\s+/g, ' ').slice(0, 260),
    });
    setSelectedNoteIds((prev) => [...prev, saved.id]);
    setDraftTitle('');
    setDraftContent('');
    setShowWriteModal(false);
  };

  const handleAsk = async (promptText?: string) => {
    const q = (promptText ?? question).trim();
    if (!q || asking) return;
    setChatError(null);
    setQuestion('');

    const activeNotes =
      selectedNoteIds.length > 0
        ? notes.filter((n) => selectedNoteIds.includes(n.id))
        : [];
    const contextTitles = activeNotes.map((n) => n.title);

    await addChatMessage({
      role: 'user',
      text: q,
      contextNoteTitles: contextTitles,
    });

    setAsking(true);
    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          notes: activeNotes.map((n) => ({
            title: n.title,
            unitId: n.unitId,
            content: n.content,
          })),
          history: chats.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI tutor could not respond.');
      await addChatMessage({
        role: 'assistant',
        text: data.answer,
        contextNoteTitles: contextTitles,
      });
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setAsking(false);
    }
  };

  const selectedCount = selectedNoteIds.length;

  return (
    <div className="space-y-8 pb-20">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-300/90 mb-2">
            PDF · Images · Markdown · Jack / VM / ASM code
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight">
            Notes Library & AI Tutor
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Upload handwritten notes, lecture PDFs, or source files—select any of them to ground AI answers directly in your material.
          </p>
        </div>

        <button
          onClick={() => setShowWriteModal(true)}
          className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-sky-400/25 text-white text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-sky-300" />
          Write Note
        </button>
      </section>

      {/* Spacious Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
        {/* Left: Uploader & Saved Notes */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          {/* Dropzone Card */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              void handleFiles(e.dataTransfer.files);
            }}
            className={`rounded-2xl border-2 border-dashed p-6 transition-all bg-[#091124]/90 ${
              dragActive
                ? 'border-sky-300 bg-sky-500/10'
                : 'border-sky-400/25 hover:border-sky-400/45'
            }`}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">Upload Study Notes</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  PDFs and photos are read automatically into searchable Markdown.
                </p>
              </div>
              <select
                value={uploadUnit}
                onChange={(e) => setUploadUnit(e.target.value as UnitId)}
                className="rounded-lg bg-[#040814] border border-sky-400/20 px-2.5 py-1.5 text-xs text-slate-200 shrink-0"
              >
                <option value="unit-1">Unit 1</option>
                <option value="unit-2">Unit 2</option>
                <option value="unit-3">Unit 3</option>
                <option value="unit-4">Unit 4</option>
                <option value="general">General</option>
              </select>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.pdf,.png,.jpg,.jpeg,.webp,.jack,.vm,.asm,.hdl"
              onChange={(e) => void handleFiles(e.target.files)}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full py-5 rounded-xl bg-sky-500/10 hover:bg-sky-500/18 border border-sky-400/25 text-sky-200 text-sm font-medium flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-5 h-5 text-sky-300" />
              <span>{uploading ? 'Processing upload…' : 'Choose Files or Drop Here'}</span>
            </button>

            {uploadStatus && <p className="mt-3 text-xs text-sky-300">{uploadStatus}</p>}
            {uploadError && <p className="mt-3 text-xs text-rose-300">{uploadError}</p>}
          </div>

          {/* Saved Notes List */}
          <div className="rounded-2xl bg-[#0A1226]/90 border border-sky-400/15 flex-1 flex flex-col overflow-hidden min-h-[340px]">
            <div className="px-5 py-4 border-b border-sky-400/10 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-white">
                Saved Notes ({notes.length})
              </h2>
              {notes.length > 0 && (
                <button
                  onClick={() =>
                    setSelectedNoteIds(
                      selectedNoteIds.length === notes.length ? [] : notes.map((n) => n.id)
                    )
                  }
                  className="text-xs text-sky-300 hover:text-sky-200 cursor-pointer"
                >
                  {selectedNoteIds.length === notes.length ? 'Clear Selection' : 'Select All'}
                </button>
              )}
            </div>

            {notes.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400 flex-1 flex flex-col items-center justify-center">
                <FileText className="w-8 h-8 text-sky-400/35 mb-3" />
                <p>No notes uploaded yet.</p>
                <p className="text-xs text-slate-500 mt-1">
                  Upload a lecture PDF, photo, or code snippet to let AI study it with you.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-sky-400/10 overflow-y-auto max-h-[480px]">
                {notes.map((note) => {
                  const selected = selectedNoteIds.includes(note.id);
                  return (
                    <div
                      key={note.id}
                      className={`px-5 py-4 flex items-start gap-3 transition-colors ${
                        selected ? 'bg-sky-500/10' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <button
                        onClick={() => toggleNoteSelection(note.id)}
                        className={`mt-0.5 w-5 h-5 rounded shrink-0 flex items-center justify-center border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-sky-400 border-sky-300 text-[#03060E]'
                            : 'border-sky-400/35 bg-[#040814]'
                        }`}
                        aria-label={`Select "${note.title}" for AI context`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {fileTypeIcon(note.fileType)}
                          <p className="text-sm font-medium text-white truncate">{note.title}</p>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 tabular-nums">
                          {note.unitId.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())} ·{' '}
                          {note.fileType.toUpperCase()} · {Math.max(1, Math.round(note.content.length / 1000))} KB
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setPreviewNote(note)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-200 hover:bg-sky-400/10 cursor-pointer"
                          aria-label="Preview note"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteNote(note.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                          aria-label="Delete note"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Right: AI Tutor Chat */}
        <section className="lg:col-span-7 rounded-2xl bg-[#0A1226]/95 border border-sky-400/20 flex flex-col min-h-[600px] lg:max-h-[780px] overflow-hidden glow-frame">
          {/* Chat Header with Gojo Portrait */}
          <div className="px-6 py-4 border-b border-sky-400/12 bg-[#060C1D]/90 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-sky-300/45 shrink-0 shadow-[0_0_16px_rgba(56,189,248,0.35)] bg-[#040814]">
                <GojoImage
                  src={GOJO_ASSETS.avatar}
                  alt="AI Study Tutor"
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-white truncate">AI Study Tutor</h2>
                <p className="text-xs text-sky-300/90 truncate">
                  {selectedCount > 0
                    ? `Reading ${selectedCount} selected ${selectedCount === 1 ? 'note' : 'notes'}`
                    : 'Using course syllabus (select notes on the left to ground answers)'}
                </p>
              </div>
            </div>

            {chats.length > 0 && (
              <button
                onClick={() => void clearChat()}
                className="text-xs text-slate-400 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear Chat
              </button>
            )}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            {chats.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8">
                <div className="w-16 h-16 rounded-full overflow-hidden border border-sky-300/45 mb-5 shadow-[0_0_28px_rgba(56,189,248,0.35)] bg-[#040814]">
                  <GojoImage
                    src={GOJO_ASSETS.avatar}
                    alt="Gojo study tutor portrait"
                    className="w-full h-full object-cover scale-[1.06]"
                  />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Ask anything about your notes or the stack
                </h3>
                <p className="text-sm text-slate-400 mb-7 leading-relaxed">
                  Select uploaded lecture notes on the left, or jump right in with a course question below.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => void handleAsk(prompt)}
                      className="text-left p-3.5 rounded-xl bg-[#060C1D] border border-sky-400/18 hover:border-sky-300/45 text-xs text-slate-200 hover:text-white transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chats.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-sky-300/40 shrink-0 mt-1 bg-[#040814]">
                      <GojoImage
                        src={GOJO_ASSETS.avatar}
                        alt="AI tutor"
                        className="w-full h-full object-cover scale-[1.06]"
                      />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl px-5 py-3.5 ${
                      msg.role === 'user'
                        ? 'bg-sky-500/20 border border-sky-300/35 text-white text-sm leading-relaxed'
                        : 'bg-[#060C1D] border border-sky-400/15 ai-markdown'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <>
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                        {msg.contextNoteTitles.length > 0 && (
                          <p className="mt-2 text-[11px] text-sky-200/80">
                            Context: {msg.contextNoteTitles.join(', ')}
                          </p>
                        )}
                      </>
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                    )}
                  </div>
                </div>
              ))
            )}

            {asking && (
              <div className="flex gap-3.5 items-center">
                <div className="w-8 h-8 rounded-full overflow-hidden border border-sky-300/40 shrink-0 bg-[#040814]">
                  <GojoImage
                    src={GOJO_ASSETS.avatar}
                    alt="Thinking"
                    className="w-full h-full object-cover scale-[1.06]"
                  />
                </div>
                <div className="rounded-2xl bg-[#060C1D] border border-sky-400/15 px-5 py-3 text-sm text-sky-200/90">
                  Analyzing notes and drafting answer…
                </div>
              </div>
            )}

            {chatError && (
              <div className="rounded-xl bg-rose-500/12 border border-rose-400/30 px-4 py-3 text-xs text-rose-200">
                {chatError}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk();
            }}
            className="p-4 border-t border-sky-400/12 bg-[#060C1D]/90 flex items-end gap-3"
          >
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleAsk();
                }
              }}
              rows={2}
              placeholder="Ask a question about your notes, VM commands, compiler parsing, or OS classes…"
              className="flex-1 rounded-xl bg-[#040814] border border-sky-400/20 focus:border-sky-400 focus:outline-none px-4 py-2.5 text-sm text-white placeholder:text-slate-500 resize-none"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="px-4 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] font-semibold inline-flex items-center gap-1.5 glow-btn cursor-pointer disabled:opacity-50 shrink-0"
              aria-label="Send question"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline text-sm">Ask</span>
            </button>
          </form>
        </section>
      </div>

      {/* Write Note Modal */}
      {showWriteModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5">
          <form
            onSubmit={handleSaveManualNote}
            className="w-full max-w-2xl rounded-2xl bg-[#0A1226] border border-sky-400/30 p-6 sm:p-7 space-y-4 glow-frame"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Write or Paste Note</h2>
              <button
                type="button"
                onClick={() => setShowWriteModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Note title"
                className="sm:col-span-2 rounded-xl bg-[#040814] border border-sky-400/20 px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
              <select
                value={draftUnit}
                onChange={(e) => setDraftUnit(e.target.value as UnitId)}
                className="rounded-xl bg-[#040814] border border-sky-400/20 px-3 py-2.5 text-sm text-white"
              >
                <option value="unit-1">Unit 1</option>
                <option value="unit-2">Unit 2</option>
                <option value="unit-3">Unit 3</option>
                <option value="unit-4">Unit 4</option>
                <option value="general">General</option>
              </select>
            </div>
            <textarea
              required
              rows={10}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              placeholder="Paste lecture notes, Markdown, Jack code, VM instructions, or Hack assembly…"
              className="w-full rounded-xl bg-[#040814] border border-sky-400/20 px-4 py-3 text-sm font-mono text-sky-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowWriteModal(false)}
                className="px-4 py-2 rounded-xl bg-white/5 text-slate-300 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#03060E] text-sm font-semibold cursor-pointer glow-btn"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Note Preview Modal */}
      {previewNote && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5">
          <div className="w-full max-w-3xl max-h-[82vh] rounded-2xl bg-[#0A1226] border border-sky-400/30 flex flex-col overflow-hidden glow-frame">
            <div className="px-6 py-4 border-b border-sky-400/15 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-white truncate">{previewNote.title}</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {previewNote.fileName} · {previewNote.unitId.toUpperCase()}
                </p>
              </div>
              <button
                onClick={() => setPreviewNote(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto ai-markdown">
              {previewNote.fileType === 'code' ? (
                <pre>
                  <code>{previewNote.content}</code>
                </pre>
              ) : (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{previewNote.content}</ReactMarkdown>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
