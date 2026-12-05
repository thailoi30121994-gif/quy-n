import confetti from 'canvas-confetti';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  ImageOff,
  Keyboard,
  LogOut,
  Send,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Grade, Question, QuestionAttempt } from '../types';
import {
  ENCOURAGE_MESSAGES,
  PRAISE_MESSAGES,
  checkQuestionAnswer,
  getQuestionTypeLabel,
} from '../utils/helpers';
import { playClickSound, playCorrectSound, playWrongSound } from '../utils/sound';
import { ScratchBlockViewer } from './ScratchBlockViewer';

interface QuizPlayerProps {
  playerName: string;
  grade: Grade;
  quizId: string;
  quizTitle: string;
  questions: Question[];
  isReviewMode: boolean;
  soundEnabled: boolean;
  onComplete: (result: {
    score: number;
    correctCount: number;
    maxStreak: number;
    durationSeconds: number;
    attempts: QuestionAttempt[];
  }) => void;
  onMasteredWrongQuestion?: (questionId: string) => void;
  onExit: () => void;
}

const OPTION_THEMES = [
  {
    letter: 'A',
    keyHint: '1',
    bg: 'bg-[#E11D48] hover:bg-[#BE123C]',
    shadow: 'shadow-[0_5px_0_#881337]',
    shape: (
      <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white shrink-0" aria-hidden="true">
        <polygon points="12,3 22,20 2,20" />
      </svg>
    ),
  },
  {
    letter: 'B',
    keyHint: '2',
    bg: 'bg-[#2563EB] hover:bg-[#1D4ED8]',
    shadow: 'shadow-[0_5px_0_#1E3A8A]',
    shape: (
      <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white shrink-0" aria-hidden="true">
        <polygon points="12,2 22,12 12,22 2,12" />
      </svg>
    ),
  },
  {
    letter: 'C',
    keyHint: '3',
    bg: 'bg-[#D97706] hover:bg-[#B45309]',
    shadow: 'shadow-[0_5px_0_#78350F]',
    shape: (
      <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" />
      </svg>
    ),
  },
  {
    letter: 'D',
    keyHint: '4',
    bg: 'bg-[#16A34A] hover:bg-[#15803D]',
    shadow: 'shadow-[0_5px_0_#14532D]',
    shape: (
      <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white shrink-0" aria-hidden="true">
        <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      </svg>
    ),
  },
];

