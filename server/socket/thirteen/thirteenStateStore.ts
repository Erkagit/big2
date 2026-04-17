import { RoomState, PlayerState, MatchState, HandState, ScoreboardEntry } from "../../../lib/games/thirteen/types";

export interface FullRoomData {
  room: RoomState;
  match: MatchState | null;
  hand: HandState | null;
  playerHands: Map<string, string[]>;
  scoreboard: ScoreboardEntry[];
  socketIdToPlayerId: Map<string, string>;
  playerIdToSocketId: Map<string, string>;
  fullDeck?: import("../../../lib/games/thirteen/types").Card[];
}

const store = new Map<string, FullRoomData>();

export function getRoom(roomId: string): FullRoomData | undefined { return store.get(roomId); }
export function setRoom(roomId: string, data: FullRoomData): void { store.set(roomId, data); }
export function deleteRoom(roomId: string): void { store.delete(roomId); }
export function getAllRooms(): Map<string, FullRoomData> { return store; }
export function findRoomByPlayerId(playerId: string): FullRoomData | undefined {
  for (const data of store.values()) {
    if (data.room.players.some(p => p.id === playerId)) return data;
  }
  return undefined;
}
