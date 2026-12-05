import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Clock,
  Flame,
  Home,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useEffect } from 'react';
import type { Grade, QuestionAttempt } from '../types';
import { formatDuration } from '../utils/helpers';
import { playVictorySound } from '../utils/sound';

interface SummaryScreenProps {
  playerName: string;
  grade: Grade;
  quizTitle: string;
  isReviewMode: boolean;
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxStreak: number;
  durationSeconds: number;
  attempts: QuestionAttempt[];
  remainingWrongCount: number;
  soundEnabled: boolean;
  onReviewWrong: () => void;
  onReplay: () => void;
  onLeaderboard: () => void;
  onGoHome: () => void;
}

export function SummaryScreen({
  playerName,
  grade,
  quizTitle,
  isReviewMode,
  score,
  correctCount,
  totalQuestions,
  maxStreak,
  durationSeconds,
  attempts,
  remainingWrongCount,
  soundEnabled,
  onReviewWrong,
  onReplay,
  onLeaderboard,
  onGoHome,
}: SummaryScreenProps) {
  const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  useEffect(() => {
    playVictorySound(soundEnabled);
    confetti({
      particleCount: 110,
      spread: 90,
      origin: { y: 0.5 },
      colors: ['#2563EB', '#16A34A', '#F59E0B', '#E11D48', '#7C3AED'],
    });
  }, [soundEnabled]);

  const titleMessage =
    accuracy === 100
      ? 'Xuất sắc tuyệt đối! Nhà vô địch Tin học!'
      : accuracy >= 80
        ? 'Giỏi quá! Em làm bài rất xuất sắc!'
        : accuracy >= 50
          ? 'Làm tốt lắm! Ôn thêm một chút là 100% nhé!'
          : 'Cố gắng lên nào! Cùng ôn lại câu sai để nhớ chắc nhé!';

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Main Victory Card */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 text-center">
        <div className="w-20 h-20 rounded-3xl bg-amber-100 text-amber-500 flex items-center justify-center mx-auto mb-4">
          <Trophy className="w-11 h-11" />
        </div>
        <p className="text-sm font-bold text-sky-700 mb-1">
          {isReviewMode ? 'Hoàn thành vòng Ôn lại câu sai' : quizTitle} · {playerName} (Lớp {grade})
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 mb-6">
          {titleMessage}
        </h1>

        {/* 4 Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4">
            <div className="text-xs font-bold text-sky-700 mb-1">Tổng điểm</div>
            <div className="font-display text-3xl sm:text-4xl font-extrabold text-sky-900 tabular-nums">
              {score}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
            <div className="text-xs font-bold text-emerald-700 mb-1">Trả lời đúng</div>
            <div className="font-display text-3xl sm:text-4xl font-extrabold text-emerald-900 tabular-nums">
              {correctCount}/{totalQuestions}
            </div>
            <div className="text-xs font-semibold text-emerald-700 tabular-nums">{accuracy}%</div>
          </div>
          <div className="rounded-2xl bg-orange-50 border border-orange-200 p-4">
            <div className="text-xs font-bold text-orange-700 mb-1 flex items-center justify-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              Chuỗi đúng dài nhất
            </div>
            <div className="font-display text-3xl sm:text-4xl font-extrabold text-orange-900 tabular-nums">
              {maxStreak}x
            </div>
          </div>
          <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4">
            <div className="text-xs font-bold text-violet-700 mb-1 flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Thời gian làm
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-violet-900 tabular-nums mt-1">
              {formatDuration(durationSeconds)}
            </div>
          </div>
        </div>

        {/* Prominent Review Wrong Button */}
        <div className="flex flex-wrap items-center justify-center gap-3.5">
          {remainingWrongCount > 0 && (
            <button
              type="button"
              onClick={onReviewWrong}
              className="btn-3d h-15 px-7 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-display text-2xl font-extrabold shadow-[0_5px_0_#B45309] active:shadow-none flex items-center gap-2.5 cursor-pointer"
            >
              <RotateCcw className="w-6 h-6" />
              <span>Ôn lại {remainingWrongCount} câu làm sai</span>
            </button>
          )}

          {!isReviewMode && (
            <button
              type="button"
              onClick={onReplay}
              className="btn-3d h-14 px-6 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display text-xl font-extrabold shadow-[0_4px_0_#075985] active:shadow-none flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Chơi lại bộ đề</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLeaderboard}
            className="h-14 px-6 rounded-2xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-bold text-base flex items-center gap-2 cursor-pointer"
          >
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>Bảng xếp hạng</span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="h-14 px-6 rounded-2xl border-2 border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-base flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-5 h-5" />
            <span>Về màn hình chính</span>
          </button>
        </div>
      </section>

      {/* Detailed Answer Breakdown */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <h2 className="font-display text-2xl font-extrabold text-slate-900 mb-4">
          Chi tiết từng câu hỏi vừa làm
        </h2>
        <div className="divide-y divide-slate-200">
          {attempts.map((item, idx) => (
            <div key={`${item.questionId}-${idx}`} className="py-4 flex items-start gap-4">
              {item.isCorrect ? (
                <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-7 h-7 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold text-slate-900 leading-snug">
                  Câu {idx + 1}: {item.questionText}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
                  <span className={item.isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                    Em chọn: {item.studentAnswer}
                  </span>
                  {!item.isCorrect && (
                    <span className="text-emerald-700">
                      Đáp án đúng: {item.correctAnswer}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
