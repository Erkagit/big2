import { Card, ComboType, TablePlay } from "./types";
import { RANK_ORDER, SUIT_ORDER } from "./constants";

function rankIndex(rank: string): number { return RANK_ORDER.indexOf(rank as never); }
function suitIndex(suit: string): number { return SUIT_ORDER.indexOf(suit as never); }
function cardStrength(c: Card): number { return rankIndex(c.rank) * 4 + suitIndex(c.suit); }

export function detectComboType(cards: Card[]): ComboType | null {
  if (cards.length === 1) return "single";
  if (cards.length === 2) {
    if (cards[0].rank === cards[1].rank) return "pair";
    return null;
  }
  if (cards.length === 3) {
    if (cards[0].rank === cards[1].rank && cards[1].rank === cards[2].rank) return "triple";
    return null;
  }
  if (cards.length === 5) return detect5Card(cards);
  return null;
}

function detect5Card(cards: Card[]): ComboType | null {
  const sorted = [...cards].sort((a, b) => rankIndex(a.rank) - rankIndex(b.rank));
  const isFlush = sorted.every(c => c.suit === sorted[0].suit);
  const ranks = sorted.map(c => rankIndex(c.rank));
  const isStraight = ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1);
  const rankGroups = new Map<string, number>();
  for (const c of cards) rankGroups.set(c.rank, (rankGroups.get(c.rank) || 0) + 1);
  const counts = [...rankGroups.values()].sort((a, b) => b - a);

  if (isFlush && isStraight) return "straight_flush";
  if (counts[0] === 4) return "four_of_a_kind";
  if (counts[0] === 3 && counts[1] === 2) return "full_house";
  if (isFlush) return "flush";
  if (isStraight) return "straight";
  return null;
}

export function computeStrengthKey(cards: Card[], comboType: ComboType): string {
  const sorted = [...cards].sort((a, b) => cardStrength(b) - cardStrength(a));
  switch (comboType) {
    case "single":
    case "pair":
    case "triple":
    case "straight":
    case "flush":
    case "straight_flush": {
      const best = sorted[0];
      return String(cardStrength(best)).padStart(3, "0");
    }
    case "full_house": {
      const rankGroups = new Map<string, Card[]>();
      for (const c of cards) {
        if (!rankGroups.has(c.rank)) rankGroups.set(c.rank, []);
        rankGroups.get(c.rank)!.push(c);
      }
      let tripleRank = "";
      for (const [rank, cs] of rankGroups) {
        if (cs.length === 3) tripleRank = rank;
      }
      return String(RANK_ORDER.indexOf(tripleRank as never) * 4).padStart(3, "0");
    }
    case "four_of_a_kind": {
      const rankGroups = new Map<string, Card[]>();
      for (const c of cards) {
        if (!rankGroups.has(c.rank)) rankGroups.set(c.rank, []);
        rankGroups.get(c.rank)!.push(c);
      }
      let quadRank = "";
      for (const [rank, cs] of rankGroups) {
        if (cs.length === 4) quadRank = rank;
      }
      return String(RANK_ORDER.indexOf(quadRank as never) * 4).padStart(3, "0");
    }
  }
}

export function buildTablePlay(playerId: string, cards: Card[]): TablePlay | null {
  const comboType = detectComboType(cards);
  if (!comboType) return null;
  const comboLength = cards.length as 1 | 2 | 3 | 5;
  const strengthKey = computeStrengthKey(cards, comboType);
  return { playerId, cardIds: cards.map(c => c.id), cards, comboType, comboLength, strengthKey };
}
