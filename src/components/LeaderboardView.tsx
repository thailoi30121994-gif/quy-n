import { ArrowLeft, Award, Flame, Medal, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Grade, PlayRecord, QuizSet } from '../types';
import { formatDateTime, formatDuration } from '../utils/helpers';

interface LeaderboardViewProps {
  quizSets: QuizSet[];
  playHistory: PlayRecord[];
  onBackHome: () => void;
}

export function LeaderboardView({ quizSets, playHistory, onBackHome }: LeaderboardViewProps) {
  const [selectedQuizId, setSelectedQuizId] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<'all' | Grade>('all');

  const rankedRecords = useMemo(() => {
    return playHistory
      .filter((rec) => {
        if (selectedQuizId !== 'all' && rec.quizId !== selectedQuizId) return false;
        if (selectedGrade !== 'all' && rec.grade !== selectedGrade) return false;
        return true;
      })
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
        return a.durationSeconds - b.durationSeconds;
      });
  }, [playHistory, selectedGrade, selectedQuizId]);

  const topThree = rankedRecords.slice(0, 3);

  const medalMeta = [
    {
      rank: 'Hạng 1 · Huy chương Vàng',
      cardBg: 'bg-amber-50 border-amber-300',
      iconColor: 'text-amber-500',
      order: 'md:order-2',
    },
    {
      rank: 'Hạng 2 · Huy chương Bạc',
      cardBg: 'bg-slate-50 border-slate-300',
      iconColor: 'text-slate-500',
      order: 'md:order-1',
    },
    {
      rank: 'Hạng 3 · Huy chương Đồng',
      cardBg: 'bg-orange-50 border-orange-300',
      iconColor: 'text-orange-600',
      order: 'md:order-3',
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="text-sm font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1.5 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại màn hình chính</span>
          </button>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
            Bảng Xếp Hạng Siêu Sao Tin Học
          </h1>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
            {(['all', 3, 4, 5] as const).map((g) => (
              <button
                key={String(g)}
                type="button"
                onClick={() => setSelectedGrade(g)}
                className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                  selectedGrade === g
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g === 'all' ? 'Tất cả lớp' : `Lớp ${g}`}
              </button>
            ))}
          </div>

          <select
            value={selectedQuizId}
            onChange={(e) => setSelectedQuizId(e.target.value)}
            aria-label="Lọc theo bộ đề"
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 focus:border-sky-500 focus:outline-none"
          >
            <option value="all">Tất cả bộ đề</option>
            {quizSets.map((q) => (
              <option key={q.id} value={q.id}>
                Lớp {q.grade} — {q.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rankedRecords.length === 0 ? (
        <section className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
          <Trophy className="w-14 h-14 text-slate-300 mx-auto mb-3" />
          <h2 className="font-display text-2xl font-extrabold text-slate-800 mb-1">
            Chưa có lượt chơi nào trên Bảng xếp hạng
          </h2>
          <p className="text-slate-500 mb-6">
            Hãy vào chơi một bộ đề ngay để trở thành nhà vô địch đầu tiên nhé!
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="btn-3d h-12 px-6 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display text-xl font-extrabold shadow-[0_4px_0_#075985] cursor-pointer"
          >
            Vào chơi ngay
          </button>
        </section>
      ) : (
        <>
          {/* Top 3 Podium */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {topThree.map((rec, index) => {
              const meta = medalMeta[index];
              return (
                <div
                  key={rec.id}
                  className={`rounded-3xl border-2 p-6 text-center ${meta.cardBg} ${meta.order} ${
                    index === 0 ? 'md:py-8 shadow-sm' : ''
                  }`}
                >
                  <Medal className={`w-12 h-12 mx-auto mb-2 ${meta.iconColor}`} />
                  <p className="text-xs font-extrabold text-slate-600 mb-1">{meta.rank}</p>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 truncate">
                    {rec.playerName}
                  </h2>
                  <p className="text-sm font-semibold text-slate-600 mt-0.5 truncate">
                    Lớp {rec.grade} · {rec.quizTitle}
                  </p>
                  <div className="font-display text-4xl font-extrabold text-slate-900 tabular-nums mt-3">
                    {rec.score} <span className="text-base font-bold text-slate-500">điểm</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-600 mt-1 tabular-nums">
                    Đúng {rec.correctCount}/{rec.totalQuestions} · {formatDuration(rec.durationSeconds)}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Full Ranking Table */}
          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold text-slate-900">
                Danh sách thành tích ({rankedRecords.length} lượt)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500">
                    <th className="py-3.5 px-5">Hạng</th>
                    <th className="py-3.5 px-4">Họ tên / Đội</th>
                    <th className="py-3.5 px-4">Lớp</th>
                    <th className="py-3.5 px-4">Bộ đề</th>
                    <th className="py-3.5 px-4 text-right">Điểm số</th>
                    <th className="py-3.5 px-4 text-right">Số câu đúng</th>
                    <th className="py-3.5 px-4 text-right">Chuỗi</th>
                    <th className="py-3.5 px-4 text-right">Thời gian</th>
                    <th className="py-3.5 px-5 text-right">Lúc làm bài</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm sm:text-base">
                  {rankedRecords.map((rec, idx) => (
                    <tr key={rec.id} className="hover:bg-sky-50/40">
                      <td className="py-3.5 px-5 font-extrabold tabular-nums text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          {idx === 0 && <Award className="w-5 h-5 text-amber-500" />}
                          {idx === 1 && <Award className="w-5 h-5 text-slate-400" />}
                          {idx === 2 && <Award className="w-5 h-5 text-orange-500" />}
                          #{idx + 1}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{rec.playerName}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-600 whitespace-nowrap">
                        Lớp {rec.grade}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 max-w-xs truncate">
                        {rec.quizTitle}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-sky-700 tabular-nums">
                        {rec.score}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-700 tabular-nums">
                        {rec.correctCount}/{rec.totalQuestions}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-orange-600 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-4 h-4" />
                          {rec.maxStreak}x
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDuration(rec.durationSeconds)}
                      </td>
                      <td className="py-3.5 px-5 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(rec.playedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
