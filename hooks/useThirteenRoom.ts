"use client";
import { useState, useEffect, useCallback } from "react";
import { socket } from "@/socket/thirteenClient";
import { RoomState } from "@/lib/games/thirteen/types";

export function useThirteenRoom() {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    socket.on("room:state", ({ room }: { room: RoomState }) => setRoomState(room));
    socket.on("room:created", ({ roomId: rid, playerId: pid }: { roomId: string; playerId: string }) => {
      setRoomId(rid); setPlayerId(pid);
      if (typeof window !== "undefined") {
        localStorage.setItem("thirteen_player_id", pid);
        localStorage.setItem("thirteen_room_id", rid);
      }
    });
    socket.on("room:joined", ({ roomId: rid, playerId: pid }: { roomId: string; playerId: string }) => {
      setRoomId(rid); setPlayerId(pid);
      if (typeof window !== "undefined") {
        localStorage.setItem("thirteen_player_id", pid);
        localStorage.setItem("thirteen_room_id", rid);
      }
    });
    socket.on("error:event", ({ message }: { message: string }) => setError(message));
    return () => {
      socket.off("room:state");
      socket.off("room:created");
      socket.off("room:joined");
      socket.off("error:event");
    };
  }, []);

  const createRoom = useCallback((playerName: string) => {
    socket.emit("room:create", { playerName });
  }, []);

  const joinRoom = useCallback((rid: string, playerName: string) => {
    socket.emit("room:join", { roomId: rid, playerName });
  }, []);

  const leaveRoom = useCallback(() => {
    if (roomId && playerId) socket.emit("room:leave", { roomId, playerId });
  }, [roomId, playerId]);

  const setReady = useCallback((ready: boolean) => {
    if (roomId && playerId) socket.emit("room:ready", { roomId, playerId, ready });
  }, [roomId, playerId]);

  const startMatch = useCallback(() => {
    if (roomId && playerId) socket.emit("match:start", { roomId, playerId });
  }, [roomId, playerId]);

  return { roomState, playerId, roomId, error, createRoom, joinRoom, leaveRoom, setReady, startMatch };
}
