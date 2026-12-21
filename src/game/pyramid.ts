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

export function isWasteCardEndpoint(game: PyramidGame, cardId: string): boolean {
  const index = game.waste.indexOf(cardId);
  return index !== -1 && (index === 0 || index === game.waste.length - 1);
}

export function isWasteCardSelectable(game: PyramidGame, cardId: string): boolean {
  const index = game.waste.indexOf(cardId);
  if (index === -1) return false;
  const card = cardById(game, cardId);
  if (card?.rank === 13) return isWasteCardEndpoint(game, cardId);
  return true;
}

function isSelectable(game: PyramidGame, cardId: string): boolean {
  return isPyramidCardExposed(game, cardId) || isWasteCardSelectable(game, cardId);
}

function cardById(game: PyramidGame, cardId: string): PyramidCard | undefined {
  return game.cards.find((card) => card.id === cardId);
}

function hasAvailableMove(game: PyramidGame): boolean {
  const exposedIds = game.pyramid.flat().filter((id) => isPyramidCardExposed(game, id));
  const tableRanks = exposedIds
    .map((id) => cardById(game, id)?.rank)
    .filter((rank): rank is number => rank !== undefined);
  if (tableRanks.includes(13)) return true;
  if (tableRanks.some((rank, index) => tableRanks.slice(index + 1).some((other) => rank + other === 13))) {
    return true;
  }

  const wasteRanks = game.waste
    .map((id) => cardById(game, id)?.rank)
    .filter((rank): rank is number => rank !== undefined);
  if (wasteRanks.some((rank, index) => index < wasteRanks.length - 1 && rank + wasteRanks[index + 1] === 13)) {
    return true;
  }
  if (
    wasteRanks.length > 1 &&
    wasteRanks[0] + wasteRanks[wasteRanks.length - 1] === 13
  ) {
    return true;
  }

  const endpointIds = game.waste.length === 1
    ? [game.waste[0]]
    : [game.waste[0], game.waste.at(-1)].filter((id): id is string => id !== undefined);
  const endpointRanks = endpointIds
    .map((id) => cardById(game, id)?.rank)
    .filter((rank): rank is number => rank !== undefined);
  if (endpointRanks.includes(13)) return true;

  return endpointRanks.some((rank) => tableRanks.some((other) => rank + other === 13));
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
  const clickedIsWaste = game.waste.includes(cardId);
  if (clicked.rank === 13) {
    if (clickedIsWaste && !isWasteCardEndpoint(game, cardId)) return game;
    return removeCards(game, [cardId]);
  }

  if (!game.selectedId) return { ...game, selectedId: cardId };
  if (game.selectedId === cardId) return { ...game, selectedId: null };

  const selected = cardById(game, game.selectedId);
  const selectedIsWaste = game.waste.includes(game.selectedId);
  const wastePairAccessible =
    selectedIsWaste &&
    clickedIsWaste &&
    (Math.abs(game.waste.indexOf(game.selectedId) - game.waste.indexOf(cardId)) === 1 ||
      (isWasteCardEndpoint(game, game.selectedId) && isWasteCardEndpoint(game, cardId)));
  const wasteAndTablePair =
    (selectedIsWaste &&
      !clickedIsWaste &&
      isWasteCardEndpoint(game, game.selectedId) &&
      isPyramidCardExposed(game, cardId)) ||
    (clickedIsWaste &&
      !selectedIsWaste &&
      isWasteCardEndpoint(game, cardId) &&
      isPyramidCardExposed(game, game.selectedId));
  const tablePair =
    !selectedIsWaste &&
    !clickedIsWaste &&
    isPyramidCardExposed(game, game.selectedId) &&
    isPyramidCardExposed(game, cardId);
  if (
    selected &&
    selected.rank + clicked.rank === 13 &&
    (wastePairAccessible || wasteAndTablePair || tablePair)
  ) {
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

