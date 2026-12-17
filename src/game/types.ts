export type Mode = 'strict' | 'peek';

export type Status = 'playing' | 'won' | 'stuck';

export type Suit = 'spade' | 'heart' | 'club' | 'diamond';

export type JokerKind = 'big' | 'small';

export type Rank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K'
  | 'BIG'
  | 'SMALL';

export interface CardIdentity {
  id: string;
  rank: Rank;
  suit: Suit | 'joker';
  joker: JokerKind | null;
}

export interface Card extends CardIdentity {
  dealIndex: number;
  zone: 'center' | 'outer';
  layer: number;
  row: number;
  col: number;
  outerIndex: number;
  stackIndex: number;
  x: number;
  y: number;
  faceUp: boolean;
  removed: boolean;
  blockedBy: string[];
  covers: string[];
}

export interface CardStateSnapshot {
  faceUpIds: string[];
  removedIds: string[];
}

export interface RemovedCardSnapshot extends CardIdentity {
  dealIndex: number;
  zone: 'center' | 'outer';
  layer: number;
  row: number;
  col: number;
  outerIndex: number;
  stackIndex: number;
}

export interface RemovalRecord {
  seq: number;
  cardIds: [string, string];
  cards: [RemovedCardSnapshot, RemovedCardSnapshot];
  removedAt: number;
}

export interface Session {
  mode: Mode;
  dealOrder: CardIdentity[];
  cards: Card[];
  selectedId: string | null;
  history: CardStateSnapshot[];
  removalStack: RemovalRecord[];
  elapsedMs: number;
  runningSince: number | null;
  winRecorded: boolean;
  stuckRecorded: boolean;
  createdAt: number;
}

export interface DivinationInput {
  mode: Mode;
  cards: RemovedCardSnapshot[];
  sequence: RemovalRecord[];
  steps: number;
  elapsedMs: number;
  won: boolean;
}