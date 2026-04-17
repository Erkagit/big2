import { ScoreboardEntry } from "./types";
import { ELIMINATION_THRESHOLD } from "./constants";

export function computePenalties(
  winnerPlayerId: string,
  hands: Map<string, string[]>,
  scoreboard: ScoreboardEntry[]
): { updated: ScoreboardEntry[]; eliminated: string[] } {
  const updated = scoreboard.map(entry => {
    if (entry.playerId === winnerPlayerId || entry.isEliminated) return entry;
    const remaining = hands.get(entry.playerId)?.length ?? 0;
    return { ...entry, totalScore: entry.totalScore + remaining };
  });
  const eliminated = updated
    .filter(e => !e.isEliminated && e.totalScore >= ELIMINATION_THRESHOLD)
    .map(e => e.playerId);
  return {
    updated: updated.map(e =>
      eliminated.includes(e.playerId) ? { ...e, isEliminated: true } : e
    ),
    eliminated,
  };
}

export function checkMatchWinner(scoreboard: ScoreboardEntry[]): string | null {
  const active = scoreboard.filter(e => !e.isEliminated);
  if (active.length === 1) return active[0].playerId;
  return null;
}
