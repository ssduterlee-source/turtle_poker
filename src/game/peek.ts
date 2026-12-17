import { cardName, locationLabel } from './format';
import { canMatch, cardMap, getPlayableCards } from './rules';
import type { Card } from './types';

export interface PeekCandidate {
  card: Card;
  mutualMatches: Card[];
}

export interface PeekRevealedCard {
  card: Card;
  blockedByOthers: string[];
  willUnlock: boolean;
  dx: number;
  dy: number;
  positionLabel: string;
}

export interface PeekInfo {
  target: Card;
  targetLabel: string;
  revealed: PeekRevealedCard[];
}

export function getPeekCandidates(cards: Card[]): PeekCandidate[] {
  const playable = getPlayableCards(cards);
  const result: PeekCandidate[] = [];
  for (const card of playable) {
    const mutualMatches = playable.filter((other) => canMatch(card, other));
    if (mutualMatches.length > 0) {
      result.push({ card, mutualMatches });
    }
  }
  return result;
}

function relativeLabel(dx: number, dy: number): string {
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return '当前位置';
  const vertical = dy < -1 ? '上' : dy > 1 ? '下' : '';
  const horizontal = dx < -1 ? '左' : dx > 1 ? '右' : '';
  return `${vertical}${horizontal}` || '相邻位置';
}

export function getPeekInfo(cards: Card[], targetId: string): PeekInfo | null {
  const byId = cardMap(cards);
  const target = byId.get(targetId);
  if (!target) return null;

  const revealed: PeekRevealedCard[] = target.covers
    .map((id) => byId.get(id))
    .filter((card): card is Card => card !== undefined && !card.removed)
    .map((card) => {
      const blockedByOthers = card.blockedBy.filter(
        (id) => id !== target.id && byId.get(id)?.removed === false,
      );
      const dx = card.x - target.x;
      const dy = card.y - target.y;
      return {
        card,
        blockedByOthers,
        willUnlock: blockedByOthers.length === 0,
        dx,
        dy,
        positionLabel: target.zone === 'outer' ? '牌堆下一层' : relativeLabel(dx, dy),
      };
    });

  return {
    target,
    targetLabel: `${cardName(target)} · ${locationLabel(target)}`,
    revealed,
  };
}