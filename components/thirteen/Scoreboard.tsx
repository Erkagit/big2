"use client";
import { ScoreboardEntry } from "@/lib/games/thirteen/types";

interface ScoreboardProps {
  entries: ScoreboardEntry[];
  currentPlayerId: string | null;
}

export function Scoreboard({ entries, currentPlayerId }: ScoreboardProps) {
  const sorted = [...entries].sort((a, b) => a.totalScore - b.totalScore);
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <h3 className="font-bold text-gray-700 mb-3 text-sm uppercase tracking-wide">Scoreboard</h3>
      <div className="space-y-2">
        {sorted.map(entry => (
          <div
            key={entry.playerId}
            className={`flex justify-between items-center px-3 py-2 rounded-lg ${
              entry.isEliminated ? "bg-red-50 text-red-400 line-through" :
              entry.playerId === currentPlayerId ? "bg-yellow-50 border border-yellow-300" :
              "bg-gray-50"
            }`}
          >
            <span className="font-medium text-sm">{entry.playerName}</span>
            <span className={`font-bold text-sm ${entry.isEliminated ? "text-red-400" : "text-gray-700"}`}>
              {entry.totalScore}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
