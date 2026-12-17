import { elapsedNow, getSteps } from './session';
import { evaluateStatus } from './rules';
import type { Mode, Session } from './types';

export interface LastResult {
  result: 'win' | 'stuck' | 'abandon';
  mode: Mode;
  timeMs: number;
  steps: number;
  at: number;
}

export interface Stats {
  version: 1;
  played: number;
  wins: number;
  stuck: number;
  abandoned: number;
  bestTimeMs: number | null;
  bestSteps: number | null;
  lastResult: LastResult | null;
}

export function createEmptyStats(): Stats {
  return {
    version: 1,
    played: 0,
    wins: 0,
    stuck: 0,
    abandoned: 0,
    bestTimeMs: null,
    bestSteps: null,
    lastResult: null,
  };
}

export function recordGameStart(stats: Stats): Stats {
  return { ...stats, played: stats.played + 1 };
}

export function recordWin(
  stats: Stats,
  result: Pick<LastResult, 'mode' | 'timeMs' | 'steps' | 'at'>,
): Stats {
  const bestTimeMs =
    result.timeMs > 0 && (stats.bestTimeMs === null || result.timeMs < stats.bestTimeMs)
      ? result.timeMs
      : stats.bestTimeMs;
  const bestSteps =
    result.steps > 0 && (stats.bestSteps === null || result.steps < stats.bestSteps)
      ? result.steps
      : stats.bestSteps;
  return {
    ...stats,
    wins: stats.wins + 1,
    bestTimeMs,
    bestSteps,
    lastResult: { ...result, result: 'win' },
  };
}

export function recordStuck(
  stats: Stats,
  result: Pick<LastResult, 'mode' | 'timeMs' | 'steps' | 'at'>,
): Stats {
  return {
    ...stats,
    stuck: stats.stuck + 1,
    lastResult: { ...result, result: 'stuck' },
  };
}

export function recordAbandon(
  stats: Stats,
  result: Pick<LastResult, 'mode' | 'timeMs' | 'steps' | 'at'>,
): Stats {
  return {
    ...stats,
    abandoned: stats.abandoned + 1,
    lastResult: { ...result, result: 'abandon' },
  };
}

export function winRate(stats: Stats): number {
  if (stats.played <= 0) return 0;
  return (stats.wins / stats.played) * 100;
}

export function settleSessionOutcome(
  session: Session,
  stats: Stats,
  now = Date.now(),
): { session: Session; stats: Stats } {
  const status = evaluateStatus(session.cards);
  if (status === 'won' && !session.winRecorded) {
    return {
      session: { ...session, winRecorded: true },
      stats: recordWin(stats, {
        mode: session.mode,
        timeMs: elapsedNow(session, now),
        steps: getSteps(session),
        at: now,
      }),
    };
  }

  if (status === 'stuck' && !session.stuckRecorded) {
    return {
      session: { ...session, stuckRecorded: true },
      stats: recordStuck(stats, {
        mode: session.mode,
        timeMs: elapsedNow(session, now),
        steps: getSteps(session),
        at: now,
      }),
    };
  }

  return { session, stats };
}

export function normalizeStats(raw: unknown): Stats | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== 1) return null;

  const numberOrZero = (input: unknown): number =>
    typeof input === 'number' && Number.isFinite(input) && input >= 0 ? Math.floor(input) : 0;
  const nullablePositive = (input: unknown): number | null =>
    typeof input === 'number' && Number.isFinite(input) && input > 0 ? input : null;

  const lastResultRaw = value.lastResult;
  let lastResult: LastResult | null = null;
  if (lastResultRaw && typeof lastResultRaw === 'object') {
    const item = lastResultRaw as Record<string, unknown>;
    if (
      (item.result === 'win' || item.result === 'stuck' || item.result === 'abandon') &&
      (item.mode === 'strict' || item.mode === 'peek')
    ) {
      lastResult = {
        result: item.result,
        mode: item.mode,
        timeMs: numberOrZero(item.timeMs),
        steps: numberOrZero(item.steps),
        at: numberOrZero(item.at),
      };
    }
  }

  return {
    version: 1,
    played: numberOrZero(value.played),
    wins: numberOrZero(value.wins),
    stuck: numberOrZero(value.stuck),
    abandoned: numberOrZero(value.abandoned),
    bestTimeMs: nullablePositive(value.bestTimeMs),
    bestSteps: nullablePositive(value.bestSteps),
    lastResult,
  };
}