export function QuizPlayer({
  playerName,
  grade,
  quizId,
  quizTitle,
  questions,
  isReviewMode,
  soundEnabled,
  onComplete,
  onMasteredWrongQuestion,
  onExit,
}: QuizPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([]);
  const [answered, setAnswered] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [isLastCorrect, setIsLastCorrect] = useState(false);
  const [lastBonus, setLastBonus] = useState(0);
  const [feedbackHeading, setFeedbackHeading] = useState('');
  const [fillInput, setFillInput] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const fillInputRef = useRef<HTMLInputElement | null>(null);

  const currentQuestion = questions[currentIndex];
  const progressPercent =
    questions.length > 0 ? Math.round(((currentIndex + (answered ? 1 : 0)) / questions.length) * 100) : 0;

  useEffect(() => {
    setImgFailed(false);
    setFillInput('');
    if (currentQuestion?.type === 'fill_blank') {
      setTimeout(() => fillInputRef.current?.focus(), 60);
    }
  }, [currentIndex, currentQuestion?.id, currentQuestion?.type]);

  const submitAnswer = useCallback(
    (answerValue: string) => {
      if (answered || !currentQuestion) return;
      const trimmed = answerValue.trim();
      if (!trimmed) return;

      const isCorrect = checkQuestionAnswer(currentQuestion, trimmed);
      setAnswered(true);
      setSelectedAnswer(trimmed);
      setIsLastCorrect(isCorrect);

      const attempt: QuestionAttempt = {
        questionId: currentQuestion.id,
        questionText: currentQuestion.question,
        quizId,
        quizTitle,
        isCorrect,
        studentAnswer: trimmed,
        correctAnswer: currentQuestion.correctAnswer,
      };
      setAttempts((prev) => [...prev, attempt]);

      if (isCorrect) {
        const nextStreak = streak + 1;
        const streakBonus = nextStreak >= 2 ? Math.min((nextStreak - 1) * 20, 100) : 0;
        const gained = 100 + streakBonus;
        setScore((prev) => prev + gained);
        setStreak(nextStreak);
        setMaxStreak((prev) => Math.max(prev, nextStreak));
        setCorrectCount((prev) => prev + 1);
        setLastBonus(streakBonus);
        setFeedbackHeading(PRAISE_MESSAGES[Math.floor(Math.random() * PRAISE_MESSAGES.length)]);

        playCorrectSound(soundEnabled, nextStreak);
        confetti({
          particleCount: nextStreak >= 3 ? 70 : 42,
          spread: 68,
          origin: { y: 0.65 },
          colors: ['#2563EB', '#16A34A', '#F59E0B', '#E11D48', '#7C3AED'],
        });

        if (isReviewMode && onMasteredWrongQuestion) {
          onMasteredWrongQuestion(currentQuestion.id);
        }
      } else {
        setStreak(0);
        setLastBonus(0);
        setFeedbackHeading(
          ENCOURAGE_MESSAGES[Math.floor(Math.random() * ENCOURAGE_MESSAGES.length)],
        );
        playWrongSound(soundEnabled);
      }
    },
    [answered, currentQuestion, isReviewMode, onMasteredWrongQuestion, quizId, quizTitle, soundEnabled, streak],
  );

  const handleNext = useCallback(() => {
    if (!answered) return;
    playClickSound(soundEnabled);

    if (currentIndex + 1 >= questions.length) {
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      onComplete({
        score,
        correctCount,
        maxStreak,
        durationSeconds,
        attempts,
      });
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setAnswered(false);
    setSelectedAnswer('');
    setFillInput('');
    setLastBonus(0);
  }, [answered, attempts, correctCount, currentIndex, maxStreak, onComplete, questions.length, score, soundEnabled]);

  // Phím tắt cho giáo viên: 1-4 / A-D chọn đáp án, Enter / Space sang câu tiếp theo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentQuestion) return;
      const target = e.target as HTMLElement | null;
      const isTypingInInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (answered) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNext();
        }
        return;
      }

      if (isTypingInInput) return;

      const key = e.key.toLowerCase();
      if (currentQuestion.type === 'mcq') {
        const indexMap: Record<string, number> = {
          '1': 0,
          a: 0,
          '2': 1,
          b: 1,
          '3': 2,
          c: 2,
          '4': 3,
          d: 3,
        };
        if (key in indexMap) {
          const opt = currentQuestion.options[indexMap[key]];
          if (opt) {
            e.preventDefault();
            submitAnswer(opt);
          }
        }
      } else if (currentQuestion.type === 'true_false') {
        if (key === '1' || key === 'a' || key === 'd' || key === 'đ' || key === 't') {
          e.preventDefault();
          submitAnswer('Đúng');
        } else if (key === '2' || key === 'b' || key === 's' || key === 'f') {
          e.preventDefault();
          submitAnswer('Sai');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answered, currentQuestion, handleNext, submitAnswer]);

  if (!currentQuestion) return null;

  const renderQuestionTextWithBlank = (text: string) => {
    if (currentQuestion.type !== 'fill_blank' || !text.includes('___')) {
      return text;
    }
    const parts = text.split('___');
    return (
      <>
        {parts.map((part, idx) => (
          <span key={idx}>
            {part}
            {idx < parts.length - 1 && (
              <span
                className={`inline-block min-w-[110px] mx-1.5 px-3 py-0.5 rounded-xl border-b-4 text-center align-baseline ${
                  answered
                    ? isLastCorrect
                      ? 'bg-emerald-100 border-emerald-500 text-emerald-800'
                      : 'bg-amber-100 border-amber-500 text-amber-900'
                    : 'bg-sky-100 border-sky-500 text-sky-900'
                }`}
              >
                {answered ? currentQuestion.correctAnswer : fillInput.trim() || '......'}
              </span>
            )}
          </span>
        ))}
      </>
    );
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
      {/* HUD Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-4 sm:px-6 py-3.5 mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="h-10 px-3.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-bold text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Thoát</span>
          </button>

          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-500 truncate">
              {isReviewMode ? 'Ôn lại câu làm sai' : quizTitle} · {playerName} (Lớp {grade})
            </div>
            <div className="flex items-center gap-3 mt-1">
              <span className="font-display text-lg font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                Câu {currentIndex + 1} / {questions.length}
              </span>
              <div className="w-32 sm:w-52 h-3 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Score & Streak */}
        <div className="flex items-center gap-4 sm:gap-6 shrink-0">
          <div className="flex items-center gap-2">
            <Flame
              className={`w-7 h-7 transition-transform ${
                streak >= 2 ? 'text-orange-500 fill-orange-500 scale-110' : 'text-slate-300'
              }`}
            />
            <div>
              <div className="text-xs font-semibold text-slate-500">Chuỗi đúng</div>
              <div className="font-display text-xl font-extrabold text-orange-600 tabular-nums leading-none">
                {streak}x
              </div>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />

          <div className="flex items-center gap-2">
            <Trophy className="w-7 h-7 text-amber-500" />
            <div>
              <div className="text-xs font-semibold text-slate-500">Điểm số</div>
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums leading-none">
                {score}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Question Card */}
      <section className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 mb-5">
        <div className="text-sm font-bold text-sky-700 mb-3 flex items-center justify-between gap-2">
          <span>
            {getQuestionTypeLabel(currentQuestion.type)}
            {isReviewMode ? ' · Trả lời đúng sẽ xóa khỏi danh sách câu sai' : ''}
          </span>
          <span className="text-slate-400 font-semibold tabular-nums">
            +100 điểm {streak >= 1 ? `(+${Math.min(streak * 20, 100)} thưởng chuỗi)` : ''}
          </span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold text-slate-900 leading-snug mb-5">
          {renderQuestionTextWithBlank(currentQuestion.question)}
        </h1>

        {/* Media / Scratch Illustration */}
        {(currentQuestion.imageUrl || currentQuestion.codeSnippet) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center mb-2">
            {currentQuestion.imageUrl && (
              <div
                className={
                  currentQuestion.codeSnippet ? 'lg:col-span-6' : 'lg:col-span-12 flex justify-center'
                }
              >
                {!imgFailed ? (
                  <img
                    src={currentQuestion.imageUrl}
                    alt="Hình minh họa câu hỏi"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="max-h-72 w-auto rounded-2xl border border-slate-200 object-contain bg-slate-50"
                  />
                ) : (
                  <div className="w-full max-w-md h-44 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-500 gap-2">
                    <ImageOff className="w-8 h-8" />
                    <span className="text-sm font-semibold">Không tải được hình ảnh minh họa</span>
                  </div>
                )}
              </div>
            )}
            {currentQuestion.codeSnippet && (
              <div className={currentQuestion.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12'}>
                <ScratchBlockViewer code={currentQuestion.codeSnippet} />
              </div>
            )}
          </div>
        )}
      </section>

      {/* Answer Interaction Zone */}
      <section className="mb-5">
        {currentQuestion.type === 'mcq' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentQuestion.options.map((option, idx) => {
              const theme = OPTION_THEMES[idx % OPTION_THEMES.length];
              const isCorrectOption = option === currentQuestion.correctAnswer;
              const isChosen = option === selectedAnswer;

              let stateClasses = `${theme.bg} ${theme.shadow} text-white`;
              if (answered) {
                if (isCorrectOption) {
                  stateClasses =
                    'bg-[#16A34A] text-white ring-4 ring-emerald-300 shadow-[0_5px_0_#14532D] scale-[1.01]';
                } else if (isChosen) {
                  stateClasses = 'bg-rose-700 text-white ring-4 ring-rose-300 opacity-95';
                } else {
                  stateClasses = 'bg-slate-200 text-slate-500 opacity-55';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-opt-${idx}`}
                  type="button"
                  disabled={answered}
                  onClick={() => submitAnswer(option)}
                  className={`btn-3d min-h-[88px] sm:min-h-[104px] rounded-2xl px-5 py-4 text-left flex items-center gap-4 transition-all cursor-pointer disabled:cursor-default ${stateClasses}`}
                >
                  <div className="w-12 h-12 rounded-xl bg-black/18 flex items-center justify-center shrink-0">
                    {theme.shape}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold opacity-85 mb-0.5">
                      Đáp án {theme.letter} · Phím {theme.keyHint}
                    </div>
                    <div className="text-xl sm:text-2xl font-extrabold leading-snug break-words">
                      {option}
                    </div>
                  </div>
                  {answered && isCorrectOption && (
                    <CheckCircle2 className="w-8 h-8 text-white shrink-0" />
                  )}
                  {answered && isChosen && !isCorrectOption && (
                    <XCircle className="w-8 h-8 text-white shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.type === 'true_false' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {(['Đúng', 'Sai'] as const).map((val, idx) => {
              const isTrueBtn = val === 'Đúng';
              const isCorrectOption = currentQuestion.correctAnswer === val;
              const isChosen = selectedAnswer === val;

              let stateClasses = isTrueBtn
                ? 'bg-[#16A34A] hover:bg-[#15803D] shadow-[0_6px_0_#14532D] text-white'
                : 'bg-[#E11D48] hover:bg-[#BE123C] shadow-[0_6px_0_#881337] text-white';

              if (answered) {
                if (isCorrectOption) {
                  stateClasses =
                    'bg-[#16A34A] text-white ring-4 ring-emerald-300 shadow-[0_6px_0_#14532D]';
                } else if (isChosen) {
                  stateClasses = 'bg-rose-700 text-white ring-4 ring-rose-300';
                } else {
                  stateClasses = 'bg-slate-200 text-slate-500 opacity-50';
                }
              }

              return (
                <button
                  key={val}
                  type="button"
                  disabled={answered}
                  onClick={() => submitAnswer(val)}
                  className={`btn-3d h-28 sm:h-32 rounded-3xl px-8 flex items-center justify-center gap-4 font-display text-3xl sm:text-4xl font-extrabold cursor-pointer disabled:cursor-default ${stateClasses}`}
                >
                  {isTrueBtn ? (
                    <CheckCircle2 className="w-10 h-10 shrink-0" />
                  ) : (
                    <XCircle className="w-10 h-10 shrink-0" />
                  )}
                  <span>{val.toUpperCase()}</span>
                  <span className="text-base font-sans font-bold opacity-85 ml-1">
                    (Phím {idx + 1})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.type === 'fill_blank' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitAnswer(fillInput);
            }}
            className="bg-white rounded-3xl border-2 border-sky-200 p-5 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
          >
            <input
              ref={fillInputRef}
              type="text"
              disabled={answered}
              value={fillInput}
              onChange={(e) => setFillInput(e.target.value)}
              placeholder="Gõ câu trả lời vào đây rồi nhấn Enter..."
              className="flex-1 h-16 px-5 rounded-2xl border-2 border-slate-200 bg-slate-50 text-2xl font-extrabold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:outline-none disabled:opacity-75"
            />
            <button
              type="submit"
              disabled={answered || !fillInput.trim()}
              className="btn-3d h-16 px-8 rounded-2xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white font-display text-2xl font-extrabold shadow-[0_5px_0_#075985] active:shadow-none flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-6 h-6" />
              <span>Kiểm tra</span>
            </button>
          </form>
        )}
      </section>

      {/* Feedback Banner */}
      {answered && (
        <section
          className={`rounded-3xl border-2 p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 ${
            isLastCorrect
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                isLastCorrect ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
              }`}
            >
              {isLastCorrect ? (
                <Sparkles className="w-7 h-7" />
              ) : (
                <CheckCircle2 className="w-7 h-7" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                  {feedbackHeading}
                </h2>
                {isLastCorrect && (
                  <span className="text-base font-extrabold text-emerald-700 tabular-nums">
                    +100 điểm {lastBonus > 0 ? `(+${lastBonus} thưởng chuỗi!)` : ''}
                  </span>
                )}
              </div>
              {!isLastCorrect && (
                <p className="text-lg font-extrabold text-slate-900 mt-1">
                  Đáp án đúng là: <span className="text-emerald-700">{currentQuestion.correctAnswer}</span>
                </p>
              )}
              <p className="text-base sm:text-lg text-slate-700 mt-1 leading-relaxed">
                {currentQuestion.explanation}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="btn-3d h-15 px-7 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-display text-xl sm:text-2xl font-extrabold shadow-[0_4px_0_#020617] active:shadow-none flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 w-full md:w-auto"
          >
            <span>
              {currentIndex + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
            </span>
            <ArrowRight className="w-6 h-6" />
          </button>
        </section>
      )}

      {/* Teacher Keyboard Shortcut Footer Bar */}
      <div className="mt-5 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-slate-500">
        <Keyboard className="w-4 h-4 shrink-0" />
        <span>
          Phím tắt giáo viên: 1–4 hoặc A–D chọn đáp án · Enter hoặc Space sang câu tiếp theo
        </span>
      </div>
    </main>
  );
}
