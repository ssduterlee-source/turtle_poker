import { isRedCard, rankLabel, suitSymbol } from '../game/format';
import type { CardIdentity } from '../game/types';

interface CardFaceProps {
  card: CardIdentity;
  compact?: boolean;
}

export function CardFace({ card, compact = false }: CardFaceProps) {
  const red = isRedCard(card);
  const redClass = red ? ' card-face--red' : '';
  const compactClass = compact ? ' card-face--compact' : '';

  if (card.joker) {
    return (
      <span className={`card-face card-face--joker${redClass}${compactClass}`} aria-hidden="true">
        <span className="card-joker-star">★</span>
        <span className="card-joker-emoji">🃏</span>
        <span className="card-joker-label">{card.joker === 'big' ? '大王' : '小王'}</span>
        <span className="card-joker-star card-joker-star--bottom">★</span>
      </span>
    );
  }

  const rank = rankLabel(card);
  const suit = suitSymbol(card);

  return (
    <span className={`card-face${redClass}${compactClass}`} aria-hidden="true">
      <span className="card-corner card-corner--tl">
        <b>{rank}</b>
        <i>{suit}</i>
      </span>
      <span className="card-pip">{suit}</span>
      <span className="card-corner card-corner--br">
        <b>{rank}</b>
        <i>{suit}</i>
      </span>
    </span>
  );
}