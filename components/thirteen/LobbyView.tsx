"use client";
import { RoomState } from "@/lib/games/thirteen/types";

interface LobbyViewProps {
  roomState: RoomState;
  playerId: string | null;
  onReady: (ready: boolean) => void;
  onStartMatch: () => void;
  onLeave: () => void;
}

export function LobbyView({ roomState, playerId, onReady, onStartMatch, onLeave }: LobbyViewProps) {
  const me = roomState.players.find(p => p.id === playerId);
  const isHost = me?.isHost ?? false;
  const canStart = isHost && roomState.players.length >= 2;

  return (
    <div className="min-h-screen bg-green-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-lg">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-green-800">Room Lobby</h1>
          <div className="bg-green-100 px-4 py-2 rounded-xl">
            <span className="text-green-800 font-mono font-bold text-lg">{roomState.id}</span>
          </div>
        </div>
        <p className="text-gray-500 text-sm mb-6">Share the room code with friends to join</p>

        <div className="space-y-3 mb-8">
          {Array.from({ length: 4 }).map((_, i) => {
            const player = roomState.players[i];
            const isMe = player?.id === playerId;
            return (
              <div
                key={i}
                className={`flex items-center justify-between p-4 rounded-xl border-2 ${
                  player ? "border-green-200 bg-green-50" : "border-dashed border-gray-200 bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                    player ? "bg-green-500" : "bg-gray-300"
                  }`}>
                    {player ? player.name[0].toUpperCase() : "?"}
                  </div>
                  <div>
                    <p className={`font-semibold ${player ? "text-gray-800" : "text-gray-400"}`}>
                      {player ? player.name : "Waiting..."}
                      {isMe && <span className="ml-2 text-xs text-green-600 font-normal">(You)</span>}
                    </p>
                    {player?.isHost && (
                      <span className="text-xs text-yellow-600 font-semibold">Host</span>
                    )}
                  </div>
                </div>
                {player && (
                  <span className={`text-sm font-semibold px-3 py-1 rounded-full ${
                    player.isHost ? "bg-yellow-100 text-yellow-700" :
                    player.isReady ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                  }`}>
                    {player.isHost ? "Host" : player.isReady ? "Ready" : "Not Ready"}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex gap-3">
          {me && !me.isHost && (
            <button
              onClick={() => onReady(!me.isReady)}
              className={`flex-1 py-3 rounded-xl font-semibold transition ${
                me.isReady
                  ? "bg-gray-200 hover:bg-gray-300 text-gray-700"
                  : "bg-green-600 hover:bg-green-700 text-white"
              }`}
            >
              {me.isReady ? "Cancel Ready" : "Ready"}
            </button>
          )}
          {isHost && (
            <button
              onClick={onStartMatch}
              disabled={!canStart}
              className="flex-1 bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition"
            >
              Start Game
            </button>
          )}
          <button
            onClick={onLeave}
            className="px-6 py-3 bg-red-100 hover:bg-red-200 text-red-700 font-semibold rounded-xl transition"
          >
            Leave
          </button>
        </div>
      </div>
    </div>
  );
}
