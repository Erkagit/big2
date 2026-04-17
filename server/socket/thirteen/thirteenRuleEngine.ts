import { Card, TablePlay } from "../../../lib/games/thirteen/types";
import { buildTablePlay } from "../../../lib/games/thirteen/combinations";
import { isHigherPlay } from "../../../lib/games/thirteen/compare";

export interface PlayValidationResult {
  valid: boolean;
  reason?: string;
  tablePlay?: TablePlay;
}

export function validatePlay(
  playerId: string,
  cardIds: string[],
  allCards: Map<string, Card>,
  playerCardIds: string[],
  currentTablePlay: TablePlay | null,
  isFirstPlayOfMatch: boolean,
  currentPlayerId: string
): PlayValidationResult {
  if (playerId !== currentPlayerId) return { valid: false, reason: "Not your turn" };
  if (cardIds.length === 0) return { valid: false, reason: "No cards selected" };

  for (const id of cardIds) {
    if (!playerCardIds.includes(id)) return { valid: false, reason: `Card ${id} not in hand` };
  }

  const cards = cardIds.map(id => allCards.get(id)!);
  if (cards.some(c => !c)) return { valid: false, reason: "Unknown card" };

  const tablePlay = buildTablePlay(playerId, cards);
  if (!tablePlay) return { valid: false, reason: "Invalid combination" };

  if (isFirstPlayOfMatch) {
    if (!cards.some(c => c.id === "3_diamonds")) {
      return { valid: false, reason: "First play must include 3 of Diamonds" };
    }
  }

  if (currentTablePlay) {
    if (tablePlay.comboLength !== currentTablePlay.comboLength) {
      return { valid: false, reason: "Must play same number of cards" };
    }
    if (!isHigherPlay(tablePlay, currentTablePlay)) {
      return { valid: false, reason: "Play must beat current table play" };
    }
  }

  return { valid: true, tablePlay };
}

export function getNextActivePlayer(
  currentSeatIndex: number,
  seatOrder: Array<{ playerId: string; seatIndex: number }>,
  eliminatedIds: Set<string>,
  passedIds: Set<string>
): string | null {
  const active = seatOrder.filter(
    s => !eliminatedIds.has(s.playerId) && !passedIds.has(s.playerId)
  );
  if (active.length === 0) return null;
  const next = active.find(s => s.seatIndex > currentSeatIndex) || active[0];
  return next.playerId;
}
