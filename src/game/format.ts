import type { CardIdentity, Mode, Rank, Suit } from './types';

const SUIT_SYMBOL: Record<Suit, string> = {
  spade: '♠',
  heart: '♥',
  club: '♣',
  diamond: '♦',
};

const SUIT_NAME: Record<Suit, string> = {
  spade: '黑桃',
  heart: '红桃',
  club: '梅花',
  diamond: '方块',
};

const RANK_LABEL: Partial<Record<Rank, string>> = {
  BIG: '大王',
  SMALL: '小王',
};

const OUTER_LABELS = ['西北', '正北', '东北', '正东', '东南', '正南', '西南', '正西'];

export function suitSymbol(card: CardIdentity): string {
  return card.suit === 'joker' ? '★' : SUIT_SYMBOL[card.suit];
}

export function isRedCard(card: CardIdentity): boolean {
  return card.joker === 'big' || card.suit === 'heart' || card.suit === 'diamond';
}

export function rankLabel(card: CardIdentity): string {
  return RANK_LABEL[card.rank] ?? card.rank;
}

export function cardName(card: CardIdentity): string {
  if (card.joker) return card.joker === 'big' ? '大王' : '小王';
  return `${SUIT_NAME[card.suit as Suit]}${card.rank}`;
}

export function outerPositionLabel(index: number): string {
  return OUTER_LABELS[index] ?? '外围';
}

export function locationLabel(card: {
  zone: 'center' | 'outer';
  layer: number;
  outerIndex: number;
}): string {
  if (card.zone === 'outer') return `外围·${outerPositionLabel(card.outerIndex)}`;
  return `中心第${card.layer + 1}层`;
}

export function modeLabel(mode: Mode): string {
  return mode === 'strict' ? '严格模式' : '窥牌模式';
}

export function formatDuration(ms: number): string {
  const safe = Number.isFinite(ms) && ms > 0 ? ms : 0;
  const totalSeconds = Math.floor(safe / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  if (hours > 0) return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function percentLabel(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0%';
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}