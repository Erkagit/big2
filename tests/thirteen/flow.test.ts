import { describe, it, expect, beforeEach } from "vitest";
import { createRoom, joinRoom, leaveRoom, setReady } from "../../server/socket/thirteen/thirteenRoomService";
import { startMatch, dealNextHand, processPlay, processPass, getFullDeck } from "../../server/socket/thirteen/thirteenMatchService";
import { validatePlay } from "../../server/socket/thirteen/thirteenRuleEngine";
import { getRoom, deleteRoom, getAllRooms } from "../../server/socket/thirteen/thirteenStateStore";
import { buildTablePlay } from "../../lib/games/thirteen/combinations";

function clearStore() {
  for (const [roomId] of getAllRooms()) {
    deleteRoom(roomId);
  }
}

describe("Room Service", () => {
  beforeEach(() => clearStore());

  it("creates a room with host player", () => {
    const { roomId, playerId } = createRoom("socket1", "Alice");
    const data = getRoom(roomId)!;
    expect(data.room.id).toBe(roomId);
    expect(data.room.players).toHaveLength(1);
    expect(data.room.players[0].id).toBe(playerId);
    expect(data.room.players[0].isHost).toBe(true);
    expect(data.room.hostPlayerId).toBe(playerId);
  });

  it("joins a room successfully", () => {
    const { roomId } = createRoom("socket1", "Alice");
    const result = joinRoom("socket2", roomId, "Bob");
    expect("error" in result).toBe(false);
    const data = getRoom(roomId)!;
    expect(data.room.players).toHaveLength(2);
  });

  it("rejects join when room is full", () => {
    const { roomId } = createRoom("s1", "P1");
    joinRoom("s2", roomId, "P2");
    joinRoom("s3", roomId, "P3");
    joinRoom("s4", roomId, "P4");
    const result = joinRoom("s5", roomId, "P5");
    expect("error" in result).toBe(true);
    expect((result as { error: string }).error).toBe("Room is full");
  });

  it("sets player ready state", () => {
    const { roomId, playerId } = createRoom("s1", "Alice");
    const joinResult = joinRoom("s2", roomId, "Bob");
    expect("playerId" in joinResult).toBe(true);
    const bobId = (joinResult as { playerId: string }).playerId;
    setReady(roomId, bobId, true);
    const data = getRoom(roomId)!;
    expect(data.room.players.find(p => p.id === bobId)!.isReady).toBe(true);
  });

  it("leaves room and transfers host", () => {
    const { roomId, playerId: hostId } = createRoom("s1", "Alice");
    const { playerId: bobId } = joinRoom("s2", roomId, "Bob") as { playerId: string };
    const result = leaveRoom(roomId, hostId);
    expect(result.roomEmpty).toBe(false);
    const data = getRoom(roomId)!;
    expect(data.room.players.find(p => p.id === bobId)!.isHost).toBe(true);
  });

  it("deletes room when last player leaves", () => {
    const { roomId, playerId } = createRoom("s1", "Alice");
    const result = leaveRoom(roomId, playerId);
    expect(result.roomEmpty).toBe(true);
    expect(getRoom(roomId)).toBeUndefined();
  });
});

describe("Match Service - Start and Deal", () => {
  let roomId: string;
  let playerIds: string[];

  beforeEach(() => {
    clearStore();
    const { roomId: rid, playerId: p1 } = createRoom("s1", "P1");
    roomId = rid;
    const { playerId: p2 } = joinRoom("s2", roomId, "P2") as { playerId: string };
    const { playerId: p3 } = joinRoom("s3", roomId, "P3") as { playerId: string };
    const { playerId: p4 } = joinRoom("s4", roomId, "P4") as { playerId: string };
    playerIds = [p1, p2, p3, p4];
  });

  it("starts a match and deals cards", () => {
    const data = startMatch(roomId)!;
    expect(data.match).not.toBeNull();
    expect(data.match!.status).toBe("active");
    expect(data.hand).not.toBeNull();
    expect(data.hand!.hasStarted).toBe(true);
    // All players have 13 cards
    for (const pid of playerIds) {
      expect(data.playerHands.get(pid)).toHaveLength(13);
    }
  });

  it("starting player has 3_diamonds in first hand", () => {
    const data = startMatch(roomId)!;
    const starterId = data.hand!.startingPlayerId;
    const starterCards = data.playerHands.get(starterId)!;
    expect(starterCards.includes("3_diamonds")).toBe(true);
  });
});

