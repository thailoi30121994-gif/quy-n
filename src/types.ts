export type Grade = 3 | 4 | 5;

export type QuestionType = 'mcq' | 'true_false' | 'fill_blank';

export interface Question {
  id: string;
  type: QuestionType;
  question: string;
  options: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
  imageUrl?: string;
  codeSnippet?: string;
}

export interface QuizSet {
  id: string;
  title: string;
  description: string;
  grade: Grade;
  topic: string;
  questions: Question[];
  createdAt: string;
  isDefault?: boolean;
}

export interface QuestionAttempt {
  questionId: string;
  questionText: string;
  quizId: string;
  quizTitle: string;
  isCorrect: boolean;
  studentAnswer: string;
  correctAnswer: string;
}

export interface PlayRecord {
  id: string;
  playerName: string;
  grade: Grade;
  quizId: string;
  quizTitle: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxStreak: number;
  durationSeconds: number;
  playedAt: string;
  attempts: QuestionAttempt[];
}

export interface WrongQuestionItem {
  questionId: string;
  quizId: string;
  quizTitle: string;
  grade: Grade;
  question: Question;
  wrongCount: number;
  lastWrongAt: string;
}

export interface AppBackupData {
  version: number;
  exportedAt: string;
  quizSets: QuizSet[];
  playHistory: PlayRecord[];
  wrongBank: WrongQuestionItem[];
  teacherPin: string;
}

export type AppView = 'home' | 'play' | 'summary' | 'leaderboard' | 'teacher';
