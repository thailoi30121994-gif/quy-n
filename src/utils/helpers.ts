import type { AppBackupData, Grade, PlayRecord, Question } from '../types';

export const PRAISE_MESSAGES = [
  'Tuyệt vời quá!',
  'Xuất sắc luôn!',
  'Siêu sao Tin học!',
  'Chính xác 100%!',
  'Thông minh quá đi!',
  'Hoan hô! Đúng rồi!',
  'Quá nhanh, quá giỏi!',
  'Đỉnh cao luôn bạn ơi!',
];

export const ENCOURAGE_MESSAGES = [
  'Gần đúng rồi! Cùng xem lời giải nhé!',
  'Không sao đâu, nhớ thêm một kiến thức mới nhé!',
  'Cố lên nào, câu sau chắc chắn làm được!',
  'Mỗi lần sai là một lần giỏi hơn đấy!',
];

export const GDPT_TOPICS: Record<Grade, string[]> = {
  3: [
    'Máy tính và em (Các bộ phận của máy tính)',
    'Bàn phím và luyện gõ 10 ngón cơ bản',
    'Thông tin và quyết định',
    'Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin',
    'Làm quen với Internet và xem tin tức, giải trí',
    'Sắp xếp, phân loại và giải quyết vấn đề từng bước',
  ],
  4: [
    'Phần cứng và phần mềm máy tính',
    'Lợi ích của việc gõ bàn phím đúng cách',
    'Tìm kiếm thông tin trên Internet & An toàn thông tin',
    'Soạn thảo văn bản với Microsoft Word',
    'Tạo bài trình chiếu với PowerPoint',
    'Làm quen với lập trình trực quan Scratch',
  ],
  5: [
    'Máy tính và những người bạn (Ứng dụng máy tính)',
    'Tìm kiếm thông tin trên Website & Bản quyền nội dung số',
    'Soạn thảo văn bản nâng cao (Chèn bảng, hình ảnh, định dạng)',
    'Lập trình Scratch: Cấu trúc tuần tự và vòng lặp',
    'Lập trình Scratch: Cấu trúc rẽ nhánh (Nếu... thì...)',
    'Lập trình Scratch: Biến số, biểu thức và tạo trò chơi đơn giản',
  ],
};

export function normalizeText(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function checkQuestionAnswer(question: Question, studentInput: string): boolean {
  const normalizedInput = normalizeText(studentInput);
  if (!normalizedInput) return false;

  if (question.type === 'fill_blank') {
    const validSet = [question.correctAnswer, ...(question.acceptedAnswers || [])]
      .map(normalizeText)
      .filter(Boolean);
    return validSet.includes(normalizedInput);
  }

  return normalizeText(question.correctAnswer) === normalizedInput;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} giây`;
  return `${mins} phút ${secs < 10 ? '0' : ''}${secs} giây`;
}

export function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function getQuestionTypeLabel(type: Question['type']): string {
  switch (type) {
    case 'mcq':
      return 'Trắc nghiệm 4 đáp án';
    case 'true_false':
      return 'Đúng / Sai';
    case 'fill_blank':
      return 'Điền khuyết';
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportScoresToCsv(records: PlayRecord[]) {
  const headers = [
    'STT',
    'Họ tên / Tên đội',
    'Lớp',
    'Bộ đề ôn tập',
    'Điểm số',
    'Số câu đúng',
    'Tổng số câu',
    'Tỉ lệ đúng (%)',
    'Chuỗi đúng tối đa',
    'Thời gian làm bài',
    'Thời điểm hoàn thành',
  ];

  const rows = records.map((rec, index) => {
    const pct = rec.totalQuestions > 0 ? Math.round((rec.correctCount / rec.totalQuestions) * 100) : 0;
    return [
      index + 1,
      rec.playerName,
      `Lớp ${rec.grade}`,
      rec.quizTitle,
      rec.score,
      rec.correctCount,
      rec.totalQuestions,
      `${pct}%`,
      rec.maxStreak,
      formatDuration(rec.durationSeconds),
      formatDateTime(rec.playedAt),
    ].map(escapeCsvCell);
  });

  const csvBody = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  // Bắt buộc thêm ký tự UTF-8 BOM (\uFEFF) để Microsoft Excel mở không lỗi font tiếng Việt
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `bang-diem-tin-hoc-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportBackupJson(data: AppBackupData) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `sao-luu-tin-hoc-vui-${today}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
