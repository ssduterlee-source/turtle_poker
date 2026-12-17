import { formatDuration, percentLabel } from '../game/format';
import { winRate, type Stats } from '../game/stats';

interface StatsPanelProps {
  stats: Stats;
  onReset?: () => void;
}

export function StatsPanel({ stats, onReset }: StatsPanelProps) {
  return (
    <section className="stats-panel" aria-label="牌局统计">
      <div className="stats-panel__head">
        <h2>牌局记录</h2>
        {onReset ? (
          <button type="button" className="text-btn" onClick={onReset}>
            清空统计
          </button>
        ) : null}
      </div>
      <div className="stats-grid">
        <div className="stat">
          <span>已开局</span>
          <b>{stats.played}</b>
        </div>
        <div className="stat">
          <span>已通关</span>
          <b>{stats.wins}</b>
        </div>
        <div className="stat">
          <span>胜率</span>
          <b>{percentLabel(winRate(stats))}</b>
        </div>
        <div className="stat">
          <span>最佳用时</span>
          <b>{stats.bestTimeMs ? formatDuration(stats.bestTimeMs) : '—'}</b>
        </div>
        <div className="stat">
          <span>最少步数</span>
          <b>{stats.bestSteps ? `${stats.bestSteps} 步` : '—'}</b>
        </div>
      </div>
      <p className="stats-footnote">
        卡局 {stats.stuck} 次 · 放弃 {stats.abandoned} 次
      </p>
    </section>
  );
}