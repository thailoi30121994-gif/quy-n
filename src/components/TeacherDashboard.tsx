import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  KeyRound,
  Play,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { SAMPLE_QUIZ_SETS } from '../data/sampleQuizzes';
import type { AppBackupData, Grade, PlayRecord, Question, QuizSet } from '../types';
import {
  exportBackupJson,
  exportScoresToCsv,
  formatDateTime,
  formatDuration,
  getQuestionTypeLabel,
} from '../utils/helpers';
import { buildBackupPayload, validateBackupPayload } from '../utils/storage';
import { QuestionEditorModal } from './QuestionEditorModal';
import { ScratchBlockViewer } from './ScratchBlockViewer';
import { TeacherAiGenerator } from './TeacherAiGenerator';

interface TeacherDashboardProps {
  quizSets: QuizSet[];
  playHistory: PlayRecord[];
  teacherPin: string;
  onUpdateQuizSets: (next: QuizSet[]) => void;
  onClearHistory: () => void;
  onUpdatePin: (nextPin: string) => void;
  onRestoreBackup: (data: AppBackupData) => void;
  onTestPlayQuiz: (quiz: QuizSet) => void;
  onBackHome: () => void;
}

type TeacherTab = 'ai' | 'bank' | 'analytics' | 'settings';

