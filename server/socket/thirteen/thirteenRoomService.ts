import { v4 as uuidv4 } from "uuid";
import { RoomState, PlayerState, ScoreboardEntry } from "../../../lib/games/thirteen/types";
import { FullRoomData, getRoom, setRoom, deleteRoom } from "./thirteenStateStore";
import { MAX_PLAYERS } from "../../../lib/games/thirteen/constants";

export function createRoom(
  socketId: string,
  playerName: string
): { roomId: string; playerId: string } {
  const roomId = uuidv4().slice(0, 6).toUpperCase();
  const playerId = uuidv4();
  const player: PlayerState = {
    id: playerId, name: playerName, seatIndex: 0,
    isHost: true, isReady: false, isConnected: true, isEliminated: false, totalScore: 0,
  };
  const room: RoomState = {
    id: roomId, status: "lobby", maxPlayers: 4,
    hostPlayerId: playerId, players: [player], createdAt: Date.now(),
  };
  const data: FullRoomData = {
    room, match: null, hand: null,
    playerHands: new Map(),
    scoreboard: [{ playerId, playerName, totalScore: 0, isEliminated: false }],
    socketIdToPlayerId: new Map([[socketId, playerId]]),
    playerIdToSocketId: new Map([[playerId, socketId]]),
  };
  setRoom(roomId, data);
  return { roomId, playerId };
}

export function joinRoom(
  socketId: string,
  roomId: string,
  playerName: string
): { playerId: string } | { error: string } {
  const data = getRoom(roomId);
  if (!data) return { error: "Room not found" };
  if (data.room.status !== "lobby") return { error: "Match already started" };
  if (data.room.players.length >= MAX_PLAYERS) return { error: "Room is full" };

  const playerId = uuidv4();
  const seatIndex = data.room.players.length;
  const player: PlayerState = {
    id: playerId, name: playerName, seatIndex,
    isHost: false, isReady: false, isConnected: true, isEliminated: false, totalScore: 0,
  };
  data.room.players.push(player);
  data.scoreboard.push({ playerId, playerName, totalScore: 0, isEliminated: false });
  data.socketIdToPlayerId.set(socketId, playerId);
  data.playerIdToSocketId.set(playerId, socketId);
  setRoom(roomId, data);
  return { playerId };
}

export function leaveRoom(
  roomId: string,
  playerId: string
): { newHostId?: string; roomEmpty: boolean } {
  const data = getRoom(roomId);
  if (!data) return { roomEmpty: true };

  data.room.players = data.room.players.filter(p => p.id !== playerId);
  if (data.room.players.length === 0) {
    deleteRoom(roomId);
    return { roomEmpty: true };
  }

  let newHostId: string | undefined;
  if (data.room.hostPlayerId === playerId) {
    data.room.hostPlayerId = data.room.players[0].id;
    data.room.players[0].isHost = true;
    newHostId = data.room.players[0].id;
  }

  for (const [sid, pid] of data.socketIdToPlayerId) {
    if (pid === playerId) { data.socketIdToPlayerId.delete(sid); break; }
  }
  data.playerIdToSocketId.delete(playerId);

  setRoom(roomId, data);
  return { newHostId, roomEmpty: false };
}

export function setReady(roomId: string, playerId: string, ready: boolean): boolean {
  const data = getRoom(roomId);
  if (!data) return false;
  const player = data.room.players.find(p => p.id === playerId);
  if (!player) return false;
  player.isReady = ready;
  setRoom(roomId, data);
  return true;
}
