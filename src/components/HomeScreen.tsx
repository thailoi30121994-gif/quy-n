import { BookOpen, CheckCircle2, Play, RotateCcw, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { MASCOT_IMAGE } from '../data/sampleQuizzes';
import type { Grade, QuizSet, WrongQuestionItem } from '../types';

interface HomeScreenProps {
  quizSets: QuizSet[];
  wrongBank: WrongQuestionItem[];
  initialPlayerName: string;
  initialGrade: Grade;
  onStartQuiz: (playerName: string, grade: Grade, quiz: QuizSet) => void;
  onStartWrongReview: (playerName: string, grade: Grade) => void;
  onOpenLeaderboard: () => void;
}

const GRADE_STYLES: Record<Grade, { active: string; label: string }> = {
  3: { active: 'bg-sky-600 text-white border-sky-700 shadow-sm', label: 'Lớp 3' },
  4: { active: 'bg-emerald-600 text-white border-emerald-700 shadow-sm', label: 'Lớp 4' },
  5: { active: 'bg-violet-600 text-white border-violet-700 shadow-sm', label: 'Lớp 5' },
};

export function HomeScreen({
  quizSets,
  wrongBank,
  initialPlayerName,
  initialGrade,
  onStartQuiz,
  onStartWrongReview,
  onOpenLeaderboard,
}: HomeScreenProps) {
  const [playerName, setPlayerName] = useState(initialPlayerName);
  const [grade, setGrade] = useState<Grade>(initialGrade);
  const [showAllGrades, setShowAllGrades] = useState(false);
  const [selectedQuizId, setSelectedQuizId] = useState<string>(() => {
    const firstForGrade = quizSets.find((q) => q.grade === initialGrade);
    return firstForGrade?.id || quizSets[0]?.id || '';
  });
  const [nameError, setNameError] = useState('');
  const [imgError, setImgError] = useState(false);

  const visibleQuizzes = showAllGrades ? quizSets : quizSets.filter((q) => q.grade === grade);
  const selectedQuiz =
    quizSets.find((q) => q.id === selectedQuizId) || visibleQuizzes[0] || quizSets[0];

  const handleGradeChange = (newGrade: Grade) => {
    setGrade(newGrade);
    setShowAllGrades(false);
    const matching = quizSets.find((q) => q.grade === newGrade);
    if (matching) {
      setSelectedQuizId(matching.id);
    }
  };

  const handleStart = () => {
    const trimmed = playerName.trim();
    if (!trimmed) {
      setNameError('Em hãy nhập Họ tên hoặc Tên đội trước khi bắt đầu nhé!');
      return;
    }
    if (!selectedQuiz || selectedQuiz.questions.length === 0) {
      setNameError('Bộ đề này chưa có câu hỏi nào. Hãy chọn bộ đề khác!');
      return;
    }
    setNameError('');
    onStartQuiz(trimmed, grade, selectedQuiz);
  };

  const handleReviewWrong = () => {
    const nameToUse = playerName.trim() || `Học sinh Lớp ${grade}`;
    onStartWrongReview(nameToUse, grade);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Column: Welcome & Player Info */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4 mb-6">
              {!imgError ? (
                <img
                  src={MASCOT_IMAGE}
                  alt="Bạn Robot Tin Học"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-sky-200 bg-sky-50 shrink-0"
                />
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-sky-100 border-2 border-sky-200 flex items-center justify-center shrink-0">
                  <BookOpen className="w-10 h-10 text-sky-600" />
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-sky-700 mb-1">
                  Tin học Tiểu học · GDPT 2018
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                  Sẵn sàng chinh phục Tin học!
                </h1>
              </div>
            </div>

            {/* Player Name Input */}
            <div className="mb-5">
              <label
                htmlFor="player-name-input"
                className="block text-base font-bold text-slate-800 mb-2"
              >
                1. Nhập Họ tên (hoặc Tên đội / Tổ)
              </label>
              <div className="relative">
                <Users className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="player-name-input"
                  type="text"
                  value={playerName}
                  onChange={(e) => {
                    setPlayerName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleStart();
                  }}
                  placeholder="Ví dụ: Minh Khôi hoặc Tổ 1 Siêu Sao"
                  className="w-full h-14 pl-12 pr-4 rounded-2xl border-2 border-slate-200 bg-slate-50/70 text-lg font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:outline-none transition-colors"
                />
              </div>
              {nameError && (
                <p className="mt-2 text-sm font-semibold text-rose-600">{nameError}</p>
              )}
            </div>

            {/* Grade Picker */}
            <div className="mb-6">
              <span className="block text-base font-bold text-slate-800 mb-2">
                2. Chọn Khối lớp của em
              </span>
              <div className="grid grid-cols-3 gap-3">
                {([3, 4, 5] as Grade[]).map((g) => {
                  const isActive = grade === g && !showAllGrades;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleGradeChange(g)}
                      className={`h-13 rounded-2xl border-2 font-display text-xl font-extrabold transition-all cursor-pointer btn-3d ${
                        isActive
                          ? GRADE_STYLES[g].active
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {GRADE_STYLES[g].label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary Play CTA */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={handleStart}
              disabled={!selectedQuiz}
              className="btn-3d w-full h-16 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] disabled:bg-slate-300 text-white font-display text-2xl font-extrabold tracking-wide shadow-[0_5px_0_#14532D] active:shadow-none flex items-center justify-center gap-3 cursor-pointer"
            >
              <Play className="w-7 h-7 fill-white" />
              <span>BẮT ĐẦU CHƠI</span>
            </button>

            {wrongBank.length > 0 && (
              <button
                type="button"
                onClick={handleReviewWrong}
                className="btn-3d w-full h-13 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-display text-xl font-extrabold shadow-[0_4px_0_#B45309] active:shadow-none flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Ôn lại {wrongBank.length} câu làm sai</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="w-full h-12 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trophy className="w-5 h-5 text-amber-500" />
              <span>Xem Bảng xếp hạng lớp học</span>
            </button>
          </div>
        </section>

        {/* Right Column: Quiz Set Selection */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                3. Chọn Bộ đề ôn tập
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Hiển thị {visibleQuizzes.length} bộ đề · Chữ to rõ cho máy chiếu và TV
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setShowAllGrades(false)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  !showAllGrades
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Riêng Lớp {grade}
              </button>
              <button
                type="button"
                onClick={() => setShowAllGrades(true)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  showAllGrades
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả ({quizSets.length})
              </button>
            </div>
          </div>

          {visibleQuizzes.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-300">
              <BookOpen className="w-12 h-12 text-slate-400 mb-3" />
              <p className="text-lg font-bold text-slate-700 mb-1">
                Chưa có bộ đề nào cho Lớp {grade}
              </p>
              <p className="text-sm text-slate-500 mb-4">
                Thầy/cô có thể vào Góc Giáo Viên để tạo đề tự động bằng AI trong vài giây!
              </p>
              <button
                type="button"
                onClick={() => setShowAllGrades(true)}
                className="px-4 py-2 rounded-xl bg-sky-600 text-white font-bold text-sm hover:bg-sky-700 cursor-pointer"
              >
                Xem bộ đề các khối khác
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 overflow-y-auto max-h-[520px] pr-1">
              {visibleQuizzes.map((quiz) => {
                const isSelected = selectedQuiz?.id === quiz.id;
                const hasScratch = quiz.questions.some((q) => Boolean(q.codeSnippet));
                const hasImage = quiz.questions.some((q) => Boolean(q.imageUrl));

                return (
                  <button
                    key={quiz.id}
                    type="button"
                    onClick={() => {
                      setSelectedQuizId(quiz.id);
                      if (showAllGrades) setGrade(quiz.grade);
                    }}
                    className={`w-full text-left rounded-2xl p-5 border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-sky-600 bg-sky-50/70 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-sky-700 mb-1">
                          Lớp {quiz.grade} · {quiz.questions.length} câu hỏi
                          {hasScratch ? ' · Có khối lệnh Scratch' : ''}
                          {hasImage ? ' · Có hình minh họa' : ''}
                        </div>
                        <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                          {quiz.title}
                        </h3>
                        <p className="text-sm sm:text-base text-slate-600 mt-1 line-clamp-2">
                          {quiz.description}
                        </p>
                      </div>
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 transition-colors ${
                          isSelected
                            ? 'bg-sky-600 text-white'
                            : 'border-2 border-slate-300 text-transparent'
                        }`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
