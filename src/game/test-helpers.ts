import { createDeck } from './deck';
import { buildInitialCards } from './layout';
import { createSession } from './session';
import type { Card, CardIdentity, Rank, Session } from './types';

const SOLVABLE_PAIR_SLOT_IDS: Array<[string, string]> = [
  ['club-4', 'diamond-8'],
  ['heart-K', 'club-A'],
  ['heart-4', 'heart-5'],
  ['spade-A', 'spade-2'],
  ['heart-6', 'club-2'],
  ['spade-3', 'spade-4'],
  ['heart-7', 'heart-10'],
  ['spade-5', 'spade-9'],
  ['spade-K', 'club-3'],
  ['heart-8', 'heart-9'],
  ['spade-6', 'spade-7'],
  ['spade-8', 'heart-J'],
  ['spade-10', 'heart-A'],
  ['heart-Q', 'club-K'],
  ['spade-J', 'spade-Q'],
  ['heart-2', 'heart-3'],
  ['club-5', 'diamond-9'],
  ['diamond-A', 'diamond-10'],
  ['club-6', 'diamond-2'],
  ['club-7', 'diamond-J'],
  ['diamond-3', 'diamond-Q'],
  ['club-8', 'diamond-4'],
  ['club-9', 'diamond-K'],
  ['diamond-5', 'joker-big'],
  ['club-10', 'joker-small'],
  ['diamond-6', 'diamond-7'],
  ['club-J', 'club-Q'],
];

export function buildSolvableDeal(): {
  dealOrder: CardIdentity[];
  slotPairs: Array<[number, number]>;
} {
  const base = buildInitialCards(createDeck());
  const dealIndexById = new Map(base.map((card) => [card.id, card.dealIndex]));
  const slotPairs = SOLVABLE_PAIR_SLOT_IDS.map(([first, second]) => {
    const a = dealIndexById.get(first);
    const b = dealIndexById.get(second);
    if (a === undefined || b === undefined) throw new Error('可解牌序引用了不存在的牌');
    return [a, b] as [number, number];
  });

  const deck = createDeck();
  const ranks: Rank[] = [
    'A',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    'J',
    'Q',
    'K',
  ];
  const identityPairs: Array<[CardIdentity, CardIdentity]> = [];
  for (const rank of ranks) {
    const group = deck.filter((card) => card.rank === rank);
    if (group.length !== 4) throw new Error('测试牌组数量异常');
    identityPairs.push([group[0], group[1]]);
    identityPairs.push([group[2], group[3]]);
  }
  identityPairs.push([deck.find((card) => card.joker === 'big')!, deck.find((card) => card.joker === 'small')!]);

  const assignment = new Map<number, CardIdentity>();
  slotPairs.forEach(([first, second], index) => {
    assignment.set(first, identityPairs[index][0]);
    assignment.set(second, identityPairs[index][1]);
  });

  const dealOrder: CardIdentity[] = [];
  for (let index = 0; index < 54; index += 1) {
    const card = assignment.get(index);
    if (!card) throw new Error('可解牌序没有覆盖全部位置');
    dealOrder.push(card);
  }

  return { dealOrder, slotPairs };
}

export function deckWithFaceUpPair(): CardIdentity[] {
  const all = createDeck();
  const first = all.find((card) => card.id === 'spade-A');
  const second = all.find((card) => card.id === 'heart-A');
  if (!first || !second) throw new Error('测试牌组缺少 A');

  const rest = all.filter((card) => card.id !== first.id && card.id !== second.id);
  const order: CardIdentity[] = [];
  let restIndex = 0;
  for (let index = 0; index < 54; index += 1) {
    if (index === 29) {
      order.push(first);
    } else if (index === 46) {
      order.push(second);
    } else {
      order.push(rest[restIndex]);
      restIndex += 1;
    }
  }
  return order;
}

export function sessionWithRemaining(
  remainingIds: string[],
  faceUp = true,
  dealOrder: CardIdentity[] = createDeck(),
): Session {
  const base = createSession(dealOrder, 'peek');
  const remaining = new Set(remainingIds);
  const cards: Card[] = base.cards.map((card) => {
    if (remaining.has(card.id)) {
      return { ...card, faceUp, removed: false, blockedBy: [] };
    }
    return { ...card, faceUp: true, removed: true };
  });
  return { ...base, cards };
}

export function idsForRank(rank: string, count: number): string[] {
  return createDeck()
    .filter((card) => card.rank === rank)
    .slice(0, count)
    .map((card) => card.id);
}

export function cardAtDealIndex(session: Session, index: number): Card {
  const card = session.cards.find((item) => item.dealIndex === index);
  if (!card) throw new Error(`找不到发牌序号 ${index}`);
  return card;
}

export function faceUpIds(session: Session): string[] {
  return session.cards
    .filter((card) => card.faceUp)
    .map((card) => card.id)
    .sort();
}

export function removedIds(session: Session): string[] {
  return session.cards
    .filter((card) => card.removed)
    .map((card) => card.id)
    .sort();
}