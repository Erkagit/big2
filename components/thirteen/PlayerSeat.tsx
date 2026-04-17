"use client";
import { PlayerState } from "@/lib/games/thirteen/types";
import { CardComponent } from "./CardComponent";

interface PlayerSeatProps {
  player: PlayerState;
  cardCount: number;
  isCurrentTurn: boolean;
  isMe: boolean;
}

export function PlayerSeat({ player, cardCount, isCurrentTurn, isMe }: PlayerSeatProps) {
  return (
    <div className={`flex flex-col items-center gap-2 p-3 rounded-xl transition ${
      isCurrentTurn ? "bg-yellow-100 border-2 border-yellow-400" : "bg-white/10"
    }`}>
      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
        player.isEliminated ? "bg-red-400" :
        isCurrentTurn ? "bg-yellow-500" :
        "bg-green-500"
      }`}>
        {player.name[0].toUpperCase()}
      </div>
      <div className="text-center">
        <p className={`text-sm font-semibold ${isMe ? "text-yellow-300" : "text-white"}`}>
          {player.name}{isMe ? " (You)" : ""}
        </p>
        {player.isEliminated ? (
          <span className="text-xs text-red-300">Eliminated</span>
        ) : (
          <span className="text-xs text-green-200">{cardCount} cards</span>
        )}
      </div>
      {isCurrentTurn && !player.isEliminated && (
        <span className="text-xs bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full font-semibold">
          Turn
        </span>
      )}
      {!player.isConnected && (
        <span className="text-xs text-gray-400">Disconnected</span>
      )}
    </div>
  );
}
