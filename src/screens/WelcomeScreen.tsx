import { FOR_LOVE, WELCOME_DESC } from '../game/copy';
import { formatDuration, modeLabel } from '../game/format';
import { evaluateStatus } from '../game/rules';
import { getRemovedCount, getSteps } from '../game/session';
import type { Stats } from '../game/stats';
import type { Session } from '../game/types';
import { StatsPanel } from '../components/StatsPanel';

interface WelcomeScreenProps {
  session: Session | null;
  stats: Stats;
  onContinue: () => void;
  onStart: () => void;
  onBackToLibrary: () => void;
  onRules: () => void;
  onResetStats: () => void;
}

export function WelcomeScreen({
  session,
  stats,
  onContinue,
  onStart,
  onBackToLibrary,
  onRules,
  onResetStats,
}: WelcomeScreenProps) {
  const savedStatus = session ? evaluateStatus(session.cards) : null;

  return (
    <main className="welcome">
      <div className="welcome__glow" aria-hidden="true" />
      <div className="welcome__content">
        <button type="button" className="welcome__back" onClick={onBackToLibrary}>
          <span aria-hidden="true">←</span> 所有游戏
        </button>
        <div className="hero-cards" aria-hidden="true">
          <div className="hero-card hero-card--back" />
          <div className="hero-card hero-card--front">
            <span className="hero-card__rank">A</span>
            <span className="hero-card__suit">♥</span>
          </div>
          <div className="hero-spark">✦</div>
        </div>

        <p className="welcome__eyebrow">纸牌 · 叠阵 · 消除</p>
        <h1 className="welcome__title">王八阵</h1>
        <p className="welcome__desc">{WELCOME_DESC}</p>
        <p className="welcome__love">{FOR_LOVE}</p>

        {session ? (
          <button type="button" className="continue-card" onClick={onContinue}>
            <span className="continue-card__label">继续上局</span>
            <span className="continue-card__meta">
              {modeLabel(session.mode)} · 已消 {getRemovedCount(session)}/54 ·{' '}
              {getSteps(session)} 步 · {formatDuration(session.elapsedMs)}
            </span>
            <span className="continue-card__state">
              {savedStatus === 'won'
                ? '上局已通关，可回看战果'
                : savedStatus === 'stuck'
                  ? '上局已卡局，可继续处理'
                  : '进度已保存在当前浏览器'}
            </span>
            <span className="continue-card__arrow">→</span>
          </button>
        ) : null}

        <div className="welcome__actions">
          {session ? (
            <>
              <button type="button" className="btn btn--primary" onClick={onContinue}>
                继续上局
              </button>
              <button type="button" className="btn btn--secondary" onClick={onStart}>
                开始新游戏
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--primary btn--wide" onClick={onStart}>
              开始游戏
            </button>
          )}
          <button type="button" className="btn btn--ghost" onClick={onRules}>
            玩法说明
          </button>
        </div>

        <StatsPanel stats={stats} onReset={onResetStats} />

        <p className="welcome__footnote">本地存档，仅保存在当前浏览器，不会跨设备同步。</p>
      </div>
    </main>
  );
}