export type PyramidSuit = '♠' | '♥' | '♦' | '♣';
export type PyramidStatus = 'playing' | 'won' | 'lost';

export interface PyramidCard {
  id: string;
  rank: number;
  suit: PyramidSuit;
}

export interface PyramidGame {
  cards: PyramidCard[];
  pyramid: string[][];
  stock: string[];
  waste: string[];
  removed: string[];
  selectedId: string | null;
  passesRemaining: number;
  moves: number;
  status: PyramidStatus;
}

const SUITS: PyramidSuit[] = ['♠', '♥', '♦', '♣'];

export function createPyramidGame(random: () => number = Math.random): PyramidGame {
  const cards = SUITS.flatMap((suit, suitIndex) =>
    Array.from({ length: 13 }, (_, rankIndex) => ({
      id: `${suitIndex}-${rankIndex + 1}`,
      rank: rankIndex + 1,
      suit,
    })),
  );

  for (let index = cards.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [cards[index], cards[swapIndex]] = [cards[swapIndex], cards[index]];
  }

  const pyramid: string[][] = [];
  let cardIndex = 0;
  for (let row = 0; row < 7; row += 1) {
    pyramid.push(cards.slice(cardIndex, cardIndex + row + 1).map((card) => card.id));
    cardIndex += row + 1;
  }

  return {
    cards,
    pyramid,
    stock: cards.slice(cardIndex).map((card) => card.id),
    waste: [],
    removed: [],
    selectedId: null,
    passesRemaining: 1,
    moves: 0,
    status: 'playing',
  };
}

export function isPyramidCardExposed(game: PyramidGame, cardId: string): boolean {
  const removed = new Set(game.removed);

  for (let row = 0; row < game.pyramid.length; row += 1) {
    const col = game.pyramid[row].indexOf(cardId);
    if (col === -1) continue;
    if (removed.has(cardId)) return false;
    if (row === game.pyramid.length - 1) return true;
    return removed.has(game.pyramid[row + 1][col]) && removed.has(game.pyramid[row + 1][col + 1]);
  }
  return false;
}

function isSelectable(game: PyramidGame, cardId: string): boolean {
  return isPyramidCardExposed(game, cardId) || game.waste.at(-1) === cardId;
}

function cardById(game: PyramidGame, cardId: string): PyramidCard | undefined {
  return game.cards.find((card) => card.id === cardId);
}

function hasAvailableMove(game: PyramidGame): boolean {
  const availableIds = game.pyramid.flat().filter((id) => isPyramidCardExposed(game, id));
  const wasteTop = game.waste.at(-1);
  if (wasteTop) availableIds.push(wasteTop);

  const ranks = availableIds
    .map((id) => cardById(game, id)?.rank)
    .filter((rank): rank is number => rank !== undefined);
  if (ranks.includes(13)) return true;

  return ranks.some((rank, index) => ranks.slice(index + 1).some((other) => rank + other === 13));
}

function withUpdatedStatus(game: PyramidGame): PyramidGame {
  if (game.removed.length === game.cards.length) return { ...game, status: 'won' };
  if (
    game.stock.length === 0 &&
    (game.passesRemaining === 0 || game.waste.length === 0) &&
    !hasAvailableMove(game)
  ) {
    return { ...game, status: 'lost' };
  }
  return { ...game, status: 'playing' };
}

function removeCards(game: PyramidGame, cardIds: string[]): PyramidGame {
  const removedSet = new Set(game.removed);
  cardIds.forEach((id) => removedSet.add(id));
  const waste = game.waste.filter((id) => !removedSet.has(id));
  return withUpdatedStatus({
    ...game,
    waste,
    removed: [...removedSet],
    selectedId: null,
    moves: game.moves + 1,
  });
}

export function selectPyramidCard(game: PyramidGame, cardId: string): PyramidGame {
  if (game.status !== 'playing' || !isSelectable(game, cardId)) return game;

  const clicked = cardById(game, cardId);
  if (!clicked) return game;
  if (clicked.rank === 13) return removeCards(game, [cardId]);

  if (!game.selectedId) return { ...game, selectedId: cardId };
  if (game.selectedId === cardId) return { ...game, selectedId: null };

  const selected = cardById(game, game.selectedId);
  if (selected && selected.rank + clicked.rank === 13) {
    return removeCards(game, [game.selectedId, cardId]);
  }

  return { ...game, selectedId: cardId };
}

export function drawPyramidStock(game: PyramidGame): PyramidGame {
  if (game.status !== 'playing' || game.stock.length === 0) return game;

  const cardId = game.stock.at(-1)!;
  return withUpdatedStatus({
    ...game,
    stock: game.stock.slice(0, -1),
    waste: [...game.waste, cardId],
    selectedId: null,
    moves: game.moves + 1,
  });
}

export function recyclePyramidStock(game: PyramidGame): PyramidGame {
  if (
    game.status !== 'playing' ||
    game.stock.length > 0 ||
    game.waste.length === 0 ||
    game.passesRemaining === 0
  ) {
    return game;
  }

  return withUpdatedStatus({
    ...game,
    stock: [...game.waste].reverse(),
    waste: [],
    selectedId: null,
    passesRemaining: game.passesRemaining - 1,
    moves: game.moves + 1,
  });
}

