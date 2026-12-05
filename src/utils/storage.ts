import { SAMPLE_QUIZ_SETS } from '../data/sampleQuizzes';
import type { AppBackupData, PlayRecord, QuizSet, WrongQuestionItem } from '../types';

const KEYS = {
  QUIZZES: 'tinhocvui_quizzes_v1',
  HISTORY: 'tinhocvui_history_v1',
  WRONG_BANK: 'tinhocvui_wrong_bank_v1',
  TEACHER_PIN: 'tinhocvui_teacher_pin_v1',
  SOUND_ENABLED: 'tinhocvui_sound_v1',
} as const;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadQuizSets(): QuizSet[] {
  const stored = safeParse<QuizSet[] | null>(localStorage.getItem(KEYS.QUIZZES), null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    saveQuizSets(SAMPLE_QUIZ_SETS);
    return SAMPLE_QUIZ_SETS;
  }
  return stored;
}

export function saveQuizSets(quizzes: QuizSet[]) {
  localStorage.setItem(KEYS.QUIZZES, JSON.stringify(quizzes));
}

export function loadPlayHistory(): PlayRecord[] {
  const stored = safeParse<PlayRecord[]>(localStorage.getItem(KEYS.HISTORY), []);
  return Array.isArray(stored) ? stored : [];
}

export function savePlayHistory(history: PlayRecord[]) {
  localStorage.setItem(KEYS.HISTORY, JSON.stringify(history));
}

export function loadWrongBank(): WrongQuestionItem[] {
  const stored = safeParse<WrongQuestionItem[]>(localStorage.getItem(KEYS.WRONG_BANK), []);
  return Array.isArray(stored) ? stored : [];
}

export function saveWrongBank(items: WrongQuestionItem[]) {
  localStorage.setItem(KEYS.WRONG_BANK, JSON.stringify(items));
}

export function loadTeacherPin(): string {
  const pin = localStorage.getItem(KEYS.TEACHER_PIN);
  return pin && /^\d{4,8}$/.test(pin) ? pin : '1234';
}

export function saveTeacherPin(pin: string) {
  localStorage.setItem(KEYS.TEACHER_PIN, pin);
}

export function loadSoundEnabled(): boolean {
  const raw = localStorage.getItem(KEYS.SOUND_ENABLED);
  return raw === null ? true : raw === 'true';
}

export function saveSoundEnabled(enabled: boolean) {
  localStorage.setItem(KEYS.SOUND_ENABLED, String(enabled));
}

export function buildBackupPayload(): AppBackupData {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    quizSets: loadQuizSets(),
    playHistory: loadPlayHistory(),
    wrongBank: loadWrongBank(),
    teacherPin: loadTeacherPin(),
  };
}

export function validateBackupPayload(raw: unknown): AppBackupData | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<AppBackupData>;
  if (!Array.isArray(candidate.quizSets) || candidate.quizSets.length === 0) return null;
  return {
    version: typeof candidate.version === 'number' ? candidate.version : 1,
    exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
    quizSets: candidate.quizSets,
    playHistory: Array.isArray(candidate.playHistory) ? candidate.playHistory : [],
    wrongBank: Array.isArray(candidate.wrongBank) ? candidate.wrongBank : [],
    teacherPin:
      typeof candidate.teacherPin === 'string' && /^\d{4,8}$/.test(candidate.teacherPin)
        ? candidate.teacherPin
        : loadTeacherPin(),
  };
}
