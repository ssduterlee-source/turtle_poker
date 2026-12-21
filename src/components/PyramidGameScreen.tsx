import { useEffect, useRef, useState } from 'react';
import {
  createPyramidGame,
  drawPyramidStock,
  isPyramidCardExposed,
  isWasteCardEndpoint,
  isWasteCardSelectable,
  recyclePyramidStock,
  selectPyramidCard,
  type PyramidCard,
  type PyramidGame,
} from '../game/pyramid';
import {
  playFailureSound,
  playPyramidFlipSound,
  playPyramidKingSound,
  playPyramidMismatchSound,
  playPyramidPairSound,
  playPyramidStartSounds,
} from '../game/feedback';
import { PyramidHomeScreen } from './PyramidHomeScreen';
import { WinCelebration } from './WinCelebration';
import {
  loadPyramidStats,
  recordPyramidResult,
  recordPyramidStart,
  savePyramidStats,
} from '../game/pyramidStats';

interface PyramidGameScreenProps {
  active: boolean;
  onBack: () => void;
}

const RANK_LABELS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function getCard(game: PyramidGame, id: string | undefined): PyramidCard | undefined {
  return id ? game.cards.find((card) => card.id === id) : undefined;
}

function CardFace({ card }: { card: PyramidCard }) {
  const red = card.suit === '♥' || card.suit === '♦';
  return (
    <span className={`pyramid-card__face${red ? ' pyramid-card__face--red' : ''}`}>
      <b>{RANK_LABELS[card.rank]}</b>
      <i>{card.suit}</i>
    </span>
  );
}

