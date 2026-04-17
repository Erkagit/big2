"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { connectSocket } from "@/socket/thirteenClient";
import { useThirteenRoom } from "@/hooks/useThirteenRoom";
import { useThirteenMatch } from "@/hooks/useThirteenMatch";
import { LobbyView } from "@/components/thirteen/LobbyView";
import { GameView } from "@/components/thirteen/GameView";

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomIdParam = params.roomId as string;

  const { roomState, playerId, error, leaveRoom, setReady, startMatch } = useThirteenRoom();
  const [effectivePlayerId, setEffectivePlayerId] = useState<string | null>(null);

  useEffect(() => {
    connectSocket();
    if (typeof window !== "undefined") {
      const pid = localStorage.getItem("thirteen_player_id");
      setEffectivePlayerId(pid);
    }
  }, []);

  useEffect(() => {
    if (playerId) setEffectivePlayerId(playerId);
  }, [playerId]);

  const currentPlayerId = effectivePlayerId;
  const matchState = useThirteenMatch(roomIdParam, currentPlayerId);

  const isInMatch = roomState?.status === "in_match";

  if (!roomState && !error) {
    return (
      <main className="min-h-screen bg-green-900 flex items-center justify-center">
        <div className="text-white text-xl">Connecting...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-green-900 flex items-center justify-center">
        <div className="bg-red-100 rounded-xl p-8 text-center">
          <p className="text-red-700 font-semibold">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="mt-4 bg-red-600 text-white px-6 py-2 rounded-xl"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-green-900">
      {!isInMatch ? (
        <LobbyView
          roomState={roomState!}
          playerId={currentPlayerId}
          onReady={setReady}
          onStartMatch={startMatch}
          onLeave={() => { leaveRoom(); router.push("/"); }}
        />
      ) : (
        <GameView
          roomState={roomState!}
          playerId={currentPlayerId}
          matchState={matchState}
        />
      )}
    </main>
  );
}
