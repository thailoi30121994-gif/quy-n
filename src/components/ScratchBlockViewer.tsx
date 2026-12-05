import { Flag, Repeat, Volume2, Eye, Move, GitBranch, Calculator, Box, Compass } from 'lucide-react';
import type { ReactNode } from 'react';

interface ScratchBlockViewerProps {
  code: string;
  compact?: boolean;
}

interface BlockStyle {
  bg: string;
  text: string;
  border: string;
  label: string;
  isHat?: boolean;
  icon: ReactNode;
}

const BLOCK_STYLES: Record<string, BlockStyle> = {
  SU_KIEN: {
    bg: 'bg-[#FFBF00]',
    text: 'text-slate-950',
    border: 'border-[#D99B00]',
    label: 'Sự kiện',
    isHat: true,
    icon: <Flag className="w-4 h-4 shrink-0" />,
  },
  CHUYEN_DONG: {
    bg: 'bg-[#2563EB]',
    text: 'text-white',
    border: 'border-[#1D4ED8]',
    label: 'Chuyển động',
    icon: <Move className="w-4 h-4 shrink-0" />,
  },
  HIEN_THI: {
    bg: 'bg-[#7C3AED]',
    text: 'text-white',
    border: 'border-[#6D28D9]',
    label: 'Hiển thị',
    icon: <Eye className="w-4 h-4 shrink-0" />,
  },
  AM_THANH: {
    bg: 'bg-[#C026D3]',
    text: 'text-white',
    border: 'border-[#A21CAF]',
    label: 'Âm thanh',
    icon: <Volume2 className="w-4 h-4 shrink-0" />,
  },
  VONG_LAP: {
    bg: 'bg-[#EA580C]',
    text: 'text-white',
    border: 'border-[#C2410C]',
    label: 'Vòng lặp',
    icon: <Repeat className="w-4 h-4 shrink-0" />,
  },
  DIEU_KHIEN: {
    bg: 'bg-[#EA580C]',
    text: 'text-white',
    border: 'border-[#C2410C]',
    label: 'Điều khiển',
    icon: <GitBranch className="w-4 h-4 shrink-0" />,
  },
  CAM_BIEN: {
    bg: 'bg-[#0284C7]',
    text: 'text-white',
    border: 'border-[#0369A1]',
    label: 'Cảm biến',
    icon: <Compass className="w-4 h-4 shrink-0" />,
  },
  PHEP_TOAN: {
    bg: 'bg-[#16A34A]',
    text: 'text-white',
    border: 'border-[#15803D]',
    label: 'Phép toán',
    icon: <Calculator className="w-4 h-4 shrink-0" />,
  },
  BIEN_SO: {
    bg: 'bg-[#D97706]',
    text: 'text-white',
    border: 'border-[#B45309]',
    label: 'Biến số',
    icon: <Box className="w-4 h-4 shrink-0" />,
  },
};

const DEFAULT_STYLE: BlockStyle = {
  bg: 'bg-slate-700',
  text: 'text-white',
  border: 'border-slate-800',
  label: 'Lệnh',
  icon: <Box className="w-4 h-4 shrink-0" />,
};

interface ParsedLine {
  indentLevel: number;
  category: string;
  content: string;
}

function parseLines(code: string): ParsedLine[] {
  return code
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((rawLine) => {
      const leadingSpaces = rawLine.match(/^(\s*)/)?.[1].length ?? 0;
      const indentLevel = Math.min(3, Math.floor(leadingSpaces / 2));
      const trimmed = rawLine.trim();
      const match = trimmed.match(/^\[([A-Z_]+)\]\s*(.*)$/);
      if (match) {
        return {
          indentLevel,
          category: match[1],
          content: match[2],
        };
      }
      return {
        indentLevel,
        category: 'DEFAULT',
        content: trimmed,
      };
    });
}

export function ScratchBlockViewer({ code, compact = false }: ScratchBlockViewerProps) {
  const lines = parseLines(code);
  if (lines.length === 0) return null;

  return (
    <div
      className={`rounded-2xl bg-slate-900/95 border border-slate-700/80 ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-center justify-between mb-3 text-xs font-semibold text-slate-300">
        <span>Khối lệnh minh họa (Scratch)</span>
        <span className="text-slate-400">Đọc từ trên xuống dưới</span>
      </div>
      <div className="flex flex-col gap-1.5">
        {lines.map((line, index) => {
          const style = BLOCK_STYLES[line.category] || DEFAULT_STYLE;
          const indentClass =
            line.indentLevel === 1
              ? 'ml-6 sm:ml-8'
              : line.indentLevel === 2
                ? 'ml-12 sm:ml-16'
                : line.indentLevel >= 3
                  ? 'ml-16 sm:ml-20'
                  : '';

          return (
            <div key={index} className={`flex items-center ${indentClass}`}>
              {line.indentLevel > 0 && (
                <div
                  className="w-3 h-7 border-l-4 border-b-4 border-orange-400/70 rounded-bl-lg -ml-4 mr-2 shrink-0"
                  aria-hidden="true"
                />
              )}
              <div
                className={`scratch-block inline-flex items-center gap-2.5 border ${style.bg} ${style.text} ${style.border} ${
                  style.isHat ? 'rounded-t-3xl rounded-b-xl' : 'rounded-xl'
                } ${compact ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-base sm:text-lg'} font-bold tracking-tight`}
              >
                {style.icon}
                <span>{line.content}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
