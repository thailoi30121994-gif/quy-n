import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '4mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface GenerateQuizBody {
  grade: 3 | 4 | 5;
  topic: string;
  customContent?: string;
  count: number;
  questionTypes: Array<'mcq' | 'true_false' | 'fill_blank'>;
  includeScratchBlocks?: boolean;
}

interface RawAiQuestion {
  type: 'mcq' | 'true_false' | 'fill_blank';
  question: string;
  options: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
  codeSnippet?: string;
}

interface RawAiQuizResponse {
  title: string;
  description: string;
  questions: RawAiQuestion[];
}

const QUIZ_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Tên bộ đề ôn tập ngắn gọn, sinh động bằng tiếng Việt cho học sinh tiểu học.',
    },
    description: {
      type: Type.STRING,
      description: 'Mô tả ngắn 1 câu về nội dung kiến thức của bộ đề.',
    },
    questions: {
      type: Type.ARRAY,
      description: 'Danh sách các câu hỏi ôn tập Tin học tiểu học.',
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            description: 'Loại câu hỏi: chỉ dùng một trong 3 giá trị "mcq", "true_false", "fill_blank".',
          },
          question: {
            type: Type.STRING,
            description: 'Nội dung câu hỏi rõ ràng bằng tiếng Việt. Nếu là fill_blank, phải chứa ký hiệu ___ ở vị trí cần điền.',
          },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Nếu type là "mcq" phải có đúng 4 phương án ngắn gọn (không ghi tiền tố A. B. C. D.). Nếu "true_false" là ["Đúng", "Sai"]. Nếu "fill_blank" là mảng rỗng [].',
          },
          correctAnswer: {
            type: Type.STRING,
            description: 'Đáp án đúng. Với "mcq": trùng khớp hoàn toàn 1 phần tử trong options. Với "true_false": "Đúng" hoặc "Sai". Với "fill_blank": từ hoặc cụm từ ngắn gọn (1-3 từ).',
          },
          acceptedAnswers: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Các cách viết khác vẫn được tính đúng cho câu "fill_blank" (có thể để mảng rỗng []).',
          },
          explanation: {
            type: Type.STRING,
            description: 'Lời giải thích thân thiện, dễ hiểu trong 1-2 câu cho học sinh tiểu học.',
          },
          codeSnippet: {
            type: Type.STRING,
            description: 'Khối lệnh Scratch minh họa (nếu câu hỏi cần khối lệnh, nếu không để chuỗi rỗng ""). Định dạng mỗi dòng: [NHOM] Nội dung lệnh. Các nhóm hợp lệ: SU_KIEN, CHUYEN_DONG, HIEN_THI, AM_THANH, DIEU_KHIEN, VONG_LAP, CAM_BIEN, PHEP_TOAN, BIEN_SO. Thụt lề 2 dấu cách cho lệnh nằm bên trong vòng lặp hoặc điều kiện.',
          },
        },
        required: ['type', 'question', 'options', 'correctAnswer', 'explanation'],
      },
    },
  },
  required: ['title', 'description', 'questions'],
};

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const isRetryable = !status || status >= 500 || status === 429;
      if (attempt < maxRetries && isRetryable) {
        const delayMs = 700 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function normalizeQuestions(
  rawQuestions: RawAiQuestion[],
  allowedTypes: Array<'mcq' | 'true_false' | 'fill_blank'>,
) {
  const safeAllowed = allowedTypes.length > 0 ? allowedTypes : (['mcq'] as const);
  return rawQuestions
    .filter((q) => q && typeof q.question === 'string' && q.question.trim().length > 0)
    .map((q, idx) => {
      let type: 'mcq' | 'true_false' | 'fill_blank' =
        q.type === 'mcq' || q.type === 'true_false' || q.type === 'fill_blank'
          ? q.type
          : safeAllowed[0];

      const cleanQuestion = q.question.trim();
      const explanation = (q.explanation || 'Cùng ghi nhớ kiến thức Tin học thú vị này nhé!').trim();
      const codeSnippet = typeof q.codeSnippet === 'string' && q.codeSnippet.trim() ? q.codeSnippet.trim() : undefined;

      if (type === 'true_false') {
        const lower = (q.correctAnswer || '').trim().toLowerCase();
        const isTrue = lower === 'đúng' || lower === 'dung' || lower === 'true';
        return {
          id: `ai-q-${Date.now()}-${idx}`,
          type: 'true_false' as const,
          question: cleanQuestion,
          options: ['Đúng', 'Sai'],
          correctAnswer: isTrue ? 'Đúng' : 'Sai',
          explanation,
          codeSnippet,
        };
      }

      if (type === 'fill_blank') {
        const answer = (q.correctAnswer || '').trim();
        if (!answer) {
          type = 'mcq';
        } else {
          const questionWithBlank = cleanQuestion.includes('___')
            ? cleanQuestion
            : `${cleanQuestion} (Điền từ còn thiếu: ___)`;
          const accepted = Array.isArray(q.acceptedAnswers)
            ? q.acceptedAnswers.map((a) => String(a).trim()).filter(Boolean)
            : [];
          return {
            id: `ai-q-${Date.now()}-${idx}`,
            type: 'fill_blank' as const,
            question: questionWithBlank,
            options: [],
            correctAnswer: answer,
            acceptedAnswers: accepted,
            explanation,
            codeSnippet,
          };
        }
      }

      // Default: MCQ
      const rawOpts = Array.isArray(q.options)
        ? q.options
            .map((opt) => String(opt).replace(/^[A-Da-d][.)]\s*/, '').trim())
            .filter(Boolean)
        : [];
      const uniqueOpts = Array.from(new Set(rawOpts));
      while (uniqueOpts.length < 4) {
        uniqueOpts.push(`Phương án ${uniqueOpts.length + 1}`);
      }
      const options = uniqueOpts.slice(0, 4);
      let correctAnswer = (q.correctAnswer || '').replace(/^[A-Da-d][.)]\s*/, '').trim();
      if (!options.includes(correctAnswer)) {
        const match = options.find((opt) => opt.toLowerCase() === correctAnswer.toLowerCase());
        correctAnswer = match ?? options[0];
      }

      return {
        id: `ai-q-${Date.now()}-${idx}`,
        type: 'mcq' as const,
        question: cleanQuestion,
        options,
        correctAnswer,
        explanation,
        codeSnippet,
      };
    });
}

