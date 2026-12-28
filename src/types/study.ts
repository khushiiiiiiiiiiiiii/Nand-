export type UnitId = 'unit-1' | 'unit-2' | 'unit-3' | 'unit-4' | 'general';

export type NavTab = 'overview' | 'syllabus' | 'flashcards' | 'notes' | 'lab';

export interface CourseTopic {
  id: string;
  unitId: Exclude<UnitId, 'general'>;
  title: string;
  hours: number;
  outcomes: string[];
  summary: string;
  keyTerms: string[];
}

export interface CourseUnit {
  id: Exclude<UnitId, 'general'>;
  number: number;
  shortTitle: string;
  title: string;
  hours: number;
  outcomes: string[];
  image: string;
  accent: 'sky' | 'blue' | 'indigo' | 'cyan';
  description: string;
  topics: CourseTopic[];
}

export interface CourseOutcome {
  id: string;
  description: string;
  linkedUnitIds: Array<Exclude<UnitId, 'general'>>;
}

export type CardStatus = 'learning' | 'review' | 'mastered';

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  unitId: UnitId;
  status: CardStatus;
  reviews: number;
  sourceNoteTitle: string;
  isBuiltIn?: boolean;
  isBuiltInOverride?: boolean;
}

export type NoteFileType = 'text' | 'markdown' | 'pdf' | 'image' | 'code';

export interface StudyNote {
  id: string;
  title: string;
  unitId: UnitId;
  fileType: NoteFileType;
  fileName: string;
  content: string;
  summary: string;
  createdAtMs: number;
}

export interface StudyTask {
  id: string;
  title: string;
  unitId: UnitId;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  contextNoteTitles: string[];
  createdAtMs: number;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizResultItem {
  id: string;
  unitId: 'unit-1' | 'unit-2' | 'unit-3' | 'unit-4' | 'notes' | 'all';
  title: string;
  score: number;
  total: number;
  createdAtMs: number;
}
