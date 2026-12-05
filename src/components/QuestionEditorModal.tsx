import { Code2, Image as ImageIcon, Save, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Question, QuestionType } from '../types';
import { ScratchBlockViewer } from './ScratchBlockViewer';

interface QuestionEditorModalProps {
  initialQuestion?: Question | null;
  onSave: (question: Question) => void;
  onClose: () => void;
}

const SCRATCH_TEMPLATES = [
  { label: '+ Sự kiện', line: '[SU_KIEN] Khi bấm vào lá cờ xanh' },
  { label: '+ Vòng lặp', line: '[VONG_LAP] Lặp lại 4 lần' },
  { label: '+ Chuyển động', line: '  [CHUYEN_DONG] Di chuyển 50 bước' },
  { label: '+ Hiển thị', line: '[HIEN_THI] Nói "Xin chào!" trong 2 giây' },
  { label: '+ Điều khiển', line: '[DIEU_KHIEN] Nếu <đang chạm cạnh?> thì' },
];

export function QuestionEditorModal({
  initialQuestion,
  onSave,
  onClose,
}: QuestionEditorModalProps) {
  const [type, setType] = useState<QuestionType>(initialQuestion?.type || 'mcq');
  const [questionText, setQuestionText] = useState(initialQuestion?.question || '');
  const [options, setOptions] = useState<string[]>(() => {
    if (initialQuestion?.type === 'mcq' && initialQuestion.options.length === 4) {
      return [...initialQuestion.options];
    }
    return ['', '', '', ''];
  });
  const [mcqCorrectIdx, setMcqCorrectIdx] = useState<number>(() => {
    if (initialQuestion?.type === 'mcq') {
      const idx = initialQuestion.options.indexOf(initialQuestion.correctAnswer);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });
  const [tfCorrect, setTfCorrect] = useState<'Đúng' | 'Sai'>(
    initialQuestion?.type === 'true_false' && initialQuestion.correctAnswer === 'Sai'
      ? 'Sai'
      : 'Đúng',
  );
  const [fillAnswer, setFillAnswer] = useState(
    initialQuestion?.type === 'fill_blank' ? initialQuestion.correctAnswer : '',
  );
  const [acceptedRaw, setAcceptedRaw] = useState(
    initialQuestion?.acceptedAnswers?.join(', ') || '',
  );
  const [explanation, setExplanation] = useState(initialQuestion?.explanation || '');
  const [imageUrl, setImageUrl] = useState(initialQuestion?.imageUrl || '');
  const [codeSnippet, setCodeSnippet] = useState(initialQuestion?.codeSnippet || '');
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp hình ảnh hợp lệ (.png, .jpg, .webp).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Nén ảnh kích thước tối đa 800px để lưu nhẹ trong localStorage
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          setImageUrl(canvas.toDataURL('image/jpeg', 0.82));
          setError('');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    const trimmedQ = questionText.trim();
    if (!trimmedQ) {
      setError('Vui lòng nhập nội dung câu hỏi.');
      return;
    }

    const base = {
      id: initialQuestion?.id || `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      question: trimmedQ,
      explanation: explanation.trim() || 'Cùng ghi nhớ kiến thức Tin học này nhé!',
      imageUrl: imageUrl.trim() || undefined,
      codeSnippet: codeSnippet.trim() || undefined,
    };

    if (type === 'mcq') {
      const cleaned = options.map((o) => o.trim());
      if (cleaned.some((o) => !o)) {
        setError('Vui lòng nhập đầy đủ cả 4 phương án A, B, C, D.');
        return;
      }
      onSave({
        ...base,
        type: 'mcq',
        options: cleaned,
        correctAnswer: cleaned[mcqCorrectIdx] || cleaned[0],
      });
      return;
    }

    if (type === 'true_false') {
      onSave({
        ...base,
        type: 'true_false',
        options: ['Đúng', 'Sai'],
        correctAnswer: tfCorrect,
      });
      return;
    }

    const cleanedFill = fillAnswer.trim();
    if (!cleanedFill) {
      setError('Vui lòng nhập đáp án đúng cho câu điền khuyết.');
      return;
    }
    const finalQuestion = trimmedQ.includes('___') ? trimmedQ : `${trimmedQ} ___`;
    const accepted = acceptedRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      ...base,
      question: finalQuestion,
      type: 'fill_blank',
      options: [],
      correctAnswer: cleanedFill,
      acceptedAnswers: accepted,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl w-full max-w-3xl my-8 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <h2 className="font-display text-2xl font-extrabold text-slate-900">
            {initialQuestion ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">
              {error}
            </div>
          )}

          {/* Question Type */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Dạng câu hỏi</label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'mcq', label: '4 đáp án (A, B, C, D)' },
                  { id: 'true_false', label: 'Đúng / Sai' },
                  { id: 'fill_blank', label: 'Điền khuyết' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id)}
                  className={`py-2.5 px-3 rounded-xl border-2 text-sm font-bold transition-colors cursor-pointer ${
                    type === item.id
                      ? 'border-sky-600 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Question Content */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Nội dung câu hỏi
              {type === 'fill_blank' && (
                <span className="font-normal text-slate-500">
                  {' '}
                  (dùng dấu ___ cho vị trí chỗ trống)
                </span>
              )}
            </label>
            <textarea
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder={
                type === 'fill_blank'
                  ? 'Ví dụ: Để xuống dòng trong Word, em nhấn phím ___.'
                  : 'Nhập nội dung câu hỏi rõ ràng cho học sinh tiểu học...'
              }
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-medium text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          {/* Type-specific answers */}
          {type === 'mcq' && (
            <div className="space-y-2.5">
              <label className="block text-sm font-bold text-slate-700">
                4 Phương án trả lời (chọn chấm tròn để đánh dấu đáp án đúng)
              </label>
              {['A', 'B', 'C', 'D'].map((letter, idx) => (
                <div key={letter} className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMcqCorrectIdx(idx)}
                    className={`w-10 h-10 rounded-xl font-extrabold text-sm shrink-0 border-2 cursor-pointer transition-colors ${
                      mcqCorrectIdx === idx
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                    }`}
                    title="Chọn làm đáp án đúng"
                  >
                    {letter}
                  </button>
                  <input
                    type="text"
                    value={options[idx] || ''}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = e.target.value;
                      setOptions(next);
                    }}
                    placeholder={`Nội dung đáp án ${letter}...`}
                    className="flex-1 h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          {type === 'true_false' && (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Đáp án đúng</label>
              <div className="grid grid-cols-2 gap-3">
                {(['Đúng', 'Sai'] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTfCorrect(val)}
                    className={`h-12 rounded-xl border-2 font-extrabold text-base cursor-pointer ${
                      tfCorrect === val
                        ? val === 'Đúng'
                          ? 'bg-emerald-600 border-emerald-700 text-white'
                          : 'bg-rose-600 border-rose-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          )}

          {type === 'fill_blank' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Đáp án chính xác
                </label>
                <input
                  type="text"
                  value={fillAnswer}
                  onChange={(e) => setFillAnswer(e.target.value)}
                  placeholder="Ví dụ: Enter"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm font-bold text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Đáp án chấp nhận thêm (cách nhau dấu phẩy)
                </label>
                <input
                  type="text"
                  value={acceptedRaw}
                  onChange={(e) => setAcceptedRaw(e.target.value)}
                  placeholder="Ví dụ: phím enter, nút enter"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Image Attachment */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-600" />
                Hình ảnh minh họa (tùy chọn)
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Tải ảnh từ máy
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa ảnh
                  </button>
                )}
              </div>
            </div>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Hoặc dán đường dẫn URL hình ảnh vào đây..."
              className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-mono text-slate-700 focus:border-sky-500 focus:outline-none"
            />
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Xem trước minh họa"
                referrerPolicy="no-referrer"
                className="max-h-40 rounded-xl border border-slate-200 object-contain bg-white"
              />
            )}
          </div>

          {/* Scratch Block / Code Snippet */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-violet-600" />
                Khối lệnh Scratch / Đoạn mã minh họa (tùy chọn)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SCRATCH_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() =>
                      setCodeSnippet((prev) => (prev ? `${prev}\n${tpl.line}` : tpl.line))
                    }
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-violet-50 hover:border-violet-300 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder={'[SU_KIEN] Khi bấm vào lá cờ xanh\n[VONG_LAP] Lặp lại 4 lần\n  [CHUYEN_DONG] Di chuyển 50 bước'}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-mono text-slate-800 focus:border-sky-500 focus:outline-none"
            />
            {codeSnippet.trim() && <ScratchBlockViewer code={codeSnippet} compact />}
          </div>

          {/* Explanation */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Lời giải thích thân thiện cho học sinh
            </label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Giải thích ngắn gọn, dễ hiểu vì sao đáp án này đúng..."
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-11 px-6 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu câu hỏi</span>
          </button>
        </div>
      </div>
    </div>
  );
}
