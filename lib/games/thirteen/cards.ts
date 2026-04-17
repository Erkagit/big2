import { Card } from "./types";
import { RANK_ORDER, SUIT_ORDER } from "./constants";

export function createDeck(): Card[] {
  const cards: Card[] = [];
  for (const suit of SUIT_ORDER) {
    for (const rank of RANK_ORDER) {
      cards.push({ id: `${rank}_${suit}`, suit, rank });
    }
  }
  return cards;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const arr = [...deck];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function dealToPlayers(deck: Card[], playerIds: string[]): Map<string, Card[]> {
  const result = new Map<string, Card[]>();
  playerIds.forEach(id => result.set(id, []));
  deck.forEach((card, i) => {
    const playerId = playerIds[i % playerIds.length];
    result.get(playerId)!.push(card);
  });
  return result;
}

export function cardStrength(card: Card): number {
  const ri = RANK_ORDER.indexOf(card.rank);
  const si = SUIT_ORDER.indexOf(card.suit);
  return ri * 4 + si;
}

export function sortCards(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => cardStrength(a) - cardStrength(b));
}

export function findStartingPlayer(hands: Map<string, Card[]>): string {
  for (const [playerId, cards] of hands) {
    if (cards.some(c => c.rank === "3" && c.suit === "diamonds")) return playerId;
  }
  throw new Error("No player has 3 of diamonds");
}
