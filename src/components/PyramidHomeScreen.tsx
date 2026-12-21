import { useState } from 'react';
import { DialogShell } from './DialogShell';
import type { PyramidStats } from '../game/pyramidStats';
import type { PyramidStatus } from '../game/pyramid';

interface PyramidHomeScreenProps {
  hasGame: boolean;
  gameStatus: PyramidStatus | null;
  moves: number;
  remaining: number;
  stats: PyramidStats;
  onContinue: () => void;
  onStart: () => void;
  onBack: () => void;
}

export function PyramidHomeScreen({
  hasGame,
  gameStatus,
  moves,
  remaining,
  stats,
  onContinue,
  onStart,
  onBack,
}: PyramidHomeScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [confirmStart, setConfirmStart] = useState(false);
  const completed = stats.wins + stats.losses;
  const winRate = completed > 0 ? Math.round((stats.wins / completed) * 100) : 0;
  const activeGame = hasGame && gameStatus === 'playing';

  const handleStart = () => {
    if (activeGame) {
      setConfirmStart(true);
      return;
    }
    onStart();
  };

  return (
    <section className="pyramid-home">
      <header className="pyramid-home__top">
        <button type="button" className="pyramid-back" onClick={onBack}>
          <span aria-hidden="true">←</span> 所有游戏
        </button>
      </header>

      <div className="pyramid-home__content">
        <div className="pyramid-home__emblem" aria-hidden="true">
          <span>♠</span>
          <b>13</b>
          <i>♥</i>
        </div>
        <p className="pyramid-home__eyebrow">CLASSIC SOLITAIRE</p>
        <h1>七层塔</h1>
        <p className="pyramid-home__description">
          配成十三点，逐层拆解牌塔。
          <br />
          一副牌的单人消除挑战。
        </p>

        {hasGame ? (
          <button type="button" className="pyramid-continue" onClick={onContinue}>
            <span className="pyramid-continue__title">
              {gameStatus === 'playing' ? '继续上局' : '查看上局'}
            </span>
            <span className="pyramid-continue__details">
              {gameStatus === 'playing'
                ? `已移除 ${52 - remaining}/52 张 · ${moves} 步`
                : gameStatus === 'won'
                  ? `已成功移除全部纸牌 · ${moves} 步`
                  : `牌局已结束 · 剩余 ${remaining} 张`}
            </span>
            <span className="pyramid-continue__arrow" aria-hidden="true">
              →
            </span>
          </button>
        ) : null}

        <div className="pyramid-home__actions">
          <button type="button" className="btn btn--primary btn--wide" onClick={handleStart}>
            {activeGame ? '开始新牌局' : hasGame ? '开始新牌局' : '开始游戏'}
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--wide"
            onClick={() => setRulesOpen(true)}
          >
            玩法说明
          </button>
        </div>

        <section className="stats-panel pyramid-stats" aria-label="七层塔牌局记录">
          <div className="stats-panel__head">
            <h2>牌局记录</h2>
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
              <b>{winRate}%</b>
            </div>
            <div className="stat">
              <span>最少步数</span>
              <b>{stats.bestMoves ? `${stats.bestMoves}` : '—'}</b>
            </div>
          </div>
          <p className="stats-footnote">失败 {stats.losses} 次</p>
        </section>
        <p className="pyramid-home__footnote">牌局记录保存在当前浏览器。</p>
      </div>

      {rulesOpen ? (
        <DialogShell
          onClose={() => setRulesOpen(false)}
          labelledBy="pyramid-rules-title"
          className="rules-dialog"
        >
          <div className="dialog-head">
            <div>
              <p className="dialog-eyebrow">HOW TO PLAY</p>
              <h2 id="pyramid-rules-title">七层塔玩法说明</h2>
            </div>
            <button
              type="button"
              className="icon-close"
              onClick={() => setRulesOpen(false)}
              aria-label="关闭"
            >
              ×
            </button>
          </div>
          <div className="rules-body">
            <section>
              <h3>牌阵与目标</h3>
              <p>
                使用 52 张牌。28 张组成七层塔：前六层背面朝上，底层明牌。移除压住某张牌的两张下层牌后，它才会翻开。清空牌塔和剩余牌即可通关。
              </p>
            </section>
            <section>
              <h3>配对消除</h3>
              <p>
                仅能操作牌塔中的明牌。A=1、J=11、Q=12；两张牌点数相加为 13 即可消除，花色和颜色不限。K 可单独移除。
              </p>
            </section>
            <section>
              <h3>翻牌列与牌堆</h3>
              <p>
                牌塔没有可配组合时，可逐张翻开剩余牌。翻出的牌按顺序排列；翻牌列中相邻牌或两端牌可配对，两端牌也可与牌塔明牌配对。K 只能从牌塔或翻牌列两端单独移除。牌堆用尽后可回收重发一次，中间牌不能单独抽走。
              </p>
            </section>
            <section>
              <h3>胜负与操作</h3>
              <p>
                清空全部 52 张牌获胜。牌堆和回收次数用尽，且没有可消除组合时本局结束。可撤销上一步或重新洗牌。
              </p>
            </section>
          </div>
          <div className="dialog-actions">
            <button type="button" className="btn btn--primary" onClick={() => setRulesOpen(false)}>
              知道了
            </button>
          </div>
        </DialogShell>
      ) : null}

      {confirmStart ? (
        <DialogShell
          onClose={() => setConfirmStart(false)}
          labelledBy="pyramid-new-game-title"
          className="confirm-dialog"
        >
          <div className="dialog-head">
            <div>
              <p className="dialog-eyebrow">NEW ROUND</p>
              <h2 id="pyramid-new-game-title">开始新牌局？</h2>
            </div>
          </div>
          <p className="confirm-description">当前牌局进度将被放弃，但牌局记录会保留。</p>
          <div className="dialog-actions">
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmStart(false)}>
              继续本局
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setConfirmStart(false);
                onStart();
              }}
            >
              开始新牌局
            </button>
          </div>
        </DialogShell>
      ) : null}
    </section>
  );
}