describe("Rule Engine - validatePlay", () => {
  it("rejects play when not your turn", () => {
    const result = validatePlay("p2", ["3_diamonds"], new Map(), ["3_diamonds"], null, false, "p1");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("turn");
  });

  it("rejects empty card selection", () => {
    const result = validatePlay("p1", [], new Map(), [], null, false, "p1");
    expect(result.valid).toBe(false);
  });

  it("rejects first play without 3_diamonds", () => {
    const deck = [
      { id: "4_clubs", rank: "4" as never, suit: "clubs" as never },
      { id: "3_diamonds", rank: "3" as never, suit: "diamonds" as never },
    ];
    const cardMap = new Map(deck.map(c => [c.id, c]));
    const result = validatePlay("p1", ["4_clubs"], cardMap, ["4_clubs", "3_diamonds"], null, true, "p1");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("3 of Diamonds");
  });

  it("accepts valid first play with 3_diamonds", () => {
    const card = { id: "3_diamonds", rank: "3" as never, suit: "diamonds" as never };
    const cardMap = new Map([["3_diamonds", card]]);
    const result = validatePlay("p1", ["3_diamonds"], cardMap, ["3_diamonds"], null, true, "p1");
    expect(result.valid).toBe(true);
  });

  it("rejects play that doesn't beat current table", () => {
    const aceS = { id: "A_spades", rank: "A" as never, suit: "spades" as never };
    const threeD = { id: "3_diamonds", rank: "3" as never, suit: "diamonds" as never };
    const cardMap = new Map([["A_spades", aceS], ["3_diamonds", threeD]]);
    const current = buildTablePlay("p1", [aceS])!;
    const result = validatePlay("p2", ["3_diamonds"], cardMap, ["3_diamonds"], current, false, "p2");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("beat");
  });
});

describe("Match Flow - processPlay and processPass", () => {
  let roomId: string;
  let playerIds: string[];

  beforeEach(() => {
    clearStore();
    const { roomId: rid, playerId: p1 } = createRoom("s1", "P1");
    roomId = rid;
    const { playerId: p2 } = joinRoom("s2", roomId, "P2") as { playerId: string };
    const { playerId: p3 } = joinRoom("s3", roomId, "P3") as { playerId: string };
    const { playerId: p4 } = joinRoom("s4", roomId, "P4") as { playerId: string };
    playerIds = [p1, p2, p3, p4];
    startMatch(roomId);
  });

  it("processPlay reduces player card count", () => {
    const data = getRoom(roomId)!;
    const starterId = data.hand!.startingPlayerId;
    const cardMap = getFullDeck(roomId);
    const starterCards = data.playerHands.get(starterId)!;
    const playCard = cardMap.get("3_diamonds")!;
    const tablePlay = buildTablePlay(starterId, [playCard])!;

    const result = processPlay(roomId, starterId, tablePlay);
    expect(result).not.toBeNull();
    expect(result!.success).toBe(true);
    const newData = getRoom(roomId)!;
    expect(newData.playerHands.get(starterId)).toHaveLength(12);
  });

  it("processPass increments consecutive passes", () => {
    const data = getRoom(roomId)!;
    const starterId = data.hand!.startingPlayerId;
    const cardMap = getFullDeck(roomId);
    const playCard = cardMap.get("3_diamonds")!;
    const tablePlay = buildTablePlay(starterId, [playCard])!;

    // First play by starter
    processPlay(roomId, starterId, tablePlay);

    // Next player passes
    const nextPlayerId = getRoom(roomId)!.hand!.currentPlayerId;
    const result = processPass(roomId, nextPlayerId);
    expect(result).not.toBeNull();
    expect(result!.success).toBe(true);
    expect(getRoom(roomId)!.hand!.consecutivePasses).toBe(1);
  });

  it("trick resets after all others pass", () => {
    const data = getRoom(roomId)!;
    const starterId = data.hand!.startingPlayerId;
    const cardMap = getFullDeck(roomId);
    const playCard = cardMap.get("3_diamonds")!;
    const tp = buildTablePlay(starterId, [playCard])!;
    processPlay(roomId, starterId, tp);

    // All 3 others pass
    for (let i = 0; i < 3; i++) {
      const d = getRoom(roomId)!;
      const cp = d.hand!.currentPlayerId;
      const passResult = processPass(roomId, cp);
      if (passResult?.trickReset) {
        expect(getRoom(roomId)!.hand!.tablePlay).toBeNull();
        return;
      }
    }
    // Should have reset
    expect(getRoom(roomId)!.hand!.tablePlay).toBeNull();
  });
});
