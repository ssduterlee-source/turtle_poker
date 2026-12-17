import { createDeck } from './deck';
import { buildInitialCards } from './layout';
import { elapsedNow } from './session';
import { createEmptyStats, normalizeStats, type Stats } from './stats';
import type {
  CardIdentity,
  CardStateSnapshot,
  RemovalRecord,
  Session,
} from './types';

const APP_NAMESPACE = 'wangbazhen:v1';

export interface LoadResult<T> {
  value: T | null;
  corrupted: boolean;
}

interface StoredSession {
  version: 1;
  mode: Session['mode'];
  dealOrder: CardIdentity[];
  faceUpIds: string[];
  removedIds: string[];
  history: CardStateSnapshot[];
  removalStack: RemovalRecord[];
  elapsedMs: number;
  winRecorded: boolean;
  stuckRecorded: boolean;
  createdAt: number;
}

export function storageKeys(base = import.meta.env.BASE_URL || '/') {
  return {
    session: `${APP_NAMESPACE}:session:${base}`,
    stats: `${APP_NAMESPACE}:stats:${base}`,
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isCardIdentity(value: unknown): value is CardIdentity {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.rank === 'string' &&
    typeof item.suit === 'string' &&
    (item.joker === null || typeof item.joker === 'string')
  );
}

function isSnapshot(value: unknown): value is CardStateSnapshot {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return isStringArray(item.faceUpIds) && isStringArray(item.removedIds);
}

function isRemovedCardSnapshot(value: unknown): boolean {
  if (!isCardIdentity(value)) return false;
  const item = value as unknown as Record<string, unknown>;
  return (
    typeof item.dealIndex === 'number' &&
    (item.zone === 'center' || item.zone === 'outer') &&
    typeof item.layer === 'number' &&
    typeof item.row === 'number' &&
    typeof item.col === 'number' &&
    typeof item.outerIndex === 'number' &&
    typeof item.stackIndex === 'number'
  );
}

function isRemovalRecord(value: unknown): value is RemovalRecord {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.seq === 'number' &&
    isStringArray(item.cardIds) &&
    item.cardIds.length === 2 &&
    Array.isArray(item.cards) &&
    item.cards.length === 2 &&
    item.cards.every(isRemovedCardSnapshot) &&
    typeof item.removedAt === 'number'
  );
}

export function serializeSession(session: Session, now = Date.now()): StoredSession {
  return {
    version: 1,
    mode: session.mode,
    dealOrder: session.dealOrder,
    faceUpIds: session.cards.filter((card) => card.faceUp).map((card) => card.id),
    removedIds: session.cards.filter((card) => card.removed).map((card) => card.id),
    history: session.history,
    removalStack: session.removalStack,
    elapsedMs: elapsedNow(session, now),
    winRecorded: session.winRecorded,
    stuckRecorded: session.stuckRecorded,
    createdAt: session.createdAt,
  };
}