app.post('/api/generate-quiz', async (req, res) => {
  try {
    const body = req.body as GenerateQuizBody;
    const grade = Number(body.grade);
    const count = Math.min(20, Math.max(3, Number(body.count) || 5));
    const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const customContent = typeof body.customContent === 'string' ? body.customContent.trim() : '';
    const questionTypes: Array<'mcq' | 'true_false' | 'fill_blank'> =
      Array.isArray(body.questionTypes) && body.questionTypes.length > 0
        ? body.questionTypes.filter(
            (t): t is 'mcq' | 'true_false' | 'fill_blank' =>
              t === 'mcq' || t === 'true_false' || t === 'fill_blank',
          )
        : ['mcq'];
    const includeScratchBlocks = Boolean(body.includeScratchBlocks);

    if (![3, 4, 5].includes(grade)) {
      res.status(400).json({ error: 'Khối lớp không hợp lệ. Vui lòng chọn Lớp 3, 4 hoặc 5.' });
      return;
    }

    if (!topic && !customContent) {
      res.status(400).json({ error: 'Vui lòng chọn chủ đề hoặc dán nội dung bài học.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }

    const typeLabels: Record<string, string> = {
      mcq: 'Trắc nghiệm 4 đáp án (type: "mcq")',
      true_false: 'Đúng / Sai (type: "true_false")',
      fill_blank: 'Điền khuyết từ ngắn (type: "fill_blank", câu hỏi có chỗ trống ___)',
    };

    const allowedListText = questionTypes.map((t) => typeLabels[t]).join(', ');

    const prompt = `Bạn là giáo viên môn Tin học Tiểu học xuất sắc tại Việt Nam, giảng dạy theo Chương trình Giáo dục Phổ thông 2018 (GDPT 2018).
Hãy tạo một bộ đề ôn tập gồm đúng ${count} câu hỏi cho học sinh Lớp ${grade}.

Thông tin yêu cầu:
- Chủ đề chính: ${topic || 'Theo tài liệu giáo viên cung cấp'}
${customContent ? `- Nội dung bài học / tài liệu giáo viên cung cấp:\n"""\n${customContent.slice(0, 6000)}\n"""` : ''}
- Các dạng câu hỏi được phép sử dụng (hãy phân bổ đều và đa dạng trong các dạng này): ${allowedListText}.
- Yêu cầu khối lệnh Scratch minh họa: ${
      includeScratchBlocks
        ? 'CÓ — hãy tạo ít nhất 2 câu hỏi có kèm khối lệnh Scratch minh họa trực quan trong trường codeSnippet (sử dụng đúng định dạng [NHOM] Nội dung lệnh, ví dụ: [SU_KIEN] Khi bấm vào lá cờ xanh, [VONG_LAP] Lặp lại 4 lần, thụt lề 2 dấu cách cho lệnh con).'
        : 'KHÔNG bắt buộc — chỉ thêm codeSnippet nếu chủ đề liên quan trực tiếp đến Scratch, còn lại để chuỗi rỗng "".'
    }

Quy tắc sư phạm quan trọng:
1. Ngôn ngữ hoàn toàn bằng tiếng Việt trong sáng, gần gũi, dễ hiểu với học sinh lớp ${grade}, câu hỏi ngắn gọn để hiển thị rõ trên máy chiếu lớp học.
2. Không thêm tiền tố "A.", "B.", "C.", "D." vào nội dung các phương án trong mảng options.
3. Với dạng "fill_blank": chỗ trống phải ghi rõ bằng "___", đáp án đúng chỉ nên dài 1-2 từ hoặc 1 phím/từ khóa quen thuộc (ví dụ: "Enter", "Chuột", "Word", "Shift", "4"), và bổ sung các cách viết hợp lệ vào acceptedAnswers nếu có.
4. Lời giải thích (explanation) ngắn gọn 1-2 câu, tích cực, khích lệ học sinh tiểu học.
5. Kiến thức chính xác tuyệt đối theo sách giáo khoa Tin học lớp ${grade} GDPT 2018.`;

    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: QUIZ_SCHEMA,
          systemInstruction:
            'Bạn là trợ lý chuyên môn Tin học Tiểu học GDPT 2018 Việt Nam. Luôn trả về JSON đúng cấu trúc yêu cầu, chính xác về mặt sư phạm và dễ đọc trên màn hình lớn.',
        },
      }),
    );

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini không trả về dữ liệu. Vui lòng thử lại.' });
      return;
    }

    const parsed = JSON.parse(rawText) as RawAiQuizResponse;
    const questions = normalizeQuestions(parsed.questions || [], questionTypes);

    if (questions.length === 0) {
      res.status(502).json({ error: 'Không thể tạo câu hỏi hợp lệ từ nội dung này. Vui lòng thử lại.' });
      return;
    }

    res.json({
      title: parsed.title?.trim() || `Ôn tập Tin học Lớp ${grade}: ${topic || 'Bài học mới'}`,
      description:
        parsed.description?.trim() ||
        `Bộ ${questions.length} câu hỏi ôn tập Tin học Lớp ${grade} được tạo bởi AI.`,
      grade,
      topic: topic || 'Tài liệu tùy chỉnh',
      questions,
    });
  } catch (err: unknown) {
    console.error('Gemini quiz generation error:', err);
    const status = (err as { status?: number })?.status;
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';

    if (status === 403 || status === 401 || message.includes('API_KEY')) {
      res.status(403).json({
        error: 'Khóa Gemini API chưa hợp lệ hoặc bị từ chối quyền. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }
    if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Hệ thống AI đang tạm hết lượt truy cập (giới hạn tốc độ). Thầy/cô vui lòng đợi vài giây rồi thử lại.',
      });
      return;
    }
    res.status(500).json({
      error: `Không thể tạo bộ đề tự động lúc này: ${message}`,
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tin Hoc Vui server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
