import { v4 as uuidv4 } from "uuid";
import { MatchState, HandState, Card, TablePlay } from "../../../lib/games/thirteen/types";
import {
  createDeck, shuffleDeck, dealToPlayers, findStartingPlayer,
} from "../../../lib/games/thirteen/cards";
import { computePenalties, checkMatchWinner } from "../../../lib/games/thirteen/scoring";
import { FullRoomData, getRoom, setRoom } from "./thirteenStateStore";

export function startMatch(roomId: string): FullRoomData | null {
  const data = getRoom(roomId);
  if (!data) return null;

  const activePlayers = data.room.players.filter(p => !p.isEliminated);
  const matchId = uuidv4();

  const match: MatchState = {
    id: matchId, roomId, status: "active", handNumber: 0,
    activePlayerIds: activePlayers.map(p => p.id),
    eliminatedPlayerIds: [],
    previousHandWinnerPlayerId: null, winnerPlayerId: null,
  };

  data.match = match;
  data.room.status = "in_match";
  setRoom(roomId, data);

  return dealNextHand(roomId);
}

export function dealNextHand(roomId: string): FullRoomData | null {
  const data = getRoom(roomId);
  if (!data || !data.match) return null;

  const match = data.match;
  match.handNumber += 1;

  const activePlayers = data.room.players
    .filter(p => !p.isEliminated)
    .sort((a, b) => a.seatIndex - b.seatIndex);

  const deck = shuffleDeck(createDeck());
  const hands = dealToPlayers(deck, activePlayers.map(p => p.id));

  data.playerHands = new Map();
  for (const [pid, cards] of hands) {
    data.playerHands.set(pid, cards.map(c => c.id));
  }

  data.fullDeck = deck;

  let startingPlayerId: string;
  if (match.handNumber === 1) {
    startingPlayerId = findStartingPlayer(hands);
  } else {
    startingPlayerId = match.previousHandWinnerPlayerId || activePlayers[0].id;
  }

  const hand: HandState = {
    id: uuidv4(), matchId: match.id, handNumber: match.handNumber,
    currentPlayerId: startingPlayerId, startingPlayerId,
    controlPlayerId: null, tablePlay: null,
    consecutivePasses: 0, hasStarted: true, hasEnded: false, winnerPlayerId: null,
  };

  data.hand = hand;
  match.activePlayerIds = activePlayers.map(p => p.id);
  setRoom(roomId, data);

  return data;
}

export function processPlay(
  roomId: string,
  playerId: string,
  tablePlay: TablePlay
): { success: boolean; handEnded: boolean; matchEnded: boolean; data: FullRoomData } | null {
  const data = getRoom(roomId);
  if (!data || !data.hand || !data.match) return null;

  const hand = data.hand;

  const playerCards = data.playerHands.get(playerId) || [];
  const newCards = playerCards.filter(id => !tablePlay.cardIds.includes(id));
  data.playerHands.set(playerId, newCards);

  hand.tablePlay = tablePlay;
  hand.controlPlayerId = playerId;
  hand.consecutivePasses = 0;

  if (newCards.length === 0) {
    return endHand(roomId, playerId);
  }

  hand.currentPlayerId = getNextPlayer(playerId, data, new Set());
  setRoom(roomId, data);

  return { success: true, handEnded: false, matchEnded: false, data };
}

export function processPass(
  roomId: string,
  playerId: string
): { success: boolean; trickReset: boolean; handEnded: boolean; matchEnded: boolean; data: FullRoomData } | null {
  const data = getRoom(roomId);
  if (!data || !data.hand || !data.match) return null;

  const hand = data.hand;
  hand.consecutivePasses += 1;

  const activePlayers = data.match.activePlayerIds;
  const trickReset = hand.consecutivePasses >= activePlayers.length - 1;

  if (trickReset) {
    const controlPlayerId = hand.controlPlayerId!;
    hand.tablePlay = null;
    hand.consecutivePasses = 0;
    hand.currentPlayerId = controlPlayerId;
    hand.controlPlayerId = null;
    setRoom(roomId, data);
    return { success: true, trickReset: true, handEnded: false, matchEnded: false, data };
  }

  hand.currentPlayerId = getNextPlayer(playerId, data, new Set());
  setRoom(roomId, data);
  return { success: true, trickReset: false, handEnded: false, matchEnded: false, data };
}

function endHand(
  roomId: string,
  winnerId: string
): { success: boolean; handEnded: boolean; matchEnded: boolean; data: FullRoomData } {
  const data = getRoom(roomId)!;
  const hand = data.hand!;
  const match = data.match!;

  hand.hasEnded = true;
  hand.winnerPlayerId = winnerId;
  match.previousHandWinnerPlayerId = winnerId;

  const { updated, eliminated } = computePenalties(winnerId, data.playerHands, data.scoreboard);
  data.scoreboard = updated;

  for (const entry of updated) {
    const player = data.room.players.find(p => p.id === entry.playerId);
    if (player) { player.totalScore = entry.totalScore; player.isEliminated = entry.isEliminated; }
  }

  for (const pid of eliminated) {
    if (!match.eliminatedPlayerIds.includes(pid)) match.eliminatedPlayerIds.push(pid);
    match.activePlayerIds = match.activePlayerIds.filter(id => id !== pid);
  }

  const matchWinner = checkMatchWinner(data.scoreboard);
  let matchEnded = false;

  if (matchWinner) {
    match.winnerPlayerId = matchWinner;
    match.status = "finished";
    data.room.status = "finished";
    matchEnded = true;
  }

  setRoom(roomId, data);
  return { success: true, handEnded: true, matchEnded, data };
}

function getNextPlayer(
  currentPlayerId: string,
  data: FullRoomData,
  skipped: Set<string>
): string {
  const activePlayers = data.room.players
    .filter(p => !p.isEliminated)
    .sort((a, b) => a.seatIndex - b.seatIndex);

  const currentIdx = activePlayers.findIndex(p => p.id === currentPlayerId);
  let nextIdx = (currentIdx + 1) % activePlayers.length;

  let attempts = 0;
  while (skipped.has(activePlayers[nextIdx].id) && attempts < activePlayers.length) {
    nextIdx = (nextIdx + 1) % activePlayers.length;
    attempts++;
  }

  return activePlayers[nextIdx].id;
}

export function getFullDeck(roomId: string): Map<string, Card> {
  const data = getRoom(roomId);
  if (!data) return new Map();
  const deck = data.fullDeck || [];
  const map = new Map<string, Card>();
  deck.forEach(c => map.set(c.id, c));
  return map;
}
