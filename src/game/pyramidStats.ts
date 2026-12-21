export interface PyramidStats {
  played: number;
  wins: number;
  losses: number;
  bestMoves: number | null;
}

const STORAGE_KEY = `turtle_poker:pyramid_stats:v1:${import.meta.env.BASE_URL || '/'}`;

export function createEmptyPyramidStats(): PyramidStats {
  return { played: 0, wins: 0, losses: 0, bestMoves: null };
}

function isCounter(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function normalizePyramidStats(value: unknown): PyramidStats | null {
  if (!value || typeof value !== 'object') return null;
  const stats = value as Record<string, unknown>;
  if (
    !isCounter(stats.played) ||
    !isCounter(stats.wins) ||
    !isCounter(stats.losses) ||
    !(stats.bestMoves === null || (isCounter(stats.bestMoves) && stats.bestMoves > 0)) ||
    stats.wins + stats.losses > stats.played
  ) {
    return null;
  }
  return {
    played: stats.played,
    wins: stats.wins,
    losses: stats.losses,
    bestMoves: stats.bestMoves,
  };
}

export function recordPyramidStart(stats: PyramidStats): PyramidStats {
  return { ...stats, played: stats.played + 1 };
}

export function recordPyramidResult(
  stats: PyramidStats,
  result: 'win' | 'loss',
  moves: number,
): PyramidStats {
  if (result === 'loss') return { ...stats, losses: stats.losses + 1 };
  return {
    ...stats,
    wins: stats.wins + 1,
    bestMoves:
      moves > 0 && (stats.bestMoves === null || moves < stats.bestMoves)
        ? moves
        : stats.bestMoves,
  };
}

export function loadPyramidStats(): { stats: PyramidStats; corrupted: boolean } {
  if (typeof window === 'undefined') return { stats: createEmptyPyramidStats(), corrupted: false };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { stats: createEmptyPyramidStats(), corrupted: false };
    const stats = normalizePyramidStats(JSON.parse(raw));
    if (stats) return { stats, corrupted: false };
    window.localStorage.removeItem(STORAGE_KEY);
    return { stats: createEmptyPyramidStats(), corrupted: true };
  } catch (error) {
    console.warn('无法读取七层塔牌局记录', error);
    return { stats: createEmptyPyramidStats(), corrupted: true };
  }
}

export function savePyramidStats(stats: PyramidStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (error) {
    console.warn('无法保存七层塔牌局记录', error);
  }
}
