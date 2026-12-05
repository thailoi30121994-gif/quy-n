import { useCallback, useEffect, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { LeaderboardView } from './components/LeaderboardView';
import { PinModal } from './components/PinModal';
import { QuizPlayer } from './components/QuizPlayer';
import { SummaryScreen } from './components/SummaryScreen';
import { TeacherDashboard } from './components/TeacherDashboard';
import { TopBar } from './components/TopBar';
import type {
  AppBackupData,
  AppView,
  Grade,
  PlayRecord,
  Question,
  QuestionAttempt,
  QuizSet,
  WrongQuestionItem,
} from './types';
import { playClickSound } from './utils/sound';
import {
  loadPlayHistory,
  loadQuizSets,
  loadSoundEnabled,
  loadTeacherPin,
  loadWrongBank,
  savePlayHistory,
  saveQuizSets,
  saveSoundEnabled,
  saveTeacherPin,
  saveWrongBank,
} from './utils/storage';

interface ActiveSession {
  playerName: string;
  grade: Grade;
  quizId: string;
  quizTitle: string;
  questions: Question[];
  isReviewMode: boolean;
}

interface LastSummary {
  playerName: string;
  grade: Grade;
  quizId: string;
  quizTitle: string;
  isReviewMode: boolean;
  score: number;
  correctCount: number;
  totalQuestions: number;
  maxStreak: number;
  durationSeconds: number;
  attempts: QuestionAttempt[];
}

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [quizSets, setQuizSets] = useState<QuizSet[]>(() => loadQuizSets());
  const [playHistory, setPlayHistory] = useState<PlayRecord[]>(() => loadPlayHistory());
  const [wrongBank, setWrongBank] = useState<WrongQuestionItem[]>(() => loadWrongBank());
  const [teacherPin, setTeacherPin] = useState<string>(() => loadTeacherPin());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [lastPlayerName, setLastPlayerName] = useState('');
  const [lastGrade, setLastGrade] = useState<Grade>(3);

  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [lastSummary, setLastSummary] = useState<LastSummary | null>(null);

  const [showPinModal, setShowPinModal] = useState(false);
  const [teacherUnlocked, setTeacherUnlocked] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    playClickSound(soundEnabled);
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    saveSoundEnabled(next);
    if (next) playClickSound(true);
  };

  const handleUpdateQuizSets = (next: QuizSet[]) => {
    setQuizSets(next);
    saveQuizSets(next);
  };

  const handleClearHistory = () => {
    setPlayHistory([]);
    savePlayHistory([]);
  };

  const handleUpdatePin = (nextPin: string) => {
    setTeacherPin(nextPin);
    saveTeacherPin(nextPin);
  };

  const handleRestoreBackup = (data: AppBackupData) => {
    setQuizSets(data.quizSets);
    saveQuizSets(data.quizSets);
    setPlayHistory(data.playHistory);
    savePlayHistory(data.playHistory);
    setWrongBank(data.wrongBank);
    saveWrongBank(data.wrongBank);
    setTeacherPin(data.teacherPin);
    saveTeacherPin(data.teacherPin);
  };

  const handleStartQuiz = (playerName: string, grade: Grade, quiz: QuizSet) => {
    playClickSound(soundEnabled);
    setLastPlayerName(playerName);
    setLastGrade(grade);
    setActiveSession({
      playerName,
      grade,
      quizId: quiz.id,
      quizTitle: quiz.title,
      questions: quiz.questions,
      isReviewMode: false,
    });
    setView('play');
  };

  const handleStartWrongReview = (playerName: string, grade: Grade) => {
    if (wrongBank.length === 0) return;
    playClickSound(soundEnabled);
    setLastPlayerName(playerName);
    setLastGrade(grade);
    setActiveSession({
      playerName,
      grade,
      quizId: 'wrong-review',
      quizTitle: 'Ôn lại câu làm sai',
      questions: wrongBank.map((item) => item.question),
      isReviewMode: true,
    });
    setView('play');
  };

  const handleMasteredWrongQuestion = useCallback((questionId: string) => {
    setWrongBank((prev) => {
      const next = prev.filter((item) => item.questionId !== questionId);
      saveWrongBank(next);
      return next;
    });
  }, []);

  const handleCompleteQuiz = useCallback(
    (result: {
      score: number;
      correctCount: number;
      maxStreak: number;
      durationSeconds: number;
      attempts: QuestionAttempt[];
    }) => {
      if (!activeSession) return;

      // Gom tất cả các câu làm sai vào danh sách ôn lại
      const missedAttempts = result.attempts.filter((a) => !a.isCorrect);
      if (missedAttempts.length > 0) {
        setWrongBank((prev) => {
          const map = new Map<string, WrongQuestionItem>();
          for (const item of prev) {
            map.set(item.questionId, item);
          }
          for (const att of missedAttempts) {
            const fullQuestion = activeSession.questions.find((q) => q.id === att.questionId);
            if (!fullQuestion) continue;
            const existing = map.get(att.questionId);
            map.set(att.questionId, {
              questionId: att.questionId,
              quizId: activeSession.quizId,
              quizTitle: activeSession.quizTitle,
              grade: activeSession.grade,
              question: fullQuestion,
              wrongCount: (existing?.wrongCount || 0) + 1,
              lastWrongAt: new Date().toISOString(),
            });
          }
          const next = Array.from(map.values());
          saveWrongBank(next);
          return next;
        });
      }

      // Lưu vào lịch sử & bảng xếp hạng cho các lượt chơi bộ đề chính thức
      if (!activeSession.isReviewMode) {
        const record: PlayRecord = {
          id: `play-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          playerName: activeSession.playerName,
          grade: activeSession.grade,
          quizId: activeSession.quizId,
          quizTitle: activeSession.quizTitle,
          score: result.score,
          correctCount: result.correctCount,
          totalQuestions: activeSession.questions.length,
          maxStreak: result.maxStreak,
          durationSeconds: result.durationSeconds,
          playedAt: new Date().toISOString(),
          attempts: result.attempts,
        };
        setPlayHistory((prev) => {
          const next = [record, ...prev];
          savePlayHistory(next);
          return next;
        });
      }

      setLastSummary({
        playerName: activeSession.playerName,
        grade: activeSession.grade,
        quizId: activeSession.quizId,
        quizTitle: activeSession.quizTitle,
        isReviewMode: activeSession.isReviewMode,
        score: result.score,
        correctCount: result.correctCount,
        totalQuestions: activeSession.questions.length,
        maxStreak: result.maxStreak,
        durationSeconds: result.durationSeconds,
        attempts: result.attempts,
      });
      setView('summary');
    },
    [activeSession],
  );

  const handleOpenTeacher = () => {
    playClickSound(soundEnabled);
    if (teacherUnlocked) {
      setView('teacher');
    } else {
      setShowPinModal(true);
    }
  };

  const handleNavigate = (target: AppView) => {
    playClickSound(soundEnabled);
    setView(target);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FF] text-slate-900">
      <TopBar
        currentView={view}
        soundEnabled={soundEnabled}
        isFullscreen={isFullscreen}
        wrongCount={wrongBank.length}
        onNavigate={handleNavigate}
        onToggleSound={handleToggleSound}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenTeacher={handleOpenTeacher}
      />

      <div className="flex-1">
        {view === 'home' && (
          <HomeScreen
            quizSets={quizSets}
            wrongBank={wrongBank}
            initialPlayerName={lastPlayerName}
            initialGrade={lastGrade}
            onStartQuiz={handleStartQuiz}
            onStartWrongReview={handleStartWrongReview}
            onOpenLeaderboard={() => handleNavigate('leaderboard')}
          />
        )}

        {view === 'play' && activeSession && (
          <QuizPlayer
            key={`${activeSession.quizId}-${activeSession.questions.length}-${activeSession.isReviewMode}`}
            playerName={activeSession.playerName}
            grade={activeSession.grade}
            quizId={activeSession.quizId}
            quizTitle={activeSession.quizTitle}
            questions={activeSession.questions}
            isReviewMode={activeSession.isReviewMode}
            soundEnabled={soundEnabled}
            onComplete={handleCompleteQuiz}
            onMasteredWrongQuestion={handleMasteredWrongQuestion}
            onExit={() => handleNavigate('home')}
          />
        )}

        {view === 'summary' && lastSummary && (
          <SummaryScreen
            playerName={lastSummary.playerName}
            grade={lastSummary.grade}
            quizTitle={lastSummary.quizTitle}
            isReviewMode={lastSummary.isReviewMode}
            score={lastSummary.score}
            correctCount={lastSummary.correctCount}
            totalQuestions={lastSummary.totalQuestions}
            maxStreak={lastSummary.maxStreak}
            durationSeconds={lastSummary.durationSeconds}
            attempts={lastSummary.attempts}
            remainingWrongCount={wrongBank.length}
            soundEnabled={soundEnabled}
            onReviewWrong={() =>
              handleStartWrongReview(lastSummary.playerName, lastSummary.grade)
            }
            onReplay={() => {
              const found = quizSets.find((q) => q.id === lastSummary.quizId);
              if (found) {
                handleStartQuiz(lastSummary.playerName, lastSummary.grade, found);
              } else {
                handleNavigate('home');
              }
            }}
            onLeaderboard={() => handleNavigate('leaderboard')}
            onGoHome={() => handleNavigate('home')}
          />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView
            quizSets={quizSets}
            playHistory={playHistory}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {view === 'teacher' && (
          <TeacherDashboard
            quizSets={quizSets}
            playHistory={playHistory}
            teacherPin={teacherPin}
            onUpdateQuizSets={handleUpdateQuizSets}
            onClearHistory={handleClearHistory}
            onUpdatePin={handleUpdatePin}
            onRestoreBackup={handleRestoreBackup}
            onTestPlayQuiz={(quiz) =>
              handleStartQuiz(lastPlayerName || `Lớp ${quiz.grade}`, quiz.grade, quiz)
            }
            onBackHome={() => handleNavigate('home')}
          />
        )}
      </div>

      {showPinModal && (
        <PinModal
          expectedPin={teacherPin}
          onSuccess={() => {
            setTeacherUnlocked(true);
            setShowPinModal(false);
            setView('teacher');
          }}
          onClose={() => setShowPinModal(false)}
        />
      )}
    </div>
  );
}
