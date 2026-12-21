import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { GameScreen } from './components/GameScreen';
import { ModeDialog } from './components/ModeDialog';
import { PeekDialog } from './components/PeekDialog';
import { RulesDialog } from './components/RulesDialog';
import { StuckDialog } from './components/StuckDialog';
import { Toast } from './components/Toast';
import { WinCelebration } from './components/WinCelebration';
import { PyramidGameScreen } from './components/PyramidGameScreen';
import { GameLibraryScreen } from './screens/GameLibraryScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { findPlayablePair, evaluateStatus } from './game/rules';
import { playCardFeedback, playPyramidStartSounds } from './game/feedback';
import {
  clickCard,
  elapsedNow,
  getRemovedCount,
  getSteps,
  replaySession,
  resumeSession,
  startNewSession,
  undoSession,
} from './game/session';
import { createEmptyStats, recordAbandon, recordGameStart, settleSessionOutcome } from './game/stats';
import type { Stats } from './game/stats';
import {
  clearSession,
  loadSession,
  loadStats,
  saveSession,
  saveStats,
} from './game/storage';
import type { Mode, Session, Status } from './game/types';

type Screen = 'library' | 'welcome' | 'game' | 'pyramid';

interface ToastState {
  id: number;
  message: string;
}

export default function App() {
  const [boot] = useState(() => ({
    session: loadSession(),
    stats: loadStats(),
  }));
  const [session, setSession] = useState<Session | null>(boot.session.value);
  const [stats, setStats] = useState<Stats>(() => boot.stats.value ?? createEmptyStats());
  const [screen, setScreen] = useState<Screen>('library');
  const [modeOpen, setModeOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [peekOpen, setPeekOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [resetStatsOpen, setResetStatsOpen] = useState(false);
  const [winOpen, setWinOpen] = useState(false);
  const [stuckOpen, setStuckOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hintIds, setHintIds] = useState<[string, string] | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const toastTimer = useRef<number | undefined>(undefined);
  const hintTimer = useRef<number | undefined>(undefined);
  const busyTimer = useRef<number | undefined>(undefined);
  const busyRef = useRef(false);
  const bootToastShown = useRef(false);
  const pyramidStarted = useRef(false);

  const sessionRef = useRef(session);
  sessionRef.current = session;
  const statsRef = useRef(stats);
  statsRef.current = stats;

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  const commitSession = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const resetTransient = useCallback(() => {
    busyRef.current = false;
    setBusy(false);
    setHintIds(null);
    setPeekOpen(false);
    setWinOpen(false);
    setStuckOpen(false);
    setExitOpen(false);
    if (busyTimer.current) window.clearTimeout(busyTimer.current);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
  }, []);

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  useEffect(() => {
    if (session) saveSession(session);
  }, [session]);

  useEffect(() => {
    const persist = () => {
      if (sessionRef.current) saveSession(sessionRef.current, Date.now());
      saveStats(statsRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') persist();
    };
    window.addEventListener('pagehide', persist);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', persist);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (bootToastShown.current) return;
    bootToastShown.current = true;
    if (boot.session.corrupted || boot.stats.corrupted) {
      showToast('本地存档损坏，已自动恢复为可用状态');
    }
  }, [boot, showToast]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (hintTimer.current) window.clearTimeout(hintTimer.current);
      if (busyTimer.current) window.clearTimeout(busyTimer.current);
    };
  }, []);

  const status: Status | null = session ? evaluateStatus(session.cards) : null;
  const elapsedMs = session ? elapsedNow(session, nowTick) : 0;

  useEffect(() => {
    if (screen !== 'game' || !session || status !== 'playing' || session.runningSince === null) {
      return;
    }
    const timer = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [screen, session, status]);

  useEffect(() => {
    if (screen !== 'game' || !session) {
      setWinOpen(false);
      setStuckOpen(false);
      return;
    }

    const current = evaluateStatus(session.cards);
    if (current === 'playing') {
      setWinOpen(false);
      setStuckOpen(false);
      return;
    }

    const timer = window.setTimeout(() => {
      if (current === 'won') {
        setWinOpen(true);
      } else {
        setStuckOpen(true);
      }
    }, 320);

    return () => window.clearTimeout(timer);
  }, [screen, session]);

  const beginNewGame = useCallback(
    (mode: Mode) => {
      const created = startNewSession(mode);
      const settled = settleSessionOutcome(
        created,
        recordGameStart(statsRef.current),
        Date.now(),
      );
      commitSession(settled.session);
      setStats(settled.stats);
      setScreen('game');
      setModeOpen(false);
      resetTransient();
      setNowTick(Date.now());
      showToast('新牌局开始');
    },
    [commitSession, resetTransient, showToast],
  );

  const handleContinue = useCallback(() => {
    const current = sessionRef.current;
    if (!current) {
      showToast('没有可继续的牌局');
      return;
    }
    commitSession(resumeSession(current, Date.now()));
    setScreen('game');
    resetTransient();
    setNowTick(Date.now());
  }, [commitSession, resetTransient, showToast]);

  const handleSelectGame = useCallback(() => {
    setScreen('welcome');
  }, []);

  const handleBackToLibrary = useCallback(() => {
    setModeOpen(false);
    setScreen('library');
  }, []);

  const handleSelectPyramid = useCallback(() => {
    if (!pyramidStarted.current) {
      playPyramidStartSounds();
      pyramidStarted.current = true;
    }
    setScreen('pyramid');
  }, []);

  const handleStartNew = useCallback(() => {
    setStuckOpen(false);
    setWinOpen(false);
    setModeOpen(true);
  }, []);

  const handleCardClick = useCallback(
    (cardId: string) => {
      const current = sessionRef.current;
      if (!current || busyRef.current) return;

      const result = clickCard(current, cardId, Date.now());
      if (result.session === current) return;

      playCardFeedback();

      if (result.toast) showToast(result.toast);

      if (result.removedPair) {
        const settled = settleSessionOutcome(result.session, statsRef.current, Date.now());
        commitSession(settled.session);
        setStats(settled.stats);
        busyRef.current = true;
        setBusy(true);
        setHintIds(null);
        if (busyTimer.current) window.clearTimeout(busyTimer.current);
        busyTimer.current = window.setTimeout(() => {
          busyRef.current = false;
          setBusy(false);
        }, 300);
      } else {
        commitSession(result.session);
        setHintIds(null);
      }
      setNowTick(Date.now());
    },
    [commitSession, showToast],
  );

  const handleUndo = useCallback(() => {
    const current = sessionRef.current;
    if (!current) return;

    const next = undoSession(current, Date.now());
    if (next === current) {
      showToast('没有可撤销的步骤');
      return;
    }

    commitSession(next);
    busyRef.current = false;
    setBusy(false);
    setHintIds(null);
    setPeekOpen(false);
    setWinOpen(false);
    setStuckOpen(false);
    setNowTick(Date.now());
    showToast('已撤销上一步');
  }, [commitSession, showToast]);

  const handleReplay = useCallback(() => {
    const current = sessionRef.current;
    if (!current) return;

    const replayed = replaySession(current, Date.now());
    const settled = settleSessionOutcome(
      replayed,
      recordGameStart(statsRef.current),
      Date.now(),
    );
    commitSession(settled.session);
    setStats(settled.stats);
    setScreen('game');
    resetTransient();
    setNowTick(Date.now());
    showToast('本局重开');
  }, [commitSession, resetTransient, showToast]);

  const handleHint = useCallback(() => {
    const current = sessionRef.current;
    if (!current || busyRef.current) return;

    const pair = findPlayablePair(current.cards);
    if (!pair) {
      showToast('当前无可消除的对子');
      return;
    }

    setHintIds([pair[0].id, pair[1].id]);
    showToast('已高亮一组可消除的牌');
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHintIds(null), 2800);
  }, [showToast]);

  const handlePeek = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.mode !== 'peek' || busyRef.current) return;
    setPeekOpen(true);
  }, []);

  const handleExitConfirm = useCallback(() => {
    const current = sessionRef.current;
    if (current) {
      const nextStats = recordAbandon(statsRef.current, {
        mode: current.mode,
        timeMs: elapsedNow(current, Date.now()),
        steps: getSteps(current),
        at: Date.now(),
      });
      setStats(nextStats);
    }
    clearSession();
    commitSession(null);
    setScreen('welcome');
    resetTransient();
    showToast('已退出本局');
  }, [commitSession, resetTransient, showToast]);

  const handleResetStats = useCallback(() => {
    setStats(createEmptyStats());
    setResetStatsOpen(false);
    showToast('统计已清空');
  }, [showToast]);

  const handlePlayAgain = useCallback(() => {
    const current = sessionRef.current;
    beginNewGame(current?.mode ?? 'peek');
  }, [beginNewGame]);

  const handleHome = useCallback(() => {
    setWinOpen(false);
    setScreen('welcome');
  }, []);

  const defaultMode: Mode =
    session?.mode ?? stats.lastResult?.mode ?? 'peek';

  return (
    <div className="app-shell">
      {screen === 'pyramid' ? null : screen === 'library' ? (
        <GameLibraryScreen
          hasSavedGame={Boolean(session)}
          onSelectGame={handleSelectGame}
          onSelectPyramid={handleSelectPyramid}
        />
      ) : screen === 'welcome' || !session ? (
        <WelcomeScreen
          session={session}
          stats={stats}
          onContinue={handleContinue}
          onStart={handleStartNew}
          onBackToLibrary={handleBackToLibrary}
          onRules={() => setRulesOpen(true)}
          onResetStats={() => setResetStatsOpen(true)}
        />
      ) : (
        <GameScreen
          session={session}
          status={status ?? 'playing'}
          elapsedMs={elapsedMs}
          busy={busy}
          hintIds={hintIds}
          stuckOpen={stuckOpen}
          onCardClick={handleCardClick}
          onNewGame={handleStartNew}
          onReplay={handleReplay}
          onUndo={handleUndo}
          onHint={handleHint}
          onPeek={handlePeek}
          onRules={() => setRulesOpen(true)}
          onExit={() => setExitOpen(true)}
        />
      )}

      <PyramidGameScreen active={screen === 'pyramid'} onBack={handleBackToLibrary} />

      {toast ? <Toast id={toast.id} message={toast.message} /> : null}

      {modeOpen ? (
        <ModeDialog
          hasSession={Boolean(session)}
          defaultMode={defaultMode}
          onStart={beginNewGame}
          onClose={() => setModeOpen(false)}
        />
      ) : null}

      {rulesOpen ? <RulesDialog onClose={() => setRulesOpen(false)} /> : null}

      {peekOpen && session ? (
        <PeekDialog cards={session.cards} onClose={() => setPeekOpen(false)} />
      ) : null}

      {exitOpen && session ? (
        <ConfirmDialog
          title="退出本局？"
          description="当前牌局会被放弃，进度不会保留。已经计入的开局统计不会回退。"
          confirmLabel="退出并放弃"
          cancelLabel="继续游戏"
          danger
          onConfirm={handleExitConfirm}
          onCancel={() => setExitOpen(false)}
        />
      ) : null}

      {resetStatsOpen ? (
        <ConfirmDialog
          title="清空统计？"
          description="只会清除开局、通关、胜率和最佳记录，不会删除当前牌局存档。"
          confirmLabel="清空统计"
          danger
          onConfirm={handleResetStats}
          onCancel={() => setResetStatsOpen(false)}
        />
      ) : null}

      {stuckOpen && session && screen === 'game' && status === 'stuck' ? (
        <StuckDialog
          removed={getRemovedCount(session)}
          canUndo={session.history.length > 0}
          onUndo={handleUndo}
          onReplay={handleReplay}
          onNewGame={handleStartNew}
          onClose={() => setStuckOpen(false)}
        />
      ) : null}

      {winOpen && session && screen === 'game' && status === 'won' ? (
        <WinCelebration
          mode={session.mode}
          timeMs={elapsedNow(session, nowTick)}
          steps={getSteps(session)}
          canUndo={session.history.length > 0}
          onPlayAgain={handlePlayAgain}
          onUndo={handleUndo}
          onHome={handleHome}
        />
      ) : null}
    </div>
  );
}