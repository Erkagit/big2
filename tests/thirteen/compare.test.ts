import { describe, it, expect } from "vitest";
import { isHigherPlay } from "../../lib/games/thirteen/compare";
import { buildTablePlay } from "../../lib/games/thirteen/combinations";
import { Card } from "../../lib/games/thirteen/types";

function c(rank: string, suit: string): Card {
  return { id: `${rank}_${suit}`, rank: rank as never, suit: suit as never };
}

describe("isHigherPlay", () => {
  it("higher single beats lower single", () => {
    const low = buildTablePlay("p1", [c("3","diamonds")])!;
    const high = buildTablePlay("p2", [c("4","diamonds")])!;
    expect(isHigherPlay(high, low)).toBe(true);
    expect(isHigherPlay(low, high)).toBe(false);
  });

  it("same single is not higher", () => {
    const play1 = buildTablePlay("p1", [c("5","diamonds")])!;
    const play2 = buildTablePlay("p2", [c("5","diamonds")])!;
    expect(isHigherPlay(play1, play2)).toBe(false);
  });

  it("suit breaks tie for singles", () => {
    const lowSuit = buildTablePlay("p1", [c("5","diamonds")])!;
    const highSuit = buildTablePlay("p2", [c("5","spades")])!;
    expect(isHigherPlay(highSuit, lowSuit)).toBe(true);
    expect(isHigherPlay(lowSuit, highSuit)).toBe(false);
  });

  it("cannot beat different combo length", () => {
    const single = buildTablePlay("p1", [c("A","spades")])!;
    const pair = buildTablePlay("p2", [c("3","diamonds"), c("3","clubs")])!;
    expect(isHigherPlay(single, pair)).toBe(false);
    expect(isHigherPlay(pair, single)).toBe(false);
  });

  it("higher pair beats lower pair", () => {
    const low = buildTablePlay("p1", [c("3","diamonds"), c("3","clubs")])!;
    const high = buildTablePlay("p2", [c("A","diamonds"), c("A","clubs")])!;
    expect(isHigherPlay(high, low)).toBe(true);
  });

  it("5-card: straight_flush beats four_of_a_kind", () => {
    const sf = buildTablePlay("p1", [c("3","diamonds"), c("4","diamonds"), c("5","diamonds"), c("6","diamonds"), c("7","diamonds")])!;
    const foak = buildTablePlay("p2", [c("A","diamonds"), c("A","clubs"), c("A","hearts"), c("A","spades"), c("3","clubs")])!;
    expect(sf.comboType).toBe("straight_flush");
    expect(foak.comboType).toBe("four_of_a_kind");
    expect(isHigherPlay(sf, foak)).toBe(true);
    expect(isHigherPlay(foak, sf)).toBe(false);
  });

  it("5-card: four_of_a_kind beats full_house", () => {
    const fh = buildTablePlay("p1", [c("K","diamonds"), c("K","clubs"), c("K","hearts"), c("A","diamonds"), c("A","clubs")])!;
    const foak = buildTablePlay("p2", [c("3","diamonds"), c("3","clubs"), c("3","hearts"), c("3","spades"), c("4","clubs")])!;
    expect(isHigherPlay(foak, fh)).toBe(true);
    expect(isHigherPlay(fh, foak)).toBe(false);
  });

  it("5-card: higher straight beats lower straight", () => {
    const low = buildTablePlay("p1", [c("3","diamonds"), c("4","clubs"), c("5","hearts"), c("6","spades"), c("7","diamonds")])!;
    const high = buildTablePlay("p2", [c("4","diamonds"), c("5","clubs"), c("6","hearts"), c("7","spades"), c("8","diamonds")])!;
    expect(isHigherPlay(high, low)).toBe(true);
  });

  it("5-card: flush beats straight", () => {
    const straight = buildTablePlay("p1", [c("3","diamonds"), c("4","clubs"), c("5","hearts"), c("6","spades"), c("7","diamonds")])!;
    const flush = buildTablePlay("p2", [c("3","clubs"), c("5","clubs"), c("7","clubs"), c("9","clubs"), c("J","clubs")])!;
    expect(isHigherPlay(flush, straight)).toBe(true);
    expect(isHigherPlay(straight, flush)).toBe(false);
  });

  it("cannot beat with different combo type for non-5-card", () => {
    const pair = buildTablePlay("p1", [c("3","diamonds"), c("3","clubs")])!;
    const triple = buildTablePlay("p2", [c("3","diamonds"), c("3","clubs"), c("3","hearts")])!;
    expect(isHigherPlay(pair, triple)).toBe(false);
  });
});
