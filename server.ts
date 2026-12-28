import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '16mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API quota limit reached. Please retry shortly or check Settings > Secrets.',
    };
  }
  return { status: 500, message: raw || 'Unexpected error calling Gemini API.' };
}

const COURSE_CONTEXT = `
Course: Build a Complete Modern Software Stack from Scratch (Hack Computer / Nand2Tetris Part II style)
Total Hours: 45 hrs

Unit 1: Virtual Machine Architecture & Translator (10 hrs)
- VM command taxonomy (arithmetic, memory access, branching, function call)
- Call stack layout, frame pointer maintenance, recursion support
- Code-generation patterns for VM -> ASM (template method)
- Industrial parallel: JVM bytecode & WebAssembly comparison

Unit 2: Compiler Front-End (Jack Language) (12 hrs)
- Lexical analysis (token regex, finite-state scanners)
- LL(1) Recursive-descent parsing; parse tree vs AST
- Static vs field vs subroutine symbol tables; scope handling
- Semantic checks and error-reporting architecture

Unit 3: Compiler Back-End & Optimization (12 hrs)
- VM-code emission rules for expressions, control flow, methods
- Object model: "this", dynamic dispatch, constructor code
- Peephole optimizations: constant folding, dead push/pop elimination
- Pipelining compilation with Make/CMake & continuous tests

Unit 4: Operating System & High-Level Applications (11 hrs)
- Implementing Jack-level OS classes: Memory, Array, String, Math, Screen, Keyboard, Sys
- Event-loop pattern, basic graphics primitives, sprite animation
- Profiling & performance tuning using CPU emulator statistics
- Packaging applications: ROM image, documentation, demo showcase

Course Outcomes:
CO1: Translate stack-based VM commands to optimized Hack assembly.
CO2: Construct a two-phase compiler (Jack -> VM) with symbol management and static typing.
CO3: Implement memory, I/O, and math services forming a minimalist operating system.
CO4: Integrate, debug, and profile high-level Jack applications on the Hack platform.
CO5: Practice collaborative software engineering (issues, pull requests, code review).
`.trim();

function buildNotesContext(
  notes: Array<{ title: string; unitId?: string; content: string }> | undefined
): string {
  if (!Array.isArray(notes) || notes.length === 0) {
    return '';
  }
  const MAX_TOTAL_CHARS = 60000;
  let total = 0;
  const parts: string[] = [];
  for (const n of notes) {
    if (!n || typeof n.content !== 'string') continue;
    const remaining = MAX_TOTAL_CHARS - total;
    if (remaining <= 200) break;
    const title = String(n.title || 'Untitled Note').slice(0, 120);
    const snippet = n.content.slice(0, Math.min(remaining, 18000));
    parts.push(`### Note: ${title}${n.unitId ? ` (${n.unitId})` : ''}\n${snippet}`);
    total += snippet.length;
  }
  return parts.join('\n\n---\n\n');
}

