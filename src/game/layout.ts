import type { Card, CardIdentity } from './types';

export const CARD_WIDTH = 100;
export const CARD_HEIGHT = 140;
export const OUTER_OFFSET = 14;
export const OUTER_GAP = 22;

export const CENTER_X = CARD_WIDTH + OUTER_GAP;
export const CENTER_Y = CARD_HEIGHT + OUTER_OFFSET * 2 + OUTER_GAP;
export const BOARD_WIDTH = CARD_WIDTH * 4 + OUTER_GAP * 2 + CARD_WIDTH * 2;
export const BOARD_HEIGHT = CARD_HEIGHT * 4 + OUTER_GAP * 2 + (CARD_HEIGHT + OUTER_OFFSET * 2) * 2;

const CENTER_TOP = (BOARD_WIDTH - CARD_WIDTH) / 2;
const LEFT_X = 0;
const RIGHT_X = CENTER_X + CARD_WIDTH * 4 + OUTER_GAP;
const TOP_Y = 0;
const MIDDLE_Y = CENTER_Y + (CARD_HEIGHT * 4 - (CARD_HEIGHT + OUTER_OFFSET * 2)) / 2;
const BOTTOM_Y = CENTER_Y + CARD_HEIGHT * 4 + OUTER_GAP;

const OUTER_POSITIONS = [
  { x: LEFT_X, y: TOP_Y },
  { x: CENTER_TOP, y: TOP_Y },
  { x: RIGHT_X, y: TOP_Y },
  { x: RIGHT_X, y: MIDDLE_Y },
  { x: RIGHT_X, y: BOTTOM_Y },
  { x: CENTER_TOP, y: BOTTOM_Y },
  { x: LEFT_X, y: BOTTOM_Y },
  { x: LEFT_X, y: MIDDLE_Y },
];

interface Slot {
  zone: 'center' | 'outer';
  layer: number;
  row: number;
  col: number;
  outerIndex: number;
  stackIndex: number;
  x: number;
  y: number;
  faceUp: boolean;
}

function buildSlots(): Slot[] {
  const slots: Slot[] = [];

  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      slots.push({
        zone: 'center',
        layer: 0,
        row,
        col,
        outerIndex: -1,
        stackIndex: -1,
        x: CENTER_X + col * CARD_WIDTH,
        y: CENTER_Y + row * CARD_HEIGHT,
        faceUp: false,
      });
    }
  }

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      slots.push({
        zone: 'center',
        layer: 1,
        row,
        col,
        outerIndex: -1,
        stackIndex: -1,
        x: CENTER_X + (col + 0.5) * CARD_WIDTH,
        y: CENTER_Y + (row + 0.5) * CARD_HEIGHT,
        faceUp: false,
      });
    }
  }

  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      slots.push({
        zone: 'center',
        layer: 2,
        row,
        col,
        outerIndex: -1,
        stackIndex: -1,
        x: CENTER_X + (col + 1) * CARD_WIDTH,
        y: CENTER_Y + (row + 1) * CARD_HEIGHT,
        faceUp: false,
      });
    }
  }

  slots.push({
    zone: 'center',
    layer: 3,
    row: 0,
    col: 0,
    outerIndex: -1,
    stackIndex: -1,
    x: CENTER_X + 1.5 * CARD_WIDTH,
    y: CENTER_Y + 1.5 * CARD_HEIGHT,
    faceUp: true,
  });

  for (let stackIndex = 0; stackIndex < 3; stackIndex += 1) {
    for (let outerIndex = 0; outerIndex < 8; outerIndex += 1) {
      const position = OUTER_POSITIONS[outerIndex];
      slots.push({
        zone: 'outer',
        layer: stackIndex,
        row: -1,
        col: -1,
        outerIndex,
        stackIndex,
        x: position.x,
        y: position.y + stackIndex * OUTER_OFFSET,
        faceUp: stackIndex === 2,
      });
    }
  }

  return slots;
}

export const DEAL_SLOTS = buildSlots();

function overlap(a: Card, b: Card): boolean {
  const x = Math.min(a.x + CARD_WIDTH, b.x + CARD_WIDTH) - Math.max(a.x, b.x);
  const y = Math.min(a.y + CARD_HEIGHT, b.y + CARD_HEIGHT) - Math.max(a.y, b.y);
  return x > 0.01 && y > 0.01;
}

export function buildInitialCards(dealOrder: CardIdentity[]): Card[] {
  if (dealOrder.length !== 54) {
    throw new Error('牌组必须包含 54 张牌');
  }
  if (new Set(dealOrder.map((identity) => identity.id)).size !== 54) {
    throw new Error('牌 ID 必须唯一');
  }

  const cards: Card[] = dealOrder.map((identity, dealIndex) => {
    const slot = DEAL_SLOTS[dealIndex];
    return {
      ...identity,
      dealIndex,
      zone: slot.zone,
      layer: slot.layer,
      row: slot.row,
      col: slot.col,
      outerIndex: slot.outerIndex,
      stackIndex: slot.stackIndex,
      x: slot.x,
      y: slot.y,
      faceUp: slot.faceUp,
      removed: false,
      blockedBy: [],
      covers: [],
    };
  });

  const byId = new Map(cards.map((card) => [card.id, card]));

  for (const upper of cards) {
    if (upper.zone === 'center') {
      if (upper.layer === 0) continue;
      for (const lower of cards) {
        if (lower.zone !== 'center' || lower.layer !== upper.layer - 1) continue;
        if (!overlap(upper, lower)) continue;
        upper.covers.push(lower.id);
        lower.blockedBy.push(upper.id);
      }
      continue;
    }

    if (upper.stackIndex === 0) continue;
    for (const lower of cards) {
      if (
        lower.zone === 'outer' &&
        lower.outerIndex === upper.outerIndex &&
        lower.stackIndex === upper.stackIndex - 1
      ) {
        upper.covers.push(lower.id);
        lower.blockedBy.push(upper.id);
      }
    }
  }

  for (const card of cards) {
    if (!byId.has(card.id)) {
      throw new Error('牌 ID 重复');
    }
  }

  return cards;
}

export function cardZIndex(card: Card, selected: boolean): number {
  if (selected) return 500;
  return card.zone === 'outer' ? 10 + card.layer * 10 : card.layer * 10;
}