export function PyramidGameScreen({ active, onBack }: PyramidGameScreenProps) {
  const [game, setGame] = useState(() => createPyramidGame());
  const [history, setHistory] = useState<PyramidGame[]>([]);
  const [view, setView] = useState<'home' | 'game'>('home');
  const [hasGame, setHasGame] = useState(false);
  const [stats, setStats] = useState(() => loadPyramidStats().stats);
  const resultRecorded = useRef(false);
  const wasteRowRef = useRef<HTMLDivElement>(null);
  const previousWasteLength = useRef(game.waste.length);

  useEffect(() => {
    savePyramidStats(stats);
  }, [stats]);

  useEffect(() => {
    if (!hasGame || game.status === 'playing' || resultRecorded.current) return;
    resultRecorded.current = true;
    setStats((current) =>
      recordPyramidResult(current, game.status === 'won' ? 'win' : 'loss', game.moves),
    );
  }, [game.moves, game.status, hasGame]);

  useEffect(() => {
    const row = wasteRowRef.current;
    if (row && game.waste.length > 5 && game.waste.length > previousWasteLength.current) {
      row.scrollTo({ left: row.scrollWidth, behavior: 'smooth' });
    }
    previousWasteLength.current = game.waste.length;
  }, [game.waste.length]);

  const performMove = (update: (current: PyramidGame) => PyramidGame) => {
    const next = update(game);
    if (next === game) return;
    if (next.moves > game.moves) setHistory((previous) => [...previous, game]);
    if (game.status !== 'lost' && next.status === 'lost') playFailureSound();
    setGame(next);
  };

  const handleCardSelect = (cardId: string) => {
    const next = selectPyramidCard(game, cardId);
    if (next === game) return;

    const removedCount = next.removed.length - game.removed.length;
    if (next.status !== 'lost') {
      if (removedCount === 2) {
        playPyramidPairSound();
      } else if (removedCount === 1) {
        playPyramidKingSound();
      } else if (game.selectedId && game.selectedId !== cardId) {
        playPyramidMismatchSound();
      }
    }

    performMove(() => next);
  };

  const handleDraw = () => {
    playPyramidFlipSound();
    performMove(drawPyramidStock);
  };

  const handleRecycle = () => {
    playPyramidFlipSound();
    performMove(recyclePyramidStock);
  };

  const handleUndo = () => {
    if (game.status !== 'playing') return;
    const previous = history.at(-1);
    if (!previous) return;
    setGame(previous);
    setHistory(history.slice(0, -1));
  };

  const handleNewGame = () => {
    resultRecorded.current = false;
    setStats((current) => recordPyramidStart(current));
    setGame(createPyramidGame());
    setHistory([]);
    setHasGame(true);
    setView('game');
    playPyramidStartSounds();
  };

  const remaining = game.cards.length - game.removed.length;

  return (
    <main className="pyramid-screen" hidden={!active}>
      {view === 'home' ? (
        <PyramidHomeScreen
          hasGame={hasGame}
          gameStatus={hasGame ? game.status : null}
          moves={game.moves}
          remaining={remaining}
          stats={stats}
          onContinue={() => setView('game')}
          onStart={handleNewGame}
          onBack={onBack}
        />
      ) : (
        <>
          <header className="pyramid-header">
            <button type="button" className="pyramid-back" onClick={() => setView('home')}>
              <span aria-hidden="true">←</span> 七层塔主页
            </button>
            <div className="pyramid-title">
              <span>经典单人纸牌</span>
              <h1>七层塔</h1>
            </div>
            <div className="pyramid-progress" aria-label="剩余纸牌">
              <b>{remaining}</b>
              <span>张剩余</span>
            </div>
          </header>

          <div className="pyramid-game-content">
        <section className="pyramid-board" aria-label="七层牌塔">
          {game.pyramid.map((row, rowIndex) => (
            <div
              className="pyramid-board__row"
              key={rowIndex}
              style={{ zIndex: rowIndex + 1 }}
            >
              {row.map((cardId) => {
                const card = getCard(game, cardId)!;
                const removed = game.removed.includes(cardId);
                const exposed = isPyramidCardExposed(game, cardId);
                const selected = game.selectedId === cardId;
                return (
                  <button
                    type="button"
                    key={cardId}
                    className={[
                      'pyramid-card',
                      exposed ? 'pyramid-card--exposed' : 'pyramid-card--covered',
                      selected ? 'pyramid-card--selected' : '',
                      removed ? 'pyramid-card--removed' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    disabled={!exposed || removed || game.status !== 'playing'}
                    aria-label={
                      exposed
                        ? `${RANK_LABELS[card.rank]}${card.suit}，可操作`
                        : '背面牌，被覆盖'
                    }
                    onClick={() => handleCardSelect(cardId)}
                  >
                    {!removed
                      ? exposed
                        ? <CardFace card={card} />
                        : <span className="pyramid-card__back" aria-hidden="true">✦</span>
                      : null}
                  </button>
                );
              })}
            </div>
          ))}
        </section>

        <section className="pyramid-stock-area" aria-label="剩余牌堆和弃牌堆">
          <div className="pyramid-stock">
            <span className="pyramid-stock__label">牌堆 · {game.stock.length}</span>
            <button
              type="button"
              className="pyramid-stock-card pyramid-stock-card--back"
              onClick={handleDraw}
              disabled={game.stock.length === 0 || game.status !== 'playing'}
              aria-label="从牌堆翻一张牌"
            >
              {game.stock.length > 0 ? <span>✦</span> : <span>空</span>}
            </button>
          </div>

          <div className="pyramid-waste">
            <span className="pyramid-stock__label">翻牌列 · {game.waste.length}</span>
            <div
              className="pyramid-waste__row"
              aria-label="按翻牌顺序排列的候选牌"
              ref={wasteRowRef}
            >
              {game.waste.length > 0 ? (
                game.waste.map((cardId, index) => {
                  const card = getCard(game, cardId)!;
                  const endpoint = isWasteCardEndpoint(game, cardId);
                  const selectable = isWasteCardSelectable(game, cardId);
                  const selected = game.selectedId === cardId;
                  return (
                    <button
                      type="button"
                      key={cardId}
                      className={[
                        'pyramid-waste-card',
                        endpoint ? 'pyramid-waste-card--endpoint' : '',
                        selected ? 'pyramid-waste-card--selected' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      disabled={!selectable || game.status !== 'playing'}
                      aria-label={`${RANK_LABELS[card.rank]}${card.suit}，翻牌列第${index + 1}张${
                        selectable ? '' : '，仅能从两端移除'
                      }`}
                      onClick={() => handleCardSelect(cardId)}
                    >
                      <CardFace card={card} />
                    </button>
                  );
                })
              ) : (
                <span className="pyramid-waste__empty">翻牌后依次排列在这里</span>
              )}
            </div>
          </div>

          <div className="pyramid-stock__actions">
            {game.stock.length === 0 && game.passesRemaining > 0 && game.waste.length > 0 ? (
              <button type="button" className="pyramid-action" onClick={handleRecycle}>
                回收再发 1 次
              </button>
            ) : (
              <span className="pyramid-pass-count">
                {game.stock.length === 0 ? '没有可回收的牌' : `可回收 ${game.passesRemaining} 次`}
              </span>
            )}
            <button
              type="button"
              className="pyramid-action pyramid-action--subtle"
              onClick={handleUndo}
              disabled={history.length === 0}
            >
              撤销
            </button>
          </div>
        </section>

        <p className="pyramid-hint">
          配成 13 点消除（A=1、J=11、Q=12），K 可从牌塔明牌或翻牌列两端单独移除。翻牌列相邻或两端牌可配对，两端牌也可与牌塔配对。
        </p>
        <button type="button" className="pyramid-new-game" onClick={handleNewGame}>
          重新洗牌
        </button>
      </div>
        </>
      )}

      {view === 'game' && game.status === 'won' ? (
        <WinCelebration
          game="pyramid"
          steps={game.moves}
          canUndo={false}
          onPlayAgain={handleNewGame}
          onUndo={handleUndo}
          onHome={() => setView('home')}
        />
      ) : null}

      {view === 'game' && game.status === 'lost' ? (
        <div className="pyramid-result" role="dialog" aria-modal="true">
          <section className="pyramid-result__card">
            <p>本局结束</p>
            <h2>没有可用的组合了</h2>
            <span>
              还剩 {remaining} 张牌。再洗一局，换个思路继续挑战。
            </span>
            <button type="button" className="btn btn--primary btn--wide" onClick={handleNewGame}>
              再来一局
            </button>
            <button type="button" className="text-btn" onClick={() => setView('home')}>
              返回七层塔主页
            </button>
          </section>
        </div>
      ) : null}
    </main>
  );
}
