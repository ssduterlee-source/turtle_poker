import { BOARD_HEIGHT, BOARD_WIDTH, cardZIndex } from '../game/layout';
import { cardMap, isPlayable } from '../game/rules';
import type { Card, Status } from '../game/types';
import { CardView } from './CardView';

interface BoardProps {
  cards: Card[];
  selectedId: string | null;
  hintIds: [string, string] | null;
  status: Status;
  busy: boolean;
  onCardClick: (cardId: string) => void;
}

export function Board({ cards, selectedId, hintIds, status, busy, onCardClick }: BoardProps) {
  const byId = cardMap(cards);
  const ordered = [...cards].sort((a, b) => cardZIndex(a, false) - cardZIndex(b, false));
  const hinted = new Set(hintIds ?? []);

  return (
    <div
      className="board"
      style={{ width: BOARD_WIDTH, height: BOARD_HEIGHT }}
      role="group"
      aria-label="王八阵牌局"
    >
      {ordered.map((card) => (
        <CardView
          key={card.id}
          card={card}
          playable={status === 'playing' && isPlayable(card, byId)}
          selected={selectedId === card.id}
          hinted={hinted.has(card.id)}
          disabled={busy}
          onClick={onCardClick}
        />
      ))}
    </div>
  );
}