export function TeacherDashboard({
  quizSets,
  playHistory,
  teacherPin,
  onUpdateQuizSets,
  onClearHistory,
  onUpdatePin,
  onRestoreBackup,
  onTestPlayQuiz,
  onBackHome,
}: TeacherDashboardProps) {
  const [activeTab, setActiveTab] = useState<TeacherTab>('ai');
  const [selectedQuizId, setSelectedQuizId] = useState<string>(quizSets[0]?.id || '');
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create blank manual quiz state
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizGrade, setNewQuizGrade] = useState<Grade>(3);
  const [showNewQuizForm, setShowNewQuizForm] = useState(false);

  // Analytics filter & confirm clear
  const [filterGrade, setFilterGrade] = useState<'all' | Grade>('all');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  // PIN change state
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');

  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const selectedQuiz = quizSets.find((q) => q.id === selectedQuizId) || quizSets[0] || null;

  const showToast = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  };

  // Statistics calculations
  const filteredHistory = useMemo(() => {
    return playHistory.filter((rec) => filterGrade === 'all' || rec.grade === filterGrade);
  }, [playHistory, filterGrade]);

  const topMissedQuestions = useMemo(() => {
    const map = new Map<
      string,
      {
        questionId: string;
        questionText: string;
        quizTitle: string;
        correctAnswer: string;
        totalAttempts: number;
        wrongAttempts: number;
      }
    >();

    for (const rec of filteredHistory) {
      for (const att of rec.attempts || []) {
        const key = `${att.quizId}::${att.questionId}`;
        const existing = map.get(key) || {
          questionId: att.questionId,
          questionText: att.questionText,
          quizTitle: att.quizTitle,
          correctAnswer: att.correctAnswer,
          totalAttempts: 0,
          wrongAttempts: 0,
        };
        existing.totalAttempts += 1;
        if (!att.isCorrect) existing.wrongAttempts += 1;
        map.set(key, existing);
      }
    }

    return Array.from(map.values())
      .filter((item) => item.wrongAttempts > 0)
      .map((item) => ({
        ...item,
        wrongRate: Math.round((item.wrongAttempts / item.totalAttempts) * 100),
      }))
      .sort((a, b) => b.wrongRate - a.wrongRate || b.wrongAttempts - a.wrongAttempts)
      .slice(0, 8);
  }, [filteredHistory]);

  const avgAccuracy = useMemo(() => {
    if (filteredHistory.length === 0) return 0;
    const sum = filteredHistory.reduce(
      (acc, rec) => acc + (rec.totalQuestions > 0 ? (rec.correctCount / rec.totalQuestions) * 100 : 0),
      0,
    );
    return Math.round(sum / filteredHistory.length);
  }, [filteredHistory]);

  const handleSaveAiQuiz = (newQuiz: QuizSet) => {
    const updated = [newQuiz, ...quizSets];
    onUpdateQuizSets(updated);
    setSelectedQuizId(newQuiz.id);
    setActiveTab('bank');
    showToast('success', `Đã lưu bộ đề "${newQuiz.title}" vào Ngân hàng đề!`);
  };

  const handleCreateManualQuiz = () => {
    const trimmed = newQuizTitle.trim();
    if (!trimmed) return;
    const created: QuizSet = {
      id: `manual-quiz-${Date.now()}`,
      title: trimmed,
      description: `Bộ đề tự biên soạn cho môn Tin học Lớp ${newQuizGrade}.`,
      grade: newQuizGrade,
      topic: 'Tự biên soạn',
      questions: [],
      createdAt: new Date().toISOString(),
    };
    onUpdateQuizSets([created, ...quizSets]);
    setSelectedQuizId(created.id);
    setNewQuizTitle('');
    setShowNewQuizForm(false);
    showToast('success', `Đã tạo bộ đề mới "${trimmed}". Thầy/cô hãy thêm câu hỏi nhé!`);
  };

  const handleDeleteQuiz = (quizId: string) => {
    const next = quizSets.filter((q) => q.id !== quizId);
    onUpdateQuizSets(next);
    if (selectedQuizId === quizId) {
      setSelectedQuizId(next[0]?.id || '');
    }
    showToast('success', 'Đã xóa bộ đề khỏi Ngân hàng đề.');
  };

  const handleSaveQuestion = (saved: Question) => {
    if (!selectedQuiz) return;
    const updated = quizSets.map((quiz) => {
      if (quiz.id !== selectedQuiz.id) return quiz;
      const exists = quiz.questions.some((q) => q.id === saved.id);
      return {
        ...quiz,
        questions: exists
          ? quiz.questions.map((q) => (q.id === saved.id ? saved : q))
          : [...quiz.questions, saved],
      };
    });
    onUpdateQuizSets(updated);
    setEditingQuestion(null);
    setIsAddingQuestion(false);
    showToast('success', 'Đã lưu thay đổi câu hỏi.');
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!selectedQuiz) return;
    const updated = quizSets.map((quiz) => {
      if (quiz.id !== selectedQuiz.id) return quiz;
      return {
        ...quiz,
        questions: quiz.questions.filter((q) => q.id !== questionId),
      };
    });
    onUpdateQuizSets(updated);
    showToast('success', 'Đã xóa câu hỏi khỏi bộ đề.');
  };

  const handleUpdateQuizMeta = (field: 'title' | 'description' | 'grade', value: string | Grade) => {
    if (!selectedQuiz) return;
    const updated = quizSets.map((q) =>
      q.id === selectedQuiz.id ? { ...q, [field]: value } : q,
    );
    onUpdateQuizSets(updated);
  };

  const handleBackupDownload = () => {
    const payload = buildBackupPayload();
    exportBackupJson(payload);
    showToast('success', 'Đã tải xuống tệp sao lưu .JSON thành công!');
  };

  const handleBackupUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateBackupPayload(parsed);
        if (!validated) {
          showToast('error', 'Tệp JSON không đúng định dạng sao lưu của Tin Học Vui.');
          return;
        }
        onRestoreBackup(validated);
        setSelectedQuizId(validated.quizSets[0]?.id || '');
        showToast(
          'success',
          `Khôi phục thành công ${validated.quizSets.length} bộ đề và ${validated.playHistory.length} lượt chơi!`,
        );
      } catch {
        showToast('error', 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại tệp sao lưu.');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleRestoreSampleQuizzes = () => {
    const existingIds = new Set(quizSets.map((q) => q.id));
    const missingSamples = SAMPLE_QUIZ_SETS.filter((s) => !existingIds.has(s.id));
    if (missingSamples.length === 0) {
      showToast('success', 'Cả 3 bộ đề mẫu Lớp 3, 4, 5 đều đang có sẵn trong Ngân hàng đề!');
      return;
    }
    onUpdateQuizSets([...quizSets, ...missingSamples]);
    showToast('success', `Đã khôi phục ${missingSamples.length} bộ đề mẫu GDPT 2018!`);
  };

  const handlePinChange = () => {
    if (currentPinInput !== teacherPin) {
      showToast('error', 'Mã PIN hiện tại không chính xác.');
      return;
    }
    if (!/^\d{4,8}$/.test(newPinInput)) {
      showToast('error', 'Mã PIN mới phải gồm từ 4 đến 8 chữ số.');
      return;
    }
    if (newPinInput !== confirmPinInput) {
      showToast('error', 'Xác nhận mã PIN mới chưa trùng khớp.');
      return;
    }
    onUpdatePin(newPinInput);
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    showToast('success', 'Đã đổi mã PIN Góc Giáo Viên thành công!');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="text-sm font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1.5 mb-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại giao diện Học sinh</span>
          </button>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
            Góc Giáo Viên Tin Học
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          {(
            [
              { id: 'ai', label: 'Tạo đề Gemini AI', icon: <Sparkles className="w-4 h-4" /> },
              { id: 'bank', label: `Ngân hàng đề (${quizSets.length})`, icon: <BookOpen className="w-4 h-4" /> },
              { id: 'analytics', label: 'Thống kê & CSV', icon: <BarChart3 className="w-4 h-4" /> },
              { id: 'settings', label: 'Sao lưu & PIN', icon: <Settings className="w-4 h-4" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-10 px-4 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Inline Toast Notification */}
      {notice && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 font-bold text-sm ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* TAB 1: GEMINI AI QUIZ GENERATOR */}
      {activeTab === 'ai' && <TeacherAiGenerator onSaveGeneratedQuiz={handleSaveAiQuiz} />}

      {/* TAB 2: QUESTION BANK MANAGER */}
      {activeTab === 'bank' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Quiz list */}
          <aside className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                Danh sách Bộ đề
              </h2>
              <button
                type="button"
                onClick={() => setShowNewQuizForm((v) => !v)}
                className="h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tạo bộ đề mới
              </button>
            </div>

            {showNewQuizForm && (
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5">
                <input
                  type="text"
                  value={newQuizTitle}
                  onChange={(e) => setNewQuizTitle(e.target.value)}
                  placeholder="Tên bộ đề mới..."
                  className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={newQuizGrade}
                    onChange={(e) => setNewQuizGrade(Number(e.target.value) as Grade)}
                    className="h-9 px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value={3}>Lớp 3</option>
                    <option value={4}>Lớp 4</option>
                    <option value={5}>Lớp 5</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateManualQuiz}
                    className="flex-1 h-9 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Tạo ngay
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {quizSets.map((quiz) => {
                const isSelected = selectedQuiz?.id === quiz.id;
                return (
                  <div
                    key={quiz.id}
                    className={`rounded-2xl border-2 p-3.5 transition-colors ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedQuizId(quiz.id)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-indigo-700 mb-0.5">
                        Lớp {quiz.grade} · {quiz.questions.length} câu hỏi
                      </div>
                      <div className="font-bold text-slate-900 text-base leading-snug">
                        {quiz.title}
                      </div>
                    </button>
                    <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onTestPlayQuiz(quiz)}
                        disabled={quiz.questions.length === 0}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-900 disabled:text-slate-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Chơi thử trên lớp
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuiz(quiz.id)}
                        className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Xóa đề
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right: Question details for selected quiz */}
          <section className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
            {!selectedQuiz ? (
              <div className="py-16 text-center text-slate-500">
                Chọn một bộ đề ở cột bên trái hoặc tạo bộ đề mới bằng Gemini AI.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                  <div className="flex-1 min-w-[240px] space-y-2">
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedQuiz.grade}
                        onChange={(e) =>
                          handleUpdateQuizMeta('grade', Number(e.target.value) as Grade)
                        }
                        className="h-8 px-2.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800"
                      >
                        <option value={3}>Lớp 3</option>
                        <option value={4}>Lớp 4</option>
                        <option value={5}>Lớp 5</option>
                      </select>
                      <span className="text-xs font-semibold text-slate-500">
                        {selectedQuiz.questions.length} câu hỏi
                      </span>
                    </div>
                    <input
                      type="text"
                      value={selectedQuiz.title}
                      onChange={(e) => handleUpdateQuizMeta('title', e.target.value)}
                      className="font-display text-2xl font-extrabold text-slate-900 w-full border-b border-transparent hover:border-slate-300 focus:border-indigo-600 focus:outline-none pb-0.5"
                    />
                    <input
                      type="text"
                      value={selectedQuiz.description}
                      onChange={(e) => handleUpdateQuizMeta('description', e.target.value)}
                      className="text-sm text-slate-600 w-full border-b border-transparent hover:border-slate-300 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingQuestion(null);
                      setIsAddingQuestion(true);
                    }}
                    className="h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm câu hỏi thủ công
                  </button>
                </div>

                {selectedQuiz.questions.length === 0 ? (
                  <div className="py-12 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50">
                    <p className="text-base font-bold text-slate-700 mb-3">
                      Bộ đề này chưa có câu hỏi nào.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsAddingQuestion(true)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
                    >
                      + Thêm câu hỏi đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedQuiz.questions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-slate-200 p-4 sm:p-5 bg-slate-50/60 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-indigo-700">
                            Câu {idx + 1} · {getQuestionTypeLabel(q.type)}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingQuestion(q)}
                              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Xóa
                            </button>
                          </div>
                        </div>

                        <p className="text-base font-bold text-slate-900">{q.question}</p>

                        {q.imageUrl && (
                          <img
                            src={q.imageUrl}
                            alt="Minh họa câu hỏi"
                            referrerPolicy="no-referrer"
                            className="max-h-36 rounded-xl border border-slate-200 object-contain bg-white"
                          />
                        )}

                        {q.codeSnippet && <ScratchBlockViewer code={q.codeSnippet} compact />}

                        {q.options.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                            {q.options.map((opt, oIdx) => (
                              <div
                                key={oIdx}
                                className={`px-3 py-2 rounded-xl border ${
                                  opt === q.correctAnswer
                                    ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-900'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                {q.type === 'mcq' ? `${['A', 'B', 'C', 'D'][oIdx]}. ` : ''}
                                {opt}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-sm font-bold text-emerald-700">
                            Đáp án đúng: {q.correctAnswer}
                            {q.acceptedAnswers && q.acceptedAnswers.length > 0
                              ? ` (Chấp nhận thêm: ${q.acceptedAnswers.join(', ')})`
                              : ''}
                          </div>
                        )}

                        <p className="text-xs text-slate-600">
                          <span className="font-bold">Giải thích:</span> {q.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: ANALYTICS & CSV EXPORT */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Summary Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-bold text-slate-500">Tổng lượt làm bài</div>
              <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
                {filteredHistory.length}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-bold text-slate-500">Tỉ lệ đúng trung bình</div>
              <div className="font-display text-3xl font-extrabold text-emerald-700 tabular-nums mt-1">
                {avgAccuracy}%
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-bold text-slate-500">Câu hỏi cần lưu ý</div>
              <div className="font-display text-3xl font-extrabold text-amber-600 tabular-nums mt-1">
                {topMissedQuestions.length}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-bold text-slate-500">Ngân hàng đề hiện có</div>
              <div className="font-display text-3xl font-extrabold text-indigo-700 tabular-nums mt-1">
                {quizSets.length} bộ đề
              </div>
            </div>
          </section>

          {/* Top Most Missed Questions */}
          <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-slate-900">
                  Top câu hỏi học sinh hay làm sai nhất
                </h2>
                <p className="text-sm text-slate-500">
                  Giúp thầy/cô nhanh chóng xác định kiến thức học sinh dễ nhầm lẫn để giảng lại trên lớp.
                </p>
              </div>
            </div>

            {topMissedQuestions.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-sm text-slate-500 font-semibold">
                Chưa có dữ liệu câu làm sai. Khi học sinh bắt đầu chơi, thống kê sẽ tự động xuất hiện tại đây.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {topMissedQuestions.map((item, index) => (
                  <div key={`${item.questionId}-${index}`} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-500 mb-0.5">
                        {item.quizTitle} · Đáp án đúng: <span className="text-emerald-700">{item.correctAnswer}</span>
                      </div>
                      <p className="text-base font-bold text-slate-900">{item.questionText}</p>
                    </div>
                    <div className="w-full md:w-56 shrink-0">
                      <div className="flex items-center justify-between text-xs font-bold mb-1 tabular-nums">
                        <span className="text-rose-700">Sai {item.wrongRate}%</span>
                        <span className="text-slate-500">
                          {item.wrongAttempts}/{item.totalAttempts} lượt trả lời
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-rose-500 rounded-full"
                          style={{ width: `${item.wrongRate}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Play History Table + CSV Export */}
          <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-slate-900">
                  Bảng điểm & Lịch sử lượt chơi
                </h2>
                <p className="text-sm text-slate-500">
                  Xuất file CSV chuẩn UTF-8 BOM mở trực tiếp trên Microsoft Excel không lỗi font tiếng Việt.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={filterGrade}
                  onChange={(e) =>
                    setFilterGrade(
                      e.target.value === 'all' ? 'all' : (Number(e.target.value) as Grade),
                    )
                  }
                  className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-700"
                >
                  <option value="all">Tất cả các lớp</option>
                  <option value={3}>Lớp 3</option>
                  <option value={4}>Lớp 4</option>
                  <option value={5}>Lớp 5</option>
                </select>

                <button
                  type="button"
                  disabled={filteredHistory.length === 0}
                  onClick={() => {
                    exportScoresToCsv(filteredHistory);
                    showToast('success', 'Đã xuất bảng điểm CSV (UTF-8 BOM) thành công!');
                  }}
                  className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Xuất bảng điểm CSV / Excel</span>
                </button>

                {playHistory.length > 0 && !confirmClearHistory && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(true)}
                    className="h-10 px-3.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-sm cursor-pointer"
                  >
                    Xóa lịch sử
                  </button>
                )}
                {confirmClearHistory && (
                  <div className="flex items-center gap-2 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200">
                    <span className="text-xs font-bold text-rose-800">Xác nhận xóa hết?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearHistory();
                        setConfirmClearHistory(false);
                        showToast('success', 'Đã xóa toàn bộ lịch sử làm bài.');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Xóa ngay
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearHistory(false)}
                      className="px-2.5 py-1 rounded-lg bg-white text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="p-10 text-center text-sm font-semibold text-slate-500">
                Chưa có lượt làm bài nào được ghi nhận.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500">
                      <th className="py-3 px-5">Họ tên / Đội</th>
                      <th className="py-3 px-4">Lớp</th>
                      <th className="py-3 px-4">Bộ đề</th>
                      <th className="py-3 px-4 text-right">Điểm số</th>
                      <th className="py-3 px-4 text-right">Đúng / Tổng</th>
                      <th className="py-3 px-4 text-right">Thời gian làm</th>
                      <th className="py-3 px-5 text-right">Thời điểm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredHistory.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50">
                        <td className="py-3 px-5 font-bold text-slate-900">{rec.playerName}</td>
                        <td className="py-3 px-4 font-semibold text-slate-600 whitespace-nowrap">
                          Lớp {rec.grade}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{rec.quizTitle}</td>
                        <td className="py-3 px-4 text-right font-extrabold text-sky-700 tabular-nums">
                          {rec.score}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums">
                          {rec.correctCount}/{rec.totalQuestions}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-600 tabular-nums whitespace-nowrap">
                          {formatDuration(rec.durationSeconds)}
                        </td>
                        <td className="py-3 px-5 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatDateTime(rec.playedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: BACKUP, RESTORE & PIN SETTINGS */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Backup & Restore JSON */}
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                Sao lưu & Khôi phục dữ liệu (.JSON)
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Tải xuống toàn bộ ngân hàng đề, điểm số và cài đặt để mang sang máy tính phòng máy hoặc máy chiếu lớp học khác.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleBackupDownload}
                className="w-full h-13 px-5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <Download className="w-5 h-5" />
                <span>Sao lưu dữ liệu (Tải xuống file .JSON)</span>
              </button>

              <input
                ref={backupInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBackupUpload(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="w-full h-13 px-5 rounded-2xl border-2 border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-base flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <Upload className="w-5 h-5" />
                <span>Khôi phục dữ liệu (Tải lên file .JSON)</span>
              </button>

              <button
                type="button"
                onClick={handleRestoreSampleQuizzes}
                className="w-full h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Khôi phục 3 bộ đề mẫu Lớp 3, 4, 5 (nếu đã xóa)</span>
              </button>
            </div>
          </section>

          {/* Change Teacher PIN */}
          <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-6 h-6 text-indigo-600" />
                <span>Đổi mã PIN Góc Giáo Viên</span>
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Bảo vệ ngân hàng đề và bảng điểm để học sinh không bấm nhầm khi thao tác trên bảng tương tác.
              </p>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Mã PIN hiện tại
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="Nhập mã PIN hiện tại (mặc định 1234)"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Mã PIN mới (4 đến 8 chữ số)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="Ví dụ: 2026"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Nhập lại mã PIN mới
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  placeholder="Xác nhận lại mã PIN mới"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-bold"
                />
              </div>
              <button
                type="button"
                onClick={handlePinChange}
                className="w-full h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base cursor-pointer"
              >
                Cập nhật mã PIN
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Question Add / Edit Modal */}
      {(isAddingQuestion || editingQuestion) && (
        <QuestionEditorModal
          initialQuestion={editingQuestion}
          onSave={handleSaveQuestion}
          onClose={() => {
            setIsAddingQuestion(false);
            setEditingQuestion(null);
          }}
        />
      )}
    </main>
  );
}
