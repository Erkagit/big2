import { describe, it, expect } from "vitest";
import { createDeck, shuffleDeck, dealToPlayers, cardStrength, sortCards, findStartingPlayer } from "../../lib/games/thirteen/cards";

describe("createDeck", () => {
  it("creates 52 cards", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
  });

  it("contains 3_diamonds", () => {
    const deck = createDeck();
    expect(deck.some(c => c.id === "3_diamonds")).toBe(true);
  });

  it("has unique card ids", () => {
    const deck = createDeck();
    const ids = deck.map(c => c.id);
    expect(new Set(ids).size).toBe(52);
  });

  it("has 4 suits × 13 ranks", () => {
    const deck = createDeck();
    const suits = new Set(deck.map(c => c.suit));
    const ranks = new Set(deck.map(c => c.rank));
    expect(suits.size).toBe(4);
    expect(ranks.size).toBe(13);
  });
});

describe("shuffleDeck", () => {
  it("returns same length", () => {
    const deck = createDeck();
    const shuffled = shuffleDeck(deck);
    expect(shuffled).toHaveLength(52);
  });

  it("does not mutate original", () => {
    const deck = createDeck();
    const original = [...deck];
    shuffleDeck(deck);
    expect(deck).toEqual(original);
  });

  it("contains same cards", () => {
    const deck = createDeck();
    const shuffled = shuffleDeck(deck);
    const deckIds = deck.map(c => c.id).sort();
    const shuffledIds = shuffled.map(c => c.id).sort();
    expect(shuffledIds).toEqual(deckIds);
  });
});

describe("dealToPlayers", () => {
  it("deals evenly to 4 players", () => {
    const deck = createDeck();
    const players = ["p1", "p2", "p3", "p4"];
    const hands = dealToPlayers(deck, players);
    for (const pid of players) {
      expect(hands.get(pid)).toHaveLength(13);
    }
  });

  it("deals all 52 cards", () => {
    const deck = createDeck();
    const players = ["p1", "p2", "p3", "p4"];
    const hands = dealToPlayers(deck, players);
    const total = [...hands.values()].reduce((acc, h) => acc + h.length, 0);
    expect(total).toBe(52);
  });

  it("no card appears twice", () => {
    const deck = createDeck();
    const players = ["p1", "p2", "p3", "p4"];
    const hands = dealToPlayers(deck, players);
    const allIds = [...hands.values()].flat().map(c => c.id);
    expect(new Set(allIds).size).toBe(52);
  });
});

describe("cardStrength", () => {
  it("3_diamonds is weakest", () => {
    const deck = createDeck();
    const threeD = deck.find(c => c.id === "3_diamonds")!;
    expect(cardStrength(threeD)).toBe(0);
  });

  it("2_spades is strongest", () => {
    const deck = createDeck();
    const twoS = deck.find(c => c.id === "2_spades")!;
    expect(cardStrength(twoS)).toBe(51);
  });

  it("higher rank beats lower rank with same suit", () => {
    const deck = createDeck();
    const three = deck.find(c => c.rank === "3" && c.suit === "diamonds")!;
    const four = deck.find(c => c.rank === "4" && c.suit === "diamonds")!;
    expect(cardStrength(four)).toBeGreaterThan(cardStrength(three));
  });

  it("same rank: spades > hearts > clubs > diamonds", () => {
    const deck = createDeck();
    const twoD = deck.find(c => c.rank === "2" && c.suit === "diamonds")!;
    const twoC = deck.find(c => c.rank === "2" && c.suit === "clubs")!;
    const twoH = deck.find(c => c.rank === "2" && c.suit === "hearts")!;
    const twoS = deck.find(c => c.rank === "2" && c.suit === "spades")!;
    expect(cardStrength(twoS)).toBeGreaterThan(cardStrength(twoH));
    expect(cardStrength(twoH)).toBeGreaterThan(cardStrength(twoC));
    expect(cardStrength(twoC)).toBeGreaterThan(cardStrength(twoD));
  });
});

describe("sortCards", () => {
  it("sorts ascending by strength", () => {
    const deck = createDeck();
    const shuffled = shuffleDeck(deck);
    const sorted = sortCards(shuffled);
    for (let i = 1; i < sorted.length; i++) {
      expect(cardStrength(sorted[i])).toBeGreaterThanOrEqual(cardStrength(sorted[i - 1]));
    }
  });
});

describe("findStartingPlayer", () => {
  it("finds the player holding 3_diamonds", () => {
    const deck = createDeck();
    const players = ["p1", "p2", "p3", "p4"];
    const hands = dealToPlayers(deck, players);
    const starter = findStartingPlayer(hands);
    const starterHand = hands.get(starter)!;
    expect(starterHand.some(c => c.id === "3_diamonds")).toBe(true);
  });
});