// 1. Ask AI tutor about uploaded notes or course syllabus
app.post('/api/ai/ask', async (req, res) => {
  try {
    const { question, notes, history } = req.body as {
      question?: string;
      notes?: Array<{ title: string; unitId?: string; content: string }>;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    };

    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'Please enter a question.' });
    }

    const ai = getAiClient();
    const notesBlock = buildNotesContext(notes);
    const historyBlock = Array.isArray(history)
      ? history
          .slice(-6)
          .filter((m) => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'assistant'))
          .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text.slice(0, 2000)}`)
          .join('\n\n')
      : '';

    const promptSections = [
      COURSE_CONTEXT,
      notesBlock
        ? `=== STUDENT UPLOADED NOTES (PRIMARY REFERENCE) ===\n${notesBlock}`
        : '=== STUDENT UPLOADED NOTES ===\nNo specific notes selected. Use the course syllabus and deep Hack/Nand2Tetris expertise.',
      historyBlock ? `=== RECENT CONVERSATION ===\n${historyBlock}` : '',
      `=== STUDENT QUESTION ===\n${question.trim().slice(0, 4000)}`,
    ].filter(Boolean);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a sharp, calm, encouraging computer systems tutor guiding a student through building the Hack software stack (VM translator, two-phase Jack compiler, and Jack OS). Keep your tone confident, crisp, and effortless—clear explanations without filler. When uploaded notes are provided, prioritize quoting and synthesizing details from those notes first, and clearly flag when you add extra syllabus context beyond the notes. Format responses cleanly with Markdown headings, concise bullet points, comparison tables where helpful, and fenced code blocks for Jack/VM/Hack ASM examples.',
      input: promptSections.join('\n\n'),
      store: false,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      return res.status(502).json({ error: 'The model returned an empty response. Please try again.' });
    }

    return res.json({ answer });
  } catch (err) {
    const formatted = formatApiError(err);
    console.error('[/api/ai/ask]', err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

// 2. Extract readable study notes from uploaded PDF or image via multimodal Gemini
app.post('/api/ai/extract-note', async (req, res) => {
  try {
    const { mimeType, base64Data, fileName, unitId } = req.body as {
      mimeType?: string;
      base64Data?: string;
      fileName?: string;
      unitId?: string;
    };

    const allowedMimes = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
    ];

    if (!mimeType || !allowedMimes.includes(mimeType) || !base64Data || typeof base64Data !== 'string') {
      return res.status(400).json({ error: 'Unsupported file type or missing file data.' });
    }

    const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
    const isPdf = normalizedMime === 'application/pdf';
    const ai = getAiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You transcribe and organize student lecture notes, slides, diagrams, or handwritten pages into clean, accurate Markdown study notes. Preserve all formulas, code snippets (Jack/VM/ASM), register names, and definitions faithfully. Start with a concise 2-sentence summary.',
      input: [
        isPdf
          ? { type: 'document', mime_type: normalizedMime, data: base64Data }
          : { type: 'image', mime_type: normalizedMime, data: base64Data },
        {
          type: 'text',
          text: `Read the attached ${isPdf ? 'PDF document' : 'image'} ("${String(fileName || 'uploaded-note').slice(0, 120)}"${unitId ? `, mapped to ${unitId}` : ''}) and convert it into well-structured, searchable Markdown study notes including all key concepts, diagrams described in text, and code.`,
        },
      ],
      store: false,
    });

    const content = interaction.output_text?.trim();
    if (!content) {
      return res.status(502).json({ error: 'Could not extract readable text from this file.' });
    }

    const summary = content.replace(/^#+\s*/gm, '').slice(0, 320).trim();
    return res.json({ content: content.slice(0, 115000), summary });
  } catch (err) {
    const formatted = formatApiError(err);
    console.error('[/api/ai/extract-note]', err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

// 3. Generate flashcards from notes or a course unit
app.post('/api/ai/flashcards', async (req, res) => {
  try {
    const { unitId, count, notes, focusPrompt } = req.body as {
      unitId?: string;
      count?: number;
      notes?: Array<{ title: string; unitId?: string; content: string }>;
      focusPrompt?: string;
    };

    const cardCount = Math.min(Math.max(Number(count) || 5, 2), 10);
    const ai = getAiClient();
    const notesBlock = buildNotesContext(notes);

    const prompt = [
      COURSE_CONTEXT,
      notesBlock ? `=== UPLOADED NOTES ===\n${notesBlock}` : '',
      unitId && unitId !== 'all' ? `Target Unit: ${unitId}` : 'Target: Entire Hack software stack course',
      focusPrompt ? `Student Focus Request: ${String(focusPrompt).slice(0, 500)}` : '',
      `Generate exactly ${cardCount} high-yield active-recall flashcards tailored for exam and project mastery. Each front should be a sharp question or prompt (no vague labels). Each back should be a crisp, accurate answer (under 400 characters) mentioning concrete details like registers, VM commands, or OS signatures where relevant.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: 'Return only valid JSON matching the provided schema.',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            cards: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  front: { type: 'string' },
                  back: { type: 'string' },
                  unitId: {
                    type: 'string',
                    enum: ['unit-1', 'unit-2', 'unit-3', 'unit-4', 'general'],
                  },
                },
                required: ['front', 'back', 'unitId'],
              },
            },
          },
          required: ['cards'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"cards":[]}');
    const cards = Array.isArray(parsed.cards) ? parsed.cards : [];
    return res.json({ cards });
  } catch (err) {
    const formatted = formatApiError(err);
    console.error('[/api/ai/flashcards]', err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

// 4. Generate practice MCQ quiz
app.post('/api/ai/quiz', async (req, res) => {
  try {
    const { unitId, count, notes } = req.body as {
      unitId?: string;
      count?: number;
      notes?: Array<{ title: string; unitId?: string; content: string }>;
    };

    const questionCount = Math.min(Math.max(Number(count) || 5, 3), 10);
    const ai = getAiClient();
    const notesBlock = buildNotesContext(notes);

    const prompt = [
      COURSE_CONTEXT,
      notesBlock ? `=== UPLOADED NOTES ===\n${notesBlock}` : '',
      unitId === 'notes' && notesBlock
        ? 'Generate questions strictly grounded in the uploaded notes above.'
        : unitId && unitId !== 'all'
        ? `Target Unit: ${unitId}`
        : 'Target: Mixed across Units 1-4 and Course Outcomes CO1-CO5',
      `Create exactly ${questionCount} challenging multiple-choice questions for a computer systems student. Each question must have 4 concise options, a zero-based correctIndex (0-3), and a clear 1-2 sentence explanation.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: 'Return only valid JSON matching the provided schema.',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['title', 'questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"title":"Practice Quiz","questions":[]}');
    return res.json(parsed);
  } catch (err) {
    const formatted = formatApiError(err);
    console.error('[/api/ai/quiz]', err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

// 5. Quick topic explainer for Syllabus drawer
app.post('/api/ai/explain-topic', async (req, res) => {
  try {
    const { unitTitle, topicTitle } = req.body as { unitTitle?: string; topicTitle?: string };
    if (!topicTitle) {
      return res.status(400).json({ error: 'Missing topicTitle.' });
    }
    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Explain this Hack software stack syllabus topic clearly for a student in under 260 words. Use Markdown: a sharp mental model, a concrete VM/Jack/ASM snippet or example, and 1 common pitfall to watch for.',
      input: `Unit: ${String(unitTitle || '').slice(0, 120)}\nTopic: ${String(topicTitle).slice(0, 240)}`,
      store: false,
    });
    return res.json({ explanation: interaction.output_text?.trim() || '' });
  } catch (err) {
    const formatted = formatApiError(err);
    console.error('[/api/ai/explain-topic]', err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

async function start() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Limitless Stack server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