export function deserializeSession(raw: unknown): Session | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== 1) return null;
  if (value.mode !== 'strict' && value.mode !== 'peek') return null;
  if (!Array.isArray(value.dealOrder) || value.dealOrder.length !== 54) return null;

  const canonical = new Map(createDeck().map((card) => [card.id, card]));
  const dealIds = new Set<string>();
  const dealOrder: CardIdentity[] = [];
  for (const item of value.dealOrder) {
    if (!isCardIdentity(item)) return null;
    const original = canonical.get(item.id);
    if (!original || dealIds.has(item.id)) return null;
    dealIds.add(item.id);
    dealOrder.push(original);
  }
  if (dealOrder.length !== 54) return null;

  if (!isStringArray(value.faceUpIds) || !isStringArray(value.removedIds)) return null;
  const faceUpIds = [...new Set(value.faceUpIds)];
  const removedIds = [...new Set(value.removedIds)];
  if (!faceUpIds.every((id) => dealIds.has(id))) return null;
  if (!removedIds.every((id) => dealIds.has(id))) return null;

  if (!Array.isArray(value.history) || value.history.length > 27) return null;
  const history: CardStateSnapshot[] = [];
  for (let index = 0; index < value.history.length; index += 1) {
    const item = value.history[index];
    if (!isSnapshot(item)) return null;
    if (!item.faceUpIds.every((id) => dealIds.has(id))) return null;
    if (!item.removedIds.every((id) => dealIds.has(id))) return null;
    const snapshot: CardStateSnapshot = {
      faceUpIds: [...new Set(item.faceUpIds)],
      removedIds: [...new Set(item.removedIds)],
    };
    if (snapshot.removedIds.length !== index * 2) return null;
    history.push(snapshot);
  }

  if (!Array.isArray(value.removalStack) || value.removalStack.length !== history.length) {
    return null;
  }
  if (!value.removalStack.every(isRemovalRecord)) return null;
  if (removedIds.length !== history.length * 2) return null;
  const faceUpSet = new Set(faceUpIds);
  if (!removedIds.every((id) => faceUpSet.has(id))) return null;

  const removalStack = value.removalStack as RemovalRecord[];
  const removedFromStack: string[] = [];
  for (let index = 0; index < removalStack.length; index += 1) {
    const record = removalStack[index];
    if (record.seq !== index + 1) return null;
    if (!record.cardIds.every((id) => dealIds.has(id))) return null;
    if (
      record.cards[0].id !== record.cardIds[0] ||
      record.cards[1].id !== record.cardIds[1]
    ) {
      return null;
    }
    removedFromStack.push(...record.cardIds);
  }
  const removedFromStackSet = new Set(removedFromStack);
  if (removedFromStackSet.size !== removedIds.length) return null;
  if (!removedIds.every((id) => removedFromStackSet.has(id))) return null;

  if (typeof value.elapsedMs !== 'number' || !Number.isFinite(value.elapsedMs)) return null;
  if (typeof value.createdAt !== 'number' || !Number.isFinite(value.createdAt)) return null;

  const faceUp = new Set(faceUpIds);
  const removed = new Set(removedIds);
  const cards = buildInitialCards(dealOrder).map((card) => ({
    ...card,
    faceUp: faceUp.has(card.id),
    removed: removed.has(card.id),
  }));

  return {
    mode: value.mode,
    dealOrder,
    cards,
    selectedId: null,
    history,
    removalStack,
    elapsedMs: Math.max(0, value.elapsedMs),
    runningSince: null,
    winRecorded: value.winRecorded === true,
    stuckRecorded: value.stuckRecorded === true,
    createdAt: value.createdAt,
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSession(): LoadResult<Session> {
  const storage = getStorage();
  if (!storage) return { value: null, corrupted: false };
  const key = storageKeys().session;
  try {
    const raw = storage.getItem(key);
    if (!raw) return { value: null, corrupted: false };
    const session = deserializeSession(JSON.parse(raw));
    if (!session) {
      storage.removeItem(key);
      return { value: null, corrupted: true };
    }
    return { value: session, corrupted: false };
  } catch {
    storage.removeItem(key);
    return { value: null, corrupted: true };
  }
}

export function saveSession(session: Session, now = Date.now()): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(storageKeys().session, JSON.stringify(serializeSession(session, now)));
  } catch {
    // 存储不可用时静默降级，游戏仍可继续
  }
}

export function clearSession(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(storageKeys().session);
  } catch {
    // ignore
  }
}

export function loadStats(): LoadResult<Stats> {
  const storage = getStorage();
  if (!storage) return { value: createEmptyStats(), corrupted: false };
  const key = storageKeys().stats;
  try {
    const raw = storage.getItem(key);
    if (!raw) return { value: createEmptyStats(), corrupted: false };
    const stats = normalizeStats(JSON.parse(raw));
    if (!stats) {
      storage.removeItem(key);
      return { value: createEmptyStats(), corrupted: true };
    }
    return { value: stats, corrupted: false };
  } catch {
    storage.removeItem(key);
    return { value: createEmptyStats(), corrupted: true };
  }
}

export function saveStats(stats: Stats): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(storageKeys().stats, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

export function clearStats(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(storageKeys().stats);
  } catch {
    // ignore
  }
}