import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { INITIAL_FLASHCARDS } from '../data/courseData';
import type {
  CardStatus,
  ChatMessageItem,
  FlashcardItem,
  NoteFileType,
  QuizResultItem,
  StudyNote,
  StudyTask,
  UnitId,
} from '../types/study';

interface StudyContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  dataLoading: boolean;
  syncError: string | null;
  clearSyncError: () => void;

  completedTopics: string[];
  topicNotes: Record<string, string>;
  tasks: StudyTask[];
  flashcards: FlashcardItem[];
  notes: StudyNote[];
  chats: ChatMessageItem[];
  quizResults: QuizResultItem[];
  focusMinutesToday: number;
  totalFocusMinutes: number;

  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  toggleTopic: (topicId: string) => Promise<void>;
  resetProgress: () => Promise<void>;
  saveTopicNote: (topicId: string, note: string) => Promise<void>;
  addTask: (task: Omit<StudyTask, 'id' | 'completed'>) => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  rateFlashcard: (card: FlashcardItem, status: CardStatus) => Promise<void>;
  addFlashcard: (card: {
    front: string;
    back: string;
    unitId: UnitId;
    sourceNoteTitle?: string;
  }) => Promise<void>;
  deleteFlashcard: (cardId: string) => Promise<void>;
  addNote: (note: {
    title: string;
    unitId: UnitId;
    fileType: NoteFileType;
    fileName: string;
    content: string;
    summary: string;
  }) => Promise<StudyNote>;
  deleteNote: (noteId: string) => Promise<void>;
  addChatMessage: (msg: {
    role: 'user' | 'assistant';
    text: string;
    contextNoteTitles: string[];
  }) => Promise<void>;
  clearChat: () => Promise<void>;
  recordQuizResult: (res: Omit<QuizResultItem, 'id' | 'createdAtMs'>) => Promise<void>;
  logFocusMinutes: (minutes: number) => Promise<void>;
}

const StudyContext = createContext<StudyContextValue | null>(null);

const LS_KEY = 'limitless_stack_local_state_v1';

interface LocalSnapshot {
  completedTopics: string[];
  topicNotes: Record<string, string>;
  tasks: StudyTask[];
  customCards: FlashcardItem[];
  cardOverrides: Record<string, { status: CardStatus; reviews: number }>;
  notes: StudyNote[];
  chats: ChatMessageItem[];
  quizResults: QuizResultItem[];
  focusMinutesToday: number;
  totalFocusMinutes: number;
  lastFocusDate: string;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function emptyLocal(): LocalSnapshot {
  return {
    completedTopics: [],
    topicNotes: {},
    tasks: [],
    customCards: [],
    cardOverrides: {},
    notes: [],
    chats: [],
    quizResults: [],
    focusMinutesToday: 0,
    totalFocusMinutes: 0,
    lastFocusDate: todayIso(),
  };
}

function loadLocal(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return emptyLocal();
    const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
    const today = todayIso();
    return {
      completedTopics: Array.isArray(parsed.completedTopics) ? parsed.completedTopics : [],
      topicNotes: parsed.topicNotes && typeof parsed.topicNotes === 'object' ? parsed.topicNotes : {},
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      cardOverrides:
        parsed.cardOverrides && typeof parsed.cardOverrides === 'object' ? parsed.cardOverrides : {},
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      chats: Array.isArray(parsed.chats) ? parsed.chats : [],
      quizResults: Array.isArray(parsed.quizResults) ? parsed.quizResults : [],
      focusMinutesToday: parsed.lastFocusDate === today ? Number(parsed.focusMinutesToday || 0) : 0,
      totalFocusMinutes: Number(parsed.totalFocusMinutes || 0),
      lastFocusDate: today,
    };
  } catch {
    return emptyLocal();
  }
}

function saveLocal(snap: LocalSnapshot): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(snap));
  } catch {
    // Ignore storage quota issues
  }
}

