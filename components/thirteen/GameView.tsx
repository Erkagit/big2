"use client";
import { RoomState } from "@/lib/games/thirteen/types";
import { useThirteenMatch } from "@/hooks/useThirteenMatch";
import { CardHand } from "./CardHand";
import { TableArea } from "./TableArea";
import { Scoreboard } from "./Scoreboard";
import { PlayerSeat } from "./PlayerSeat";

interface GameViewProps {
  roomState: RoomState;
  playerId: string | null;
  matchState: ReturnType<typeof useThirteenMatch>;
}

export function GameView({ roomState, playerId, matchState }: GameViewProps) {
  const {
    myCards, selectedCards, tablePlay, currentPlayerId, scoreboard,
    handResult, matchResult, opponentCardCounts, playCards, passPlay, toggleCard,
  } = matchState;

  const isMyTurn = currentPlayerId === playerId;
  const canPass = isMyTurn && !!tablePlay;
  const canPlay = isMyTurn && selectedCards.length > 0;

  const playerNames = new Map(roomState.players.map(p => [p.id, p.name]));

  const opponents = roomState.players.filter(p => p.id !== playerId);

  if (matchResult) {
    const winner = roomState.players.find(p => p.id === matchResult.winnerPlayerId);
    return (
      <div className="min-h-screen bg-green-900 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 text-center shadow-2xl max-w-md w-full">
          <h2 className="text-3xl font-bold text-green-800 mb-2">Game Over!</h2>
          <p className="text-xl text-gray-600 mb-6">
            🏆 <span className="font-semibold">{winner?.name ?? "Unknown"}</span> wins!
          </p>
          <Scoreboard entries={matchResult.finalScoreboard} currentPlayerId={playerId} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-900 flex flex-col">
      {/* Opponents */}
      <div className="flex justify-center gap-4 p-4">
        {opponents.map(player => (
          <PlayerSeat
            key={player.id}
            player={player}
            cardCount={opponentCardCounts.get(player.id) ?? 13}
            isCurrentTurn={currentPlayerId === player.id}
            isMe={false}
          />
        ))}
      </div>

      {/* Table */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-4">
        <TableArea
          tablePlay={tablePlay}
          currentPlayerId={currentPlayerId}
          controlPlayerId={null}
          playerNames={playerNames}
        />

        {handResult && (
          <div className="bg-yellow-100 border border-yellow-400 rounded-xl px-6 py-3 text-center">
            <p className="font-semibold text-yellow-800">
              🎉 {playerNames.get(handResult.winnerPlayerId) ?? "Someone"} won the hand!
            </p>
          </div>
        )}
      </div>

      {/* Sidebar: Scoreboard */}
      <div className="fixed top-4 right-4 w-48">
        <Scoreboard entries={scoreboard} currentPlayerId={playerId} />
      </div>

      {/* My turn status */}
      <div className="flex justify-center mb-2">
        {isMyTurn ? (
          <span className="bg-yellow-400 text-yellow-900 font-bold px-4 py-1 rounded-full text-sm">
            Your Turn!
          </span>
        ) : (
          <span className="bg-white/20 text-white px-4 py-1 rounded-full text-sm">
            {playerNames.get(currentPlayerId ?? "") ?? "..."}&apos;s turn
          </span>
        )}
      </div>

      {/* My hand */}
      <div className="bg-green-800 p-4 border-t border-green-600">
        <CardHand
          cards={myCards}
          selectedCards={selectedCards}
          onToggleCard={toggleCard}
          isMyTurn={isMyTurn}
        />
        <div className="flex justify-center gap-3 mt-3">
          <button
            onClick={playCards}
            disabled={!canPlay}
            className="px-6 py-2 bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-400 text-white font-semibold rounded-xl transition"
          >
            Play ({selectedCards.length})
          </button>
          <button
            onClick={passPlay}
            disabled={!canPass}
            className="px-6 py-2 bg-gray-500 hover:bg-gray-600 disabled:bg-gray-400 text-white font-semibold rounded-xl transition"
          >
            Pass
          </button>
        </div>
      </div>
    </div>
  );
}
