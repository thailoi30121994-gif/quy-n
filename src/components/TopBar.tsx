import { Maximize2, Minimize2, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { MASCOT_IMAGE } from '../data/sampleQuizzes';
import type { AppView } from '../types';

interface TopBarProps {
  currentView: AppView;
  soundEnabled: boolean;
  isFullscreen: boolean;
  wrongCount: number;
  onNavigate: (view: AppView) => void;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onOpenTeacher: () => void;
}

export function TopBar({
  currentView,
  soundEnabled,
  isFullscreen,
  wrongCount,
  onNavigate,
  onToggleSound,
  onToggleFullscreen,
  onOpenTeacher,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-xl py-1"
        >
          <img
            src={MASCOT_IMAGE}
            alt="Tin Học Vui"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-xl object-cover border border-sky-200 bg-sky-50 shrink-0"
          />
          <span className="font-display text-2xl font-extrabold tracking-tight text-sky-700">
            Tin Học Vui
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation */}
        <nav className="hidden md:flex items-center gap-6 text-[15px] font-semibold">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
              currentView === 'home' || currentView === 'play' || currentView === 'summary'
                ? 'border-sky-600 text-sky-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Vào chơi
          </button>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
              currentView === 'leaderboard'
                ? 'border-sky-600 text-sky-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Bảng xếp hạng
          </button>
          {wrongCount > 0 && (
            <span className="text-sm font-semibold text-amber-700 whitespace-nowrap shrink-0">
              Cần ôn: {wrongCount} câu sai
            </span>
          )}
        </nav>

        {/* Zone 3: Classroom controls & Teacher Corner */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className={`h-10 px-3 rounded-xl border font-semibold text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              soundEnabled
                ? 'bg-sky-50 border-sky-200 text-sky-800 hover:bg-sky-100'
                : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden lg:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt tiếng'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Bật toàn màn hình máy chiếu'}
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Bật toàn màn hình'}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 font-semibold text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden lg:inline">
              {isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenTeacher}
            className={`h-10 px-4 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'teacher'
                ? 'bg-indigo-700 text-white shadow-sm'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Góc Giáo Viên</span>
          </button>
        </div>
      </div>
    </header>
  );
}
