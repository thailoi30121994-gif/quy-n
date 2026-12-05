import { Delete, Lock, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface PinModalProps {
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function PinModal({ expectedPin, onSuccess, onClose }: PinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (value: string) => {
    if (value === expectedPin) {
      setError('');
      onSuccess();
    } else {
      setError('Mã PIN chưa đúng. Thầy/cô vui lòng nhập lại!');
      setPin('');
    }
  };

  const appendDigit = (digit: string) => {
    if (pin.length >= 8) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === expectedPin.length) {
      setTimeout(() => handleSubmit(next), 90);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && pin.length > 0) {
        handleSubmit(pin);
      } else if (/^\d$/.test(e.key)) {
        appendDigit(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-dialog-title"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl w-full max-w-sm p-6 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-5">
          <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto mb-3">
            <Lock className="w-7 h-7" />
          </div>
          <h2 id="pin-dialog-title" className="font-display text-2xl font-extrabold text-slate-900">
            Mở khóa Góc Giáo Viên
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Nhập mã PIN để quản lý đề thi và thống kê
            {expectedPin === '1234' ? ' (Mặc định: 1234)' : ''}
          </p>
        </div>

        {/* PIN Display Dots */}
        <div className="flex items-center justify-center gap-3 mb-4 h-12">
          {Array.from({ length: Math.max(4, expectedPin.length) }).map((_, i) => (
            <div
              key={i}
              className={`w-11 h-12 rounded-xl border-2 flex items-center justify-center text-2xl font-extrabold ${
                i < pin.length
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-slate-50 text-slate-300'
              }`}
            >
              {i < pin.length ? '●' : ''}
            </div>
          ))}
        </div>

        {error && (
          <p className="text-center text-sm font-bold text-rose-600 mb-4">{error}</p>
        )}

        {/* Touch-friendly Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => appendDigit(digit)}
              className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 active:bg-indigo-100 text-slate-900 font-display text-2xl font-extrabold cursor-pointer transition-colors"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPin('')}
            className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-bold cursor-pointer"
          >
            Xóa hết
          </button>
          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 active:bg-indigo-100 text-slate-900 font-display text-2xl font-extrabold cursor-pointer transition-colors"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setPin((prev) => prev.slice(0, -1))}
            aria-label="Xóa một số"
            className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleSubmit(pin)}
          disabled={pin.length === 0}
          className="w-full h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShieldCheck className="w-5 h-5" />
          <span>Xác nhận mở khóa</span>
        </button>
      </div>
    </div>
  );
}
