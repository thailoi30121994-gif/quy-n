import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Save,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { Grade, Question, QuestionType, QuizSet } from '../types';
import { GDPT_TOPICS, getQuestionTypeLabel } from '../utils/helpers';
import { ScratchBlockViewer } from './ScratchBlockViewer';

interface TeacherAiGeneratorProps {
  onSaveGeneratedQuiz: (quiz: QuizSet) => void;
}

interface GeneratedDraft {
  title: string;
  description: string;
  grade: Grade;
  topic: string;
  questions: Question[];
}

export function TeacherAiGenerator({ onSaveGeneratedQuiz }: TeacherAiGeneratorProps) {
  const [grade, setGrade] = useState<Grade>(5);
  const [topic, setTopic] = useState<string>(GDPT_TOPICS[5][3]);
  const [customContent, setCustomContent] = useState('');
  const [count, setCount] = useState<number>(5);
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    'mcq',
    'true_false',
    'fill_blank',
  ]);
  const [includeScratchBlocks, setIncludeScratchBlocks] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<GeneratedDraft | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');

  const txtFileRef = useRef<HTMLInputElement | null>(null);

  const handleGradeSwitch = (g: Grade) => {
    setGrade(g);
    setTopic(GDPT_TOPICS[g][0]);
    setIncludeScratchBlocks(g >= 4);
  };

  const toggleType = (t: QuestionType) => {
    setSelectedTypes((prev) => {
      if (prev.includes(t)) {
        if (prev.length === 1) return prev; // Luôn giữ ít nhất 1 loại câu hỏi
        return prev.filter((item) => item !== t);
      }
      return [...prev, t];
    });
  };

  const handleTxtUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '').trim();
      setCustomContent(content);
      setUploadedFileName(file.name);
      setError('');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleGenerate = async () => {
    setError('');
    setLoading(true);
    setDraft(null);
    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade,
          topic,
          customContent,
          count,
          questionTypes: selectedTypes,
          includeScratchBlocks,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Không thể tạo bộ đề bằng AI lúc này.');
      }
      setDraft({
        title: data.title,
        description: data.description,
        grade: data.grade,
        topic: data.topic,
        questions: data.questions,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi gọi Gemini AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = () => {
    if (!draft) return;
    const newQuiz: QuizSet = {
      id: `ai-quiz-${Date.now()}`,
      title: draft.title.trim() || `Bộ đề AI Lớp ${draft.grade}`,
      description: draft.description.trim(),
      grade: draft.grade,
      topic: draft.topic,
      questions: draft.questions,
      createdAt: new Date().toISOString(),
    };
    onSaveGeneratedQuiz(newQuiz);
    setDraft(null);
  };

  return (
    <div className="space-y-6">
      {/* Configuration Form */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            Tạo bộ đề tự động bằng Gemini AI
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            AI tự động biên soạn câu hỏi chuẩn chương trình Tin học GDPT 2018 kèm lời giải thích thân thiện và khối lệnh Scratch.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left column settings */}
          <div className="lg:col-span-7 space-y-5">
            {/* Grade selection */}
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-2">
                1. Chọn Khối lớp
              </label>
              <div className="grid grid-cols-3 gap-3">
                {([3, 4, 5] as Grade[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleGradeSwitch(g)}
                    className={`h-11 rounded-xl border-2 font-bold text-sm cursor-pointer transition-colors ${
                      grade === g
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Tin học Lớp {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic selection */}
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-2">
                2. Chủ đề GDPT 2018 (hoặc tự nhập chủ đề riêng)
              </label>
              <select
                value={GDPT_TOPICS[grade].includes(topic) ? topic : '__custom'}
                onChange={(e) => {
                  if (e.target.value !== '__custom') {
                    setTopic(e.target.value);
                  }
                }}
                className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 mb-2.5 focus:border-indigo-500 focus:outline-none"
              >
                {GDPT_TOPICS[grade].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
                <option value="__custom">Chủ đề tùy chỉnh bên dưới...</option>
              </select>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Nhập tên chủ đề hoặc tên bài học cụ thể..."
                className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* Custom Lesson Text / TXT Upload */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-sm font-bold text-slate-800">
                  3. Dán nội dung bài học hoặc tải file .txt (tùy chọn)
                </label>
                <div>
                  <input
                    ref={txtFileRef}
                    type="file"
                    accept=".txt,text/plain"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleTxtUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => txtFileRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Tải file .txt
                  </button>
                </div>
              </div>
              {uploadedFileName && (
                <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 mb-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Đã nạp tệp: {uploadedFileName}
                </div>
              )}
              <textarea
                rows={4}
                value={customContent}
                onChange={(e) => setCustomContent(e.target.value)}
                placeholder="Dán đoạn kiến thức sách giáo khoa, đề cương ôn tập hoặc ghi chú bài giảng của thầy/cô để AI bám sát 100%..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Right column settings */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5 bg-slate-50 rounded-2xl border border-slate-200 p-5">
            <div className="space-y-5">
              {/* Count */}
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2">
                  4. Số lượng câu hỏi
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 15, 20].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCount(num)}
                      className={`h-11 rounded-xl border-2 font-extrabold text-base tabular-nums cursor-pointer transition-colors ${
                        count === num
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question formats */}
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2">
                  5. Dạng câu hỏi muốn tạo
                </label>
                <div className="space-y-2">
                  {(
                    [
                      { id: 'mcq', label: 'Trắc nghiệm 4 đáp án (A, B, C, D)' },
                      { id: 'true_false', label: 'Câu hỏi Đúng / Sai' },
                      { id: 'fill_blank', label: 'Câu hỏi Điền khuyết từ ngắn' },
                    ] as const
                  ).map((item) => {
                    const checked = selectedTypes.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-white border-indigo-400 text-slate-900'
                            : 'bg-slate-100/60 border-slate-200 text-slate-500'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleType(item.id)}
                          className="w-4 h-4 accent-indigo-600 rounded"
                        />
                        <span className="text-sm font-bold">{item.label}</span>
                      </label>
                    );
                  })}

                  <label className="flex items-center gap-3 p-3 rounded-xl border border-amber-200 bg-amber-50/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeScratchBlocks}
                      onChange={(e) => setIncludeScratchBlocks(e.target.checked)}
                      className="w-4 h-4 accent-amber-600 rounded"
                    />
                    <span className="text-sm font-bold text-amber-950">
                      Tạo kèm khối lệnh Scratch minh họa
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="btn-3d w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-display text-xl font-extrabold shadow-[0_4px_0_#312E81] active:shadow-none flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>AI đang biên soạn {count} câu hỏi...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Tạo bộ đề ngay với AI</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm font-semibold">{error}</div>
          </div>
        )}
      </section>

      {/* Preview & Save Draft */}
      {draft && (
        <section className="bg-white rounded-3xl border-2 border-emerald-300 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex-1 min-w-[260px]">
              <div className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                AI đã biên soạn xong {draft.questions.length} câu hỏi · Lớp {draft.grade}
              </div>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="font-display text-2xl font-extrabold text-slate-900 w-full border-b border-dashed border-slate-300 focus:border-emerald-600 focus:outline-none pb-1"
              />
              <input
                type="text"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="text-sm text-slate-600 w-full mt-1 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="btn-3d h-13 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display text-xl font-extrabold shadow-[0_4px_0_#065F46] flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-5 h-5" />
              <span>Lưu vào Ngân hàng đề</span>
            </button>
          </div>

          <div className="space-y-4">
            {draft.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500">
                  <span>
                    Câu {idx + 1} · {getQuestionTypeLabel(q.type)}
                  </span>
                  <span className="text-emerald-700">Đáp án đúng: {q.correctAnswer}</span>
                </div>
                <p className="text-base font-bold text-slate-900">{q.question}</p>
                {q.codeSnippet && <ScratchBlockViewer code={q.codeSnippet} compact />}
                {q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    {q.options.map((opt, optIdx) => (
                      <div
                        key={optIdx}
                        className={`px-3 py-2 rounded-xl border ${
                          opt === q.correctAnswer
                            ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-900'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {q.type === 'mcq' ? `${['A', 'B', 'C', 'D'][optIdx]}. ` : ''}
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-xs text-slate-600">Giải thích: {q.explanation}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
