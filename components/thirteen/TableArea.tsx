"use client";
import { TablePlay } from "@/lib/games/thirteen/types";
import { CardComponent } from "./CardComponent";

interface TableAreaProps {
  tablePlay: TablePlay | null;
  currentPlayerId: string | null;
  controlPlayerId: string | null;
  playerNames: Map<string, string>;
}

export function TableArea({ tablePlay, currentPlayerId, controlPlayerId, playerNames }: TableAreaProps) {
  return (
    <div className="bg-green-700 rounded-2xl p-6 min-h-[140px] flex flex-col items-center justify-center gap-3 shadow-inner">
      {tablePlay ? (
        <>
          <div className="flex gap-2 flex-wrap justify-center">
            {tablePlay.cards.map(card => (
              <CardComponent key={card.id} card={card} />
            ))}
          </div>
          <div className="text-green-200 text-xs">
            Played by <span className="font-semibold text-white">{playerNames.get(tablePlay.playerId) || "Unknown"}</span>
            {" · "}
            <span className="capitalize">{tablePlay.comboType.replace(/_/g, " ")}</span>
          </div>
        </>
      ) : (
        <p className="text-green-300 italic text-sm">
          {currentPlayerId ? "Lead the trick" : "Waiting..."}
        </p>
      )}
    </div>
  );
}
