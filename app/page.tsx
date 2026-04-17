"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { connectSocket } from "@/socket/thirteenClient";
import { useThirteenRoom } from "@/hooks/useThirteenRoom";

export default function HomePage() {
  const router = useRouter();
  const { roomState, playerId, roomId, error, createRoom, joinRoom } = useThirteenRoom();
  const [playerName, setPlayerName] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [mode, setMode] = useState<"home" | "create" | "join">("home");

  useEffect(() => {
    connectSocket();
  }, []);

  useEffect(() => {
    if (roomId && roomState) {
      router.push(`/room/${roomId}`);
    }
  }, [roomId, roomState, router]);

  const handleCreate = () => {
    if (!playerName.trim()) return;
    if (typeof window !== "undefined") {
      localStorage.setItem("thirteen_player_name", playerName.trim());
    }
    createRoom(playerName.trim());
  };

  const handleJoin = () => {
    if (!playerName.trim() || !joinRoomId.trim()) return;
    if (typeof window !== "undefined") {
      localStorage.setItem("thirteen_player_name", playerName.trim());
    }
    joinRoom(joinRoomId.trim().toUpperCase(), playerName.trim());
  };

  return (
    <main className="min-h-screen bg-green-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-center text-green-800 mb-2">Big Two</h1>
        <p className="text-center text-gray-500 mb-8">4-Player Card Game</p>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {mode === "home" && (
          <div className="space-y-4">
            <button
              onClick={() => setMode("create")}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-xl transition"
            >
              Create Room
            </button>
            <button
              onClick={() => setMode("join")}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition"
            >
              Join Room
            </button>
          </div>
        )}

        {mode === "create" && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-700">Create a Room</h2>
            <input
              type="text"
              placeholder="Your name"
              value={playerName}
              onChange={e => setPlayerName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleCreate()}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-400"
              maxLength={20}
            />
            <button
              onClick={handleCreate}
              disabled={!playerName.trim()}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-xl transition"
            >
              Create
            </button>
            <button onClick={() => setMode("home")} className="w-full text-gray-500 hover:text-gray-700">
              Back
            </button>
          </div>
        )}

        {mode === "join" && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-700">Join a Room</h2>
            <input
              type="text"
              placeholder="Your name"
              value={playerName}
              onChange={e => setPlayerName(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-400"
              maxLength={20}
            />
            <input
              type="text"
              placeholder="Room code"
              value={joinRoomId}
              onChange={e => setJoinRoomId(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === "Enter" && handleJoin()}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-400 uppercase tracking-widest"
              maxLength={6}
            />
            <button
              onClick={handleJoin}
              disabled={!playerName.trim() || !joinRoomId.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-xl transition"
            >
              Join
            </button>
            <button onClick={() => setMode("home")} className="w-full text-gray-500 hover:text-gray-700">
              Back
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
