import { cardName } from '../game/format';
import { cardZIndex } from '../game/layout';
import type { Card } from '../game/types';
import { CardFace } from './CardFace';

interface CardViewProps {
  card: Card;
  playable: boolean;
  selected: boolean;
  hinted: boolean;
  disabled: boolean;
  onClick: (cardId: string) => void;
}

export function CardView({
  card,
  playable,
  selected,
  hinted,
  disabled,
  onClick,
}: CardViewProps) {
  const classNames = ['pcard'];
  classNames.push(card.faceUp ? 'pcard--up' : 'pcard--down');
  if (card.removed) classNames.push('pcard--removed');
  if (selected) classNames.push('pcard--selected');
  if (hinted) classNames.push('pcard--hinted');

  const ariaLabel = card.removed
    ? '已移除的牌'
    : card.faceUp
      ? `${cardName(card)}${selected ? '，已选中' : ''}${playable ? '，可操作' : '，不可操作'}`
      : '背面牌';

  return (
    <button
      type="button"
      className={classNames.join(' ')}
      style={{
        left: card.x,
        top: card.y,
        zIndex: cardZIndex(card, selected),
      }}
      disabled={disabled || !playable || card.removed}
      aria-label={ariaLabel}
      aria-pressed={card.faceUp ? selected : undefined}
      aria-hidden={card.removed || undefined}
      onClick={() => onClick(card.id)}
    >
      <span className="pcard__inner">
        {card.faceUp ? (
          <CardFace card={card} />
        ) : (
          <span className="card-back" aria-hidden="true">
            <span className="card-back__frame" />
            <span className="card-back__gem" />
          </span>
        )}
      </span>
    </button>
  );
}