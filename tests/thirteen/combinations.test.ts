import { describe, it, expect } from "vitest";
import { detectComboType, buildTablePlay, computeStrengthKey } from "../../lib/games/thirteen/combinations";
import { Card } from "../../lib/games/thirteen/types";

function c(rank: string, suit: string): Card {
  return { id: `${rank}_${suit}`, rank: rank as never, suit: suit as never };
}

describe("detectComboType", () => {
  it("detects single", () => {
    expect(detectComboType([c("3", "diamonds")])).toBe("single");
  });

  it("detects pair", () => {
    expect(detectComboType([c("5", "diamonds"), c("5", "hearts")])).toBe("pair");
  });

  it("rejects invalid pair (different ranks)", () => {
    expect(detectComboType([c("5", "diamonds"), c("6", "hearts")])).toBeNull();
  });

  it("detects triple", () => {
    expect(detectComboType([c("7", "diamonds"), c("7", "clubs"), c("7", "hearts")])).toBe("triple");
  });

  it("rejects invalid triple", () => {
    expect(detectComboType([c("7", "diamonds"), c("7", "clubs"), c("8", "hearts")])).toBeNull();
  });

  it("detects straight", () => {
    const cards = [c("3","diamonds"), c("4","clubs"), c("5","hearts"), c("6","spades"), c("7","diamonds")];
    expect(detectComboType(cards)).toBe("straight");
  });

  it("detects flush", () => {
    const cards = [c("3","diamonds"), c("5","diamonds"), c("7","diamonds"), c("9","diamonds"), c("J","diamonds")];
    expect(detectComboType(cards)).toBe("flush");
  });

  it("detects full house", () => {
    const cards = [c("K","diamonds"), c("K","clubs"), c("K","hearts"), c("A","diamonds"), c("A","clubs")];
    expect(detectComboType(cards)).toBe("full_house");
  });

  it("detects four of a kind", () => {
    const cards = [c("Q","diamonds"), c("Q","clubs"), c("Q","hearts"), c("Q","spades"), c("3","diamonds")];
    expect(detectComboType(cards)).toBe("four_of_a_kind");
  });

  it("detects straight flush", () => {
    const cards = [c("3","diamonds"), c("4","diamonds"), c("5","diamonds"), c("6","diamonds"), c("7","diamonds")];
    expect(detectComboType(cards)).toBe("straight_flush");
  });

  it("returns null for 4 cards", () => {
    expect(detectComboType([c("3","diamonds"), c("4","clubs"), c("5","hearts"), c("6","spades")])).toBeNull();
  });

  it("returns null for invalid 5 card combo", () => {
    const cards = [c("3","diamonds"), c("5","clubs"), c("7","hearts"), c("9","spades"), c("J","diamonds")];
    expect(detectComboType(cards)).toBeNull();
  });
});

describe("buildTablePlay", () => {
  it("builds a valid single", () => {
    const play = buildTablePlay("p1", [c("A", "spades")]);
    expect(play).not.toBeNull();
    expect(play!.comboType).toBe("single");
    expect(play!.comboLength).toBe(1);
    expect(play!.playerId).toBe("p1");
  });

  it("returns null for invalid combo", () => {
    const play = buildTablePlay("p1", [c("3","diamonds"), c("4","clubs")]);
    expect(play).toBeNull();
  });

  it("builds a pair with correct cardIds", () => {
    const cards = [c("K","diamonds"), c("K","spades")];
    const play = buildTablePlay("p1", cards);
    expect(play).not.toBeNull();
    expect(play!.comboType).toBe("pair");
    expect(play!.cardIds).toContain("K_diamonds");
    expect(play!.cardIds).toContain("K_spades");
  });
});

describe("computeStrengthKey", () => {
  it("higher card has higher key for singles", () => {
    const low = buildTablePlay("p1", [c("3", "diamonds")])!;
    const high = buildTablePlay("p1", [c("A", "spades")])!;
    expect(high.strengthKey > low.strengthKey).toBe(true);
  });

  it("higher pair has higher key", () => {
    const lowPair = buildTablePlay("p1", [c("3","diamonds"), c("3","clubs")])!;
    const highPair = buildTablePlay("p1", [c("A","diamonds"), c("A","clubs")])!;
    expect(highPair.strengthKey > lowPair.strengthKey).toBe(true);
  });

  it("full house key based on triple rank", () => {
    const fh1 = buildTablePlay("p1", [c("K","diamonds"), c("K","clubs"), c("K","hearts"), c("A","diamonds"), c("A","clubs")])!;
    const fh2 = buildTablePlay("p1", [c("A","diamonds"), c("A","clubs"), c("A","hearts"), c("K","diamonds"), c("K","clubs")])!;
    expect(fh2.strengthKey > fh1.strengthKey).toBe(true);
  });
});
