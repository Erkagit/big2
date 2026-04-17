"use client";
import { useState, useEffect, useCallback } from "react";
import { socket } from "@/socket/thirteenClient";
import { Card, HandState, MatchState, TablePlay, ScoreboardEntry } from "@/lib/games/thirteen/types";
import { sortCards } from "@/lib/games/thirteen/cards";

export function useThirteenMatch(roomId: string | null, playerId: string | null) {
  const [hand, setHand] = useState<HandState | null>(null);
  const [match, setMatch] = useState<MatchState | null>(null);
  const [myCards, setMyCards] = useState<Card[]>([]);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [tablePlay, setTablePlay] = useState<TablePlay | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [scoreboard, setScoreboard] = useState<ScoreboardEntry[]>([]);
  const [handResult, setHandResult] = useState<{
    winnerPlayerId: string;
    remainingCounts: { playerId: string; remainingCards: number }[];
  } | null>(null);
  const [matchResult, setMatchResult] = useState<{
    winnerPlayerId: string;
    finalScoreboard: ScoreboardEntry[];
  } | null>(null);
  const [opponentCardCounts, setOpponentCardCounts] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    socket.on("match:started", ({ match: m, hand: h }: { match: MatchState; hand: HandState }) => {
      setMatch(m); setHand(h);
      setHandResult(null); setTablePlay(null); setSelectedCards([]);
    });
    socket.on("hand:dealt", ({ yourCards }: { yourCards: Card[] }) => {
      setMyCards(sortCards(yourCards));
    });
    socket.on("turn:started", ({ currentPlayerId: cp, tablePlay: tp }: { currentPlayerId: string; tablePlay: TablePlay | null }) => {
      setCurrentPlayerId(cp); setTablePlay(tp ?? null);
    });
    socket.on("play:accepted", ({ playedCards, tablePlay: tp, nextPlayerId }: { playedCards: Card[]; tablePlay: TablePlay; nextPlayerId: string }) => {
      setTablePlay(tp); setCurrentPlayerId(nextPlayerId); setSelectedCards([]);
      setMyCards(prev => prev.filter(c => !playedCards.some(p => p.id === c.id)));
    });
    socket.on("player:passed", ({ nextPlayerId }: { nextPlayerId: string }) => {
      setCurrentPlayerId(nextPlayerId);
    });
    socket.on("trick:reset", () => { setTablePlay(null); });
    socket.on("hand:ended", (result: { winnerPlayerId: string; remainingCounts: { playerId: string; remainingCards: number }[] }) => {
      setHandResult(result);
      const counts = new Map<string, number>();
      for (const r of result.remainingCounts) counts.set(r.playerId, r.remainingCards);
      setOpponentCardCounts(counts);
    });
    socket.on("scoreboard:updated", ({ scoreboard: sb }: { scoreboard: ScoreboardEntry[] }) => setScoreboard(sb));
    socket.on("match:finished", (result: { winnerPlayerId: string; finalScoreboard: ScoreboardEntry[] }) => setMatchResult(result));
    return () => {
      socket.off("match:started"); socket.off("hand:dealt");
      socket.off("turn:started"); socket.off("play:accepted");
      socket.off("player:passed"); socket.off("trick:reset");
      socket.off("hand:ended"); socket.off("scoreboard:updated");
      socket.off("match:finished");
    };
  }, []);

  const playCards = useCallback(() => {
    if (roomId && playerId && selectedCards.length > 0) {
      socket.emit("hand:play", { roomId, playerId, cardIds: selectedCards });
    }
  }, [roomId, playerId, selectedCards]);

  const passPlay = useCallback(() => {
    if (roomId && playerId) socket.emit("hand:pass", { roomId, playerId });
  }, [roomId, playerId]);

  const toggleCard = useCallback((cardId: string) => {
    setSelectedCards(prev =>
      prev.includes(cardId) ? prev.filter(id => id !== cardId) : [...prev, cardId]
    );
  }, []);

  return {
    hand, match, myCards, selectedCards, tablePlay, currentPlayerId,
    scoreboard, handResult, matchResult, opponentCardCounts,
    playCards, passPlay, toggleCard,
  };
}
