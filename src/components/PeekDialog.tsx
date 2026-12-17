import { useMemo, useState } from 'react';
import { cardName, locationLabel } from '../game/format';
import { CARD_HEIGHT, CARD_WIDTH } from '../game/layout';
import { getPeekCandidates, getPeekInfo } from '../game/peek';
import type { Card } from '../game/types';
import { CardFace } from './CardFace';
import { DialogShell } from './DialogShell';

interface PeekDialogProps {
  cards: Card[];
  onClose: () => void;
}

const MAP_SCALE = 0.44;

function MiniCard({ card, dimmed = false }: { card: Card; dimmed?: boolean }) {
  return (
    <span className={`mini-card${dimmed ? ' mini-card--dimmed' : ''}`}>
      <CardFace card={card} compact />
    </span>
  );
}

export function PeekDialog({ cards, onClose }: PeekDialogProps) {
  const candidates = useMemo(() => getPeekCandidates(cards), [cards]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const info = targetId ? getPeekInfo(cards, targetId) : null;

  const map = useMemo(() => {
    if (!info) return null;
    const items = [info.target, ...info.revealed.map((item) => item.card)];
    const minX = Math.min(...items.map((card) => card.x));
    const maxX = Math.max(...items.map((card) => card.x));
    const minY = Math.min(...items.map((card) => card.y));
    const maxY = Math.max(...items.map((card) => card.y));
    return {
      minX,
      minY,
      width: (maxX - minX + CARD_WIDTH) * MAP_SCALE,
      height: (maxY - minY + CARD_HEIGHT) * MAP_SCALE,
    };
  }, [info]);

  return (
    <DialogShell onClose={onClose} labelledBy="peek-dialog-title" className="peek-dialog">
      <div className="dialog-head">
        <div>
          <p className="dialog-eyebrow">PEEK</p>
          <h2 id="peek-dialog-title">窥看下一层</h2>
        </div>
        <button type="button" className="icon-close" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>

      <p className="peek-intro">
        只有「当前可操作，并且存在另一张可操作明牌能与它配对」的候选牌才能窥看。选择一张查看它直接压着的下一层。
      </p>

      {candidates.length === 0 ? (
        <div className="empty-state">
          <b>当前没有可窥看的候选牌</b>
          <span>先找到能配对的明牌，再来看看它下面藏着什么。</span>
        </div>
      ) : (
        <>
          <div className="candidate-grid" aria-label="候选牌">
            {candidates.map(({ card }) => (
              <button
                key={card.id}
                type="button"
                className={`candidate${targetId === card.id ? ' is-active' : ''}`}
                onClick={() => setTargetId(card.id)}
              >
                <MiniCard card={card} />
                <span className="candidate__meta">
                  <b>{cardName(card)}</b>
                  <span>{locationLabel(card)}</span>
                </span>
              </button>
            ))}
          </div>

          {!info ? (
            <div className="peek-placeholder">选择上方一张候选牌，查看它的下一层。</div>
          ) : (
            <section className="peek-detail">
              <h3>{info.targetLabel}</h3>
              {info.revealed.length === 0 ? (
                <div className="empty-state">
                  <b>这张牌下方没有可窥看的牌</b>
                  <span>它已经是所在牌堆或叠阵的最底层。</span>
                </div>
              ) : (
                <>
                  <div className="peek-map-wrap">
                    {map ? (
                      <div
                        className="peek-map"
                        style={{ width: map.width, height: map.height }}
                        aria-label="下一层牌相对位置"
                      >
                        {info.revealed.map((item) => (
                          <span
                            key={item.card.id}
                            className="peek-map__slot"
                            style={{
                              left: (item.card.x - map.minX) * MAP_SCALE,
                              top: (item.card.y - map.minY) * MAP_SCALE,
                            }}
                          >
                            <MiniCard card={item.card} />
                          </span>
                        ))}
                        <span
                          className="peek-map__slot peek-map__slot--target"
                          style={{
                            left: (info.target.x - map.minX) * MAP_SCALE,
                            top: (info.target.y - map.minY) * MAP_SCALE,
                          }}
                        >
                          <MiniCard card={info.target} dimmed />
                          <em>当前牌</em>
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <ul className="peek-list">
                    {info.revealed.map((item) => (
                      <li key={item.card.id} className={item.willUnlock ? '' : 'is-warning'}>
                        <span className="peek-list__name">{cardName(item.card)}</span>
                        <span className="peek-list__pos">{item.positionLabel}</span>
                        <span className="peek-list__state">
                          {item.willUnlock
                            ? '移走当前牌后会翻开'
                            : '移走当前牌后仍不会解锁'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </>
      )}

      <p className="dialog-footnote">窥看只展示信息，不会翻牌、移牌或解锁，也不计入步数。</p>

      <div className="dialog-actions">
        <button type="button" className="btn btn--primary" onClick={onClose}>
          关闭
        </button>
      </div>
    </DialogShell>
  );
}