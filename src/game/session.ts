import { createDeck, shuffle } from './deck';
import { buildInitialCards } from './layout';
import {
  applyCardState,
  autoFlip,
  canMatch,
  cardMap,
  evaluateStatus,
  isPlayable,
  makeCardStateSnapshot,
} from './rules';
import type {
  Card,
  CardIdentity,
  DivinationInput,
  Mode,
  RemovedCardSnapshot,
  RemovalRecord,
  Session,
} from './types';

export interface ClickResult {
  session: Session;
  removedPair?: [Card, Card];
  toast?: string;
}

export function createSession(
  dealOrder: CardIdentity[],
  mode: Mode,
  now = Date.now(),
): Session {
  return {
    mode,
    dealOrder,
    cards: buildInitialCards(dealOrder),
    selectedId: null,
    history: [],
    removalStack: [],
    elapsedMs: 0,
    runningSince: null,
    winRecorded: false,
    stuckRecorded: false,
    createdAt: now,
  };
}

export function startNewSession(
  mode: Mode,
  random: () => number = Math.random,
  now = Date.now(),
): Session {
  return createSession(shuffle(createDeck(), random), mode, now);
}

export function replaySession(session: Session, now = Date.now()): Session {
  return createSession(session.dealOrder, session.mode, now);
}

export function elapsedNow(session: Session, now = Date.now()): number {
  if (session.runningSince === null) return session.elapsedMs;
  return session.elapsedMs + Math.max(0, now - session.runningSince);
}

function resumeTimer(session: Session, now: number): Session {
  if (session.runningSince !== null) return session;
  return { ...session, runningSince: now };
}

function pauseTimer(session: Session, now: number): Session {
  if (session.runningSince === null) return session;
  const elapsedMs = session.elapsedMs + Math.max(0, now - session.runningSince);
  return { ...session, elapsedMs, runningSince: null };
}

export function resumeSession(session: Session, now = Date.now()): Session {
  const status = evaluateStatus(session.cards);
  const next = { ...session, selectedId: null };
  if (status === 'playing' && next.history.length > 0) {
    return resumeTimer(next, now);
  }
  return next;
}

export function clickCard(session: Session, cardId: string, now = Date.now()): ClickResult {
  if (evaluateStatus(session.cards) !== 'playing') {
    return { session };
  }

  const byId = cardMap(session.cards);
  const card = byId.get(cardId);
  if (!card || !isPlayable(card, byId)) {
    return { session };
  }

  if (session.selectedId === cardId) {
    return { session: { ...session, selectedId: null } };
  }

  if (session.selectedId === null) {
    return { session: { ...session, selectedId: cardId } };
  }

  const selected = byId.get(session.selectedId);
  if (!selected || !isPlayable(selected, byId)) {
    return { session: { ...session, selectedId: cardId } };
  }

  if (canMatch(selected, card)) {
    return {
      session: commitRemoval(session, selected.id, card.id, now),
      removedPair: [selected, card],
    };
  }

  return {
    session: { ...session, selectedId: cardId },
    toast: '这两张不是一对，已改为选中新牌',
  };
}

function toRemovedSnapshot(card: Card): RemovedCardSnapshot {
  return {
    id: card.id,
    rank: card.rank,
    suit: card.suit,
    joker: card.joker,
    dealIndex: card.dealIndex,
    zone: card.zone,
    layer: card.layer,
    row: card.row,
    col: card.col,
    outerIndex: card.outerIndex,
    stackIndex: card.stackIndex,
  };
}

export function commitRemoval(
  session: Session,
  firstId: string,
  secondId: string,
  now = Date.now(),
): Session {
  const byId = cardMap(session.cards);
  const first = byId.get(firstId);
  const second = byId.get(secondId);

  if (!first || !second) throw new Error('找不到要消除的牌');
  if (firstId === secondId) throw new Error('不能消除同一张牌');
  if (!isPlayable(first, byId) || !isPlayable(second, byId)) {
    throw new Error('只能消除当前可操作的明牌');
  }
  if (!canMatch(first, second)) throw new Error('这两张牌不能配对');

  const snapshot = makeCardStateSnapshot(session.cards);
  const removed = session.cards.map((card) =>
    card.id === firstId || card.id === secondId ? { ...card, removed: true } : card,
  );
  const nextCards = autoFlip(removed);
  const history = [...session.history, snapshot];
  const seq = history.length;
  const record: RemovalRecord = {
    seq,
    cardIds: [firstId, secondId],
    cards: [toRemovedSnapshot(first), toRemovedSnapshot(second)],
    removedAt: now,
  };
  const next: Session = {
    ...session,
    cards: nextCards,
    selectedId: null,
    history,
    removalStack: [...session.removalStack, record],
  };

  if (evaluateStatus(nextCards) === 'playing') {
    return resumeTimer(next, now);
  }
  return pauseTimer(next, now);
}

export function undoSession(session: Session, now = Date.now()): Session {
  if (session.history.length === 0) return session;

  const snapshot = session.history[session.history.length - 1];
  const history = session.history.slice(0, -1);
  const removalStack = session.removalStack.slice(0, -1);
  const cards = applyCardState(session.cards, snapshot);
  const next: Session = {
    ...session,
    cards,
    selectedId: null,
    history,
    removalStack,
  };

  if (history.length === 0) {
    return { ...next, elapsedMs: 0, runningSince: null };
  }

  if (evaluateStatus(cards) === 'playing') {
    return { ...pauseTimer(next, now), runningSince: now };
  }
  return pauseTimer(next, now);
}

export function getRemovedCount(session: Session): number {
  return session.cards.filter((card) => card.removed).length;
}

export function getSteps(session: Session): number {
  return session.history.length;
}

export function getDivinationInput(session: Session): DivinationInput {
  return {
    mode: session.mode,
    cards: session.removalStack.flatMap((record) => record.cards),
    sequence: session.removalStack,
    steps: session.history.length,
    elapsedMs: session.elapsedMs,
    won: evaluateStatus(session.cards) === 'won',
  };
}