function mergeFlashcards(
  overrides: Record<string, { status: CardStatus; reviews: number }>,
  customCards: FlashcardItem[]
): FlashcardItem[] {
  const builtIns = INITIAL_FLASHCARDS.map((card) => {
    const ov = overrides[card.id];
    if (!ov) return card;
    return { ...card, status: ov.status, reviews: ov.reviews, isBuiltInOverride: true };
  });
  return [...customCards, ...builtIns];
}

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [completedTopics, setCompletedTopics] = useState<string[]>([]);
  const [topicNotes, setTopicNotes] = useState<Record<string, string>>({});
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [customCards, setCustomCards] = useState<FlashcardItem[]>([]);
  const [cardOverrides, setCardOverrides] = useState<
    Record<string, { status: CardStatus; reviews: number }>
  >({});
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [chats, setChats] = useState<ChatMessageItem[]>([]);
  const [quizResults, setQuizResults] = useState<QuizResultItem[]>([]);
  const [focusMinutesToday, setFocusMinutesToday] = useState(0);
  const [totalFocusMinutes, setTotalFocusMinutes] = useState(0);
  const [lastFocusDate, setLastFocusDate] = useState(todayIso());

  const persistLocalIfGuest = useCallback(
    (patch: Partial<LocalSnapshot>) => {
      if (user) return;
      const current = loadLocal();
      saveLocal({ ...current, ...patch, lastFocusDate: todayIso() });
    },
    [user]
  );

  // Hydrate Firestore data when authenticated
  const loadCloudData = useCallback(async (activeUser: User) => {
    const uid = activeUser.uid;
    setDataLoading(true);
    setSyncError(null);
    const today = todayIso();

    try {
      // 1. User progress doc
      const profileRef = doc(db, 'users', uid);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        const d = profileSnap.data();
        setCompletedTopics(Array.isArray(d.completedTopics) ? d.completedTopics : []);
        const isToday = d.lastFocusDate === today;
        setFocusMinutesToday(isToday ? Number(d.focusMinutesToday || 0) : 0);
        setTotalFocusMinutes(Number(d.totalFocusMinutes || 0));
        setLastFocusDate(today);
      } else {
        // Initialize from any guest progress on first sign-in
        const guest = loadLocal();
        const displayName = (activeUser.displayName || 'Student').slice(0, 100);
        try {
          await setDoc(profileRef, {
            userId: uid,
            displayName,
            completedTopics: guest.completedTopics.slice(0, 100),
            focusMinutesToday: guest.focusMinutesToday,
            totalFocusMinutes: guest.totalFocusMinutes,
            lastFocusDate: today,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setCompletedTopics(guest.completedTopics.slice(0, 100));
          setFocusMinutesToday(guest.focusMinutesToday);
          setTotalFocusMinutes(guest.totalFocusMinutes);
          setLastFocusDate(today);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      }

      // 2. Parallel bounded reads for subcollections
      const [tasksSnap, cardsSnap, notesSnap, chatsSnap, quizzesSnap, topicNotesSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'users', uid, 'tasks'), where('ownerId', '==', uid), limit(100))),
          getDocs(query(collection(db, 'users', uid, 'flashcards'), where('ownerId', '==', uid), limit(200))),
          getDocs(query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid), orderBy('createdAt', 'desc'), limit(80))),
          getDocs(query(collection(db, 'users', uid, 'chats'), where('ownerId', '==', uid), orderBy('createdAt', 'asc'), limit(100))),
          getDocs(query(collection(db, 'users', uid, 'quizResults'), where('ownerId', '==', uid), orderBy('createdAt', 'desc'), limit(40))),
          getDocs(query(collection(db, 'users', uid, 'topicNotes'), where('ownerId', '==', uid), limit(60))),
        ]);

      setTasks(
        tasksSnap.docs.map((s) => {
          const d = s.data();
          return {
            id: s.id,
            title: String(d.title || ''),
            unitId: d.unitId as UnitId,
            dueDate: String(d.dueDate || ''),
            priority: d.priority as 'low' | 'medium' | 'high',
            completed: Boolean(d.completed),
          };
        })
      );

      const nextCustom: FlashcardItem[] = [];
      const nextOverrides: Record<string, { status: CardStatus; reviews: number }> = {};
      for (const s of cardsSnap.docs) {
        const d = s.data();
        if (d.isBuiltInOverride) {
          nextOverrides[s.id] = {
            status: d.status as CardStatus,
            reviews: Number(d.reviews || 0),
          };
        } else {
          nextCustom.push({
            id: s.id,
            front: String(d.front || ''),
            back: String(d.back || ''),
            unitId: d.unitId as UnitId,
            status: d.status as CardStatus,
            reviews: Number(d.reviews || 0),
            sourceNoteTitle: String(d.sourceNoteTitle || ''),
            isBuiltIn: false,
          });
        }
      }
      setCustomCards(nextCustom);
      setCardOverrides(nextOverrides);

      setNotes(
        notesSnap.docs.map((s) => {
          const d = s.data();
          const created = d.createdAt?.toMillis?.() ?? Date.now();
          return {
            id: s.id,
            title: String(d.title || ''),
            unitId: d.unitId as UnitId,
            fileType: d.fileType as NoteFileType,
            fileName: String(d.fileName || ''),
            content: String(d.content || ''),
            summary: String(d.summary || ''),
            createdAtMs: created,
          };
        })
      );

      setChats(
        chatsSnap.docs.map((s) => {
          const d = s.data();
          return {
            id: s.id,
            role: d.role as 'user' | 'assistant',
            text: String(d.text || ''),
            contextNoteTitles: Array.isArray(d.contextNoteTitles) ? d.contextNoteTitles : [],
            createdAtMs: d.createdAt?.toMillis?.() ?? Date.now(),
          };
        })
      );

      setQuizResults(
        quizzesSnap.docs.map((s) => {
          const d = s.data();
          return {
            id: s.id,
            unitId: d.unitId as QuizResultItem['unitId'],
            title: String(d.title || ''),
            score: Number(d.score || 0),
            total: Number(d.total || 1),
            createdAtMs: d.createdAt?.toMillis?.() ?? Date.now(),
          };
        })
      );

      const nextTopicNotes: Record<string, string> = {};
      for (const s of topicNotesSnap.docs) {
        const d = s.data();
        nextTopicNotes[s.id] = String(d.note || '');
      }
      setTopicNotes(nextTopicNotes);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sync cloud study data.';
      console.error('loadCloudData failed:', err);
      setSyncError(msg.includes('Quota') ? 'Daily Firestore quota exceeded. Quota resets at midnight Pacific.' : 'Could not load synced data. Please try refreshing.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadCloudData(nextUser);
      } else {
        const local = loadLocal();
        setCompletedTopics(local.completedTopics);
        setTopicNotes(local.topicNotes);
        setTasks(local.tasks);
        setCustomCards(local.customCards);
        setCardOverrides(local.cardOverrides);
        setNotes(local.notes);
        setChats(local.chats);
        setQuizResults(local.quizResults);
        setFocusMinutesToday(local.focusMinutesToday);
        setTotalFocusMinutes(local.totalFocusMinutes);
        setLastFocusDate(local.lastFocusDate);
      }
    });
    return unsub;
  }, [loadCloudData]);

  const signIn = useCallback(async () => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Sign in failed:', err);
      setSyncError('Sign-in was cancelled or blocked. You can continue studying locally.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await firebaseSignOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const toggleTopic = useCallback(
    async (topicId: string) => {
      const exists = completedTopics.includes(topicId);
      const next = exists
        ? completedTopics.filter((id) => id !== topicId)
        : [...completedTopics, topicId].slice(0, 100);
      setCompletedTopics(next);
      persistLocalIfGuest({ completedTopics: next });
      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            completedTopics: next,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [completedTopics, user, persistLocalIfGuest]
  );

  const resetProgress = useCallback(async () => {
    setCompletedTopics([]);
    persistLocalIfGuest({ completedTopics: [] });
    if (user) {
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          completedTopics: [],
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  }, [user, persistLocalIfGuest]);

  const saveTopicNote = useCallback(
    async (topicId: string, note: string) => {
      const clipped = note.slice(0, 10000);
      const next = { ...topicNotes, [topicId]: clipped };
      setTopicNotes(next);
      persistLocalIfGuest({ topicNotes: next });
      if (user) {
        const path = `users/${user.uid}/topicNotes/${topicId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'topicNotes', topicId), {
            ownerId: user.uid,
            topicId,
            note: clipped,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [topicNotes, user, persistLocalIfGuest]
  );

  const addTask = useCallback(
    async (input: Omit<StudyTask, 'id' | 'completed'>) => {
      const id = safeId('task');
      const task: StudyTask = {
        id,
        title: input.title.trim().slice(0, 200),
        unitId: input.unitId,
        dueDate: input.dueDate.slice(0, 20),
        priority: input.priority,
        completed: false,
      };
      const next = [task, ...tasks];
      setTasks(next);
      persistLocalIfGuest({ tasks: next });
      if (user) {
        const path = `users/${user.uid}/tasks/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'tasks', id), {
            ownerId: user.uid,
            title: task.title,
            unitId: task.unitId,
            dueDate: task.dueDate,
            priority: task.priority,
            completed: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [tasks, user, persistLocalIfGuest]
  );

  const toggleTask = useCallback(
    async (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const completed = !target.completed;
      const next = tasks.map((t) => (t.id === taskId ? { ...t, completed } : t));
      setTasks(next);
      persistLocalIfGuest({ tasks: next });
      if (user) {
        const path = `users/${user.uid}/tasks/${taskId}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'tasks', taskId), {
            completed,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [tasks, user, persistLocalIfGuest]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      const next = tasks.filter((t) => t.id !== taskId);
      setTasks(next);
      persistLocalIfGuest({ tasks: next });
      if (user) {
        const path = `users/${user.uid}/tasks/${taskId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'tasks', taskId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [tasks, user, persistLocalIfGuest]
  );

  const rateFlashcard = useCallback(
    async (card: FlashcardItem, status: CardStatus) => {
      const nextReviews = Math.min((card.reviews || 0) + 1, 10000);
      if (card.isBuiltIn) {
        const nextOverrides = {
          ...cardOverrides,
          [card.id]: { status, reviews: nextReviews },
        };
        setCardOverrides(nextOverrides);
        persistLocalIfGuest({ cardOverrides: nextOverrides });
        if (user) {
          const ref = doc(db, 'users', user.uid, 'flashcards', card.id);
          const path = `users/${user.uid}/flashcards/${card.id}`;
          try {
            const exists = Boolean(cardOverrides[card.id]);
            if (exists) {
              await updateDoc(ref, {
                status,
                reviews: nextReviews,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(ref, {
                ownerId: user.uid,
                front: card.front.slice(0, 1000),
                back: card.back.slice(0, 3000),
                unitId: card.unitId,
                status,
                reviews: nextReviews,
                sourceNoteTitle: card.sourceNoteTitle.slice(0, 200),
                isBuiltInOverride: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, path);
          }
        }
      } else {
        const nextCustom = customCards.map((c) =>
          c.id === card.id ? { ...c, status, reviews: nextReviews } : c
        );
        setCustomCards(nextCustom);
        persistLocalIfGuest({ customCards: nextCustom });
        if (user) {
          const path = `users/${user.uid}/flashcards/${card.id}`;
          try {
            await updateDoc(doc(db, 'users', user.uid, 'flashcards', card.id), {
              status,
              reviews: nextReviews,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, path);
          }
        }
      }
    },
    [cardOverrides, customCards, user, persistLocalIfGuest]
  );

  const addFlashcard = useCallback(
    async (input: { front: string; back: string; unitId: UnitId; sourceNoteTitle?: string }) => {
      const id = safeId('card');
      const card: FlashcardItem = {
        id,
        front: input.front.trim().slice(0, 1000),
        back: input.back.trim().slice(0, 3000),
        unitId: input.unitId,
        status: 'learning',
        reviews: 0,
        sourceNoteTitle: (input.sourceNoteTitle || 'Custom Card').slice(0, 200),
        isBuiltIn: false,
      };
      const nextCustom = [card, ...customCards];
      setCustomCards(nextCustom);
      persistLocalIfGuest({ customCards: nextCustom });
      if (user) {
        const path = `users/${user.uid}/flashcards/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'flashcards', id), {
            ownerId: user.uid,
            front: card.front,
            back: card.back,
            unitId: card.unitId,
            status: 'learning',
            reviews: 0,
            sourceNoteTitle: card.sourceNoteTitle,
            isBuiltInOverride: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [customCards, user, persistLocalIfGuest]
  );

  const deleteFlashcard = useCallback(
    async (cardId: string) => {
      const nextCustom = customCards.filter((c) => c.id !== cardId);
      setCustomCards(nextCustom);
      persistLocalIfGuest({ customCards: nextCustom });
      if (user) {
        const path = `users/${user.uid}/flashcards/${cardId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'flashcards', cardId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [customCards, user, persistLocalIfGuest]
  );

  const addNote = useCallback(
    async (input: {
      title: string;
      unitId: UnitId;
      fileType: NoteFileType;
      fileName: string;
      content: string;
      summary: string;
    }): Promise<StudyNote> => {
      const id = safeId('note');
      const note: StudyNote = {
        id,
        title: input.title.trim().slice(0, 200) || 'Untitled Note',
        unitId: input.unitId,
        fileType: input.fileType,
        fileName: input.fileName.slice(0, 200),
        content: input.content.slice(0, 118000),
        summary: input.summary.slice(0, 4000),
        createdAtMs: Date.now(),
      };
      const next = [note, ...notes];
      setNotes(next);
      persistLocalIfGuest({ notes: next });
      if (user) {
        const path = `users/${user.uid}/notes/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'notes', id), {
            ownerId: user.uid,
            title: note.title,
            unitId: note.unitId,
            fileType: note.fileType,
            fileName: note.fileName,
            content: note.content,
            summary: note.summary,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return note;
    },
    [notes, user, persistLocalIfGuest]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      const next = notes.filter((n) => n.id !== noteId);
      setNotes(next);
      persistLocalIfGuest({ notes: next });
      if (user) {
        const path = `users/${user.uid}/notes/${noteId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'notes', noteId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [notes, user, persistLocalIfGuest]
  );

  const addChatMessage = useCallback(
    async (msg: {
      role: 'user' | 'assistant';
      text: string;
      contextNoteTitles: string[];
    }) => {
      const id = safeId('msg');
      const item: ChatMessageItem = {
        id,
        role: msg.role,
        text: msg.text.slice(0, 19500),
        contextNoteTitles: msg.contextNoteTitles.slice(0, 20),
        createdAtMs: Date.now(),
      };
      const next = [...chats, item].slice(-100);
      setChats(next);
      persistLocalIfGuest({ chats: next });
      if (user) {
        const path = `users/${user.uid}/chats/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'chats', id), {
            ownerId: user.uid,
            role: item.role,
            text: item.text,
            contextNoteTitles: item.contextNoteTitles,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [chats, user, persistLocalIfGuest]
  );

  const clearChat = useCallback(async () => {
    const prev = chats;
    setChats([]);
    persistLocalIfGuest({ chats: [] });
    if (user && prev.length > 0) {
      try {
        const batch = writeBatch(db);
        for (const m of prev) {
          batch.delete(doc(db, 'users', user.uid, 'chats', m.id));
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/chats`);
      }
    }
  }, [chats, user, persistLocalIfGuest]);

  const recordQuizResult = useCallback(
    async (res: Omit<QuizResultItem, 'id' | 'createdAtMs'>) => {
      const id = safeId('quiz');
      const item: QuizResultItem = {
        id,
        unitId: res.unitId,
        title: res.title.slice(0, 200),
        score: res.score,
        total: res.total,
        createdAtMs: Date.now(),
      };
      const next = [item, ...quizResults].slice(0, 40);
      setQuizResults(next);
      persistLocalIfGuest({ quizResults: next });
      if (user) {
        const path = `users/${user.uid}/quizResults/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'quizResults', id), {
            ownerId: user.uid,
            unitId: item.unitId,
            title: item.title,
            score: item.score,
            total: item.total,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [quizResults, user, persistLocalIfGuest]
  );

  const logFocusMinutes = useCallback(
    async (minutes: number) => {
      const today = todayIso();
      const baseToday = lastFocusDate === today ? focusMinutesToday : 0;
      const nextToday = Math.min(baseToday + Math.max(1, Math.round(minutes)), 1440);
      const nextTotal = Math.min(totalFocusMinutes + Math.max(1, Math.round(minutes)), 1000000);
      setFocusMinutesToday(nextToday);
      setTotalFocusMinutes(nextTotal);
      setLastFocusDate(today);
      persistLocalIfGuest({
        focusMinutesToday: nextToday,
        totalFocusMinutes: nextTotal,
        lastFocusDate: today,
      });
      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            focusMinutesToday: nextToday,
            totalFocusMinutes: nextTotal,
            lastFocusDate: today,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [focusMinutesToday, totalFocusMinutes, lastFocusDate, user, persistLocalIfGuest]
  );

  const flashcards = useMemo(
    () => mergeFlashcards(cardOverrides, customCards),
    [cardOverrides, customCards]
  );

  const value: StudyContextValue = {
    user,
    authReady,
    authBusy,
    dataLoading,
    syncError,
    clearSyncError: () => setSyncError(null),
    completedTopics,
    topicNotes,
    tasks,
    flashcards,
    notes,
    chats,
    quizResults,
    focusMinutesToday,
    totalFocusMinutes,
    signIn,
    signOut,
    toggleTopic,
    resetProgress,
    saveTopicNote,
    addTask,
    toggleTask,
    deleteTask,
    rateFlashcard,
    addFlashcard,
    deleteFlashcard,
    addNote,
    deleteNote,
    addChatMessage,
    clearChat,
    recordQuizResult,
    logFocusMinutes,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used inside StudyProvider');
  return ctx;
}
