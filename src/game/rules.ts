import type { Card, Status } from './types';

export function cardMap(cards: Card[]): Map<string, Card> {
  return new Map(cards.map((card) => [card.id, card]));
}

export function isPlayable(card: Card, byId: Map<string, Card>): boolean {
  if (card.removed || !card.faceUp) return false;
  return card.blockedBy.every((id) => byId.get(id)?.removed === true);
}

export function canMatch(a: Card, b: Card): boolean {
  if (a.id === b.id) return false;
  const aJoker = a.joker !== null;
  const bJoker = b.joker !== null;
  if (aJoker || bJoker) return aJoker && bJoker;
  return a.rank === b.rank;
}

export function autoFlip(cards: Card[]): Card[] {
  const byId = cardMap(cards);
  let changed = false;
  const next = cards.map((card) => {
    if (card.removed || card.faceUp) return card;
    if (card.blockedBy.every((id) => byId.get(id)?.removed === true)) {
      changed = true;
      return { ...card, faceUp: true };
    }
    return card;
  });
  return changed ? next : cards;
}

export function getPlayableCards(cards: Card[]): Card[] {
  const byId = cardMap(cards);
  return cards.filter((card) => isPlayable(card, byId));
}

export function findPlayablePair(cards: Card[]): [Card, Card] | null {
  const playable = getPlayableCards(cards);
  for (let i = 0; i < playable.length; i += 1) {
    for (let j = i + 1; j < playable.length; j += 1) {
      if (canMatch(playable[i], playable[j])) {
        return [playable[i], playable[j]];
      }
    }
  }
  return null;
}

export function evaluateStatus(cards: Card[]): Status {
  if (cards.every((card) => card.removed)) return 'won';
  if (!findPlayablePair(cards)) return 'stuck';
  return 'playing';
}

export function applyCardState(
  cards: Card[],
  state: { faceUpIds: string[]; removedIds: string[] },
): Card[] {
  const faceUp = new Set(state.faceUpIds);
  const removed = new Set(state.removedIds);
  return cards.map((card) => {
    const nextFaceUp = faceUp.has(card.id);
    const nextRemoved = removed.has(card.id);
    if (card.faceUp === nextFaceUp && card.removed === nextRemoved) return card;
    return { ...card, faceUp: nextFaceUp, removed: nextRemoved };
  });
}

export function makeCardStateSnapshot(cards: Card[]): {
  faceUpIds: string[];
  removedIds: string[];
} {
  return {
    faceUpIds: cards.filter((card) => card.faceUp).map((card) => card.id),
    removedIds: cards.filter((card) => card.removed).map((card) => card.id),
  };
}