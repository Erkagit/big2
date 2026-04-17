import { describe, it, expect } from "vitest";
import { computePenalties, checkMatchWinner } from "../../lib/games/thirteen/scoring";
import { ScoreboardEntry } from "../../lib/games/thirteen/types";

function mkEntry(id: string, score: number, eliminated = false): ScoreboardEntry {
  return { playerId: id, playerName: id, totalScore: score, isEliminated: eliminated };
}

describe("computePenalties", () => {
  it("winner gets no penalty", () => {
    const scoreboard = [mkEntry("p1", 0), mkEntry("p2", 0), mkEntry("p3", 0), mkEntry("p4", 0)];
    const hands = new Map([["p1", []], ["p2", ["c1","c2","c3"]], ["p3", ["c4"]], ["p4", ["c5","c6"]]]);
    const { updated } = computePenalties("p1", hands, scoreboard);
    expect(updated.find(e => e.playerId === "p1")!.totalScore).toBe(0);
  });

  it("non-winners get penalized by remaining cards", () => {
    const scoreboard = [mkEntry("p1", 0), mkEntry("p2", 0), mkEntry("p3", 5), mkEntry("p4", 10)];
    const hands = new Map([["p1", []], ["p2", ["c1","c2","c3"]], ["p3", ["c4"]], ["p4", ["c5","c6"]]]);
    const { updated } = computePenalties("p1", hands, scoreboard);
    expect(updated.find(e => e.playerId === "p2")!.totalScore).toBe(3);
    expect(updated.find(e => e.playerId === "p3")!.totalScore).toBe(6);
    expect(updated.find(e => e.playerId === "p4")!.totalScore).toBe(12);
  });

  it("already eliminated players are skipped", () => {
    const scoreboard = [mkEntry("p1", 0), mkEntry("p2", 5, true), mkEntry("p3", 0)];
    const hands = new Map([["p1", []], ["p2", ["c1","c2"]], ["p3", ["c3","c4","c5"]]]);
    const { updated } = computePenalties("p1", hands, scoreboard);
    expect(updated.find(e => e.playerId === "p2")!.totalScore).toBe(5); // unchanged
  });

  it("eliminates players at or above threshold (30)", () => {
    const scoreboard = [mkEntry("p1", 0), mkEntry("p2", 27), mkEntry("p3", 10)];
    const hands = new Map([["p1", []], ["p2", ["c1","c2","c3"]], ["p3", ["c4","c5"]]]);
    const { updated, eliminated } = computePenalties("p1", hands, scoreboard);
    expect(eliminated).toContain("p2"); // 27+3=30
    expect(updated.find(e => e.playerId === "p2")!.isEliminated).toBe(true);
    expect(eliminated).not.toContain("p3"); // 10+2=12
  });

  it("does not eliminate at exactly 29", () => {
    const scoreboard = [mkEntry("p1", 0), mkEntry("p2", 25)];
    const hands = new Map([["p1", []], ["p2", ["c1","c2","c3","c4"]]]);
    const { eliminated } = computePenalties("p1", hands, scoreboard);
    expect(eliminated).not.toContain("p2"); // 25+4=29
  });
});

describe("checkMatchWinner", () => {
  it("returns null when multiple active players", () => {
    const sb = [mkEntry("p1", 0), mkEntry("p2", 5), mkEntry("p3", 10)];
    expect(checkMatchWinner(sb)).toBeNull();
  });

  it("returns winner when only one active player", () => {
    const sb = [mkEntry("p1", 0), mkEntry("p2", 5, true), mkEntry("p3", 10, true)];
    expect(checkMatchWinner(sb)).toBe("p1");
  });

  it("returns null when all eliminated (edge case)", () => {
    const sb = [mkEntry("p1", 30, true), mkEntry("p2", 35, true)];
    expect(checkMatchWinner(sb)).toBeNull();
  });
});
