export type Suit = "diamonds" | "clubs" | "hearts" | "spades";
export type Rank = "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K" | "A" | "2";

export type Card = { id: string; suit: Suit; rank: Rank };

export type PlayerState = {
  id: string; name: string; seatIndex: number; isHost: boolean;
  isReady: boolean; isConnected: boolean; isEliminated: boolean; totalScore: number;
};

export type RoomState = {
  id: string; status: "lobby" | "in_match" | "finished";
  maxPlayers: 4; hostPlayerId: string; players: PlayerState[]; createdAt: number;
};

export type ComboType = "single" | "pair" | "triple" | "straight" | "flush" | "full_house" | "four_of_a_kind" | "straight_flush";

export type TablePlay = {
  playerId: string; cardIds: string[]; cards: Card[];
  comboType: ComboType; comboLength: 1 | 2 | 3 | 5; strengthKey: string;
};

export type HandState = {
  id: string; matchId: string; handNumber: number;
  currentPlayerId: string; startingPlayerId: string;
  controlPlayerId: string | null; tablePlay: TablePlay | null;
  consecutivePasses: number; hasStarted: boolean; hasEnded: boolean;
  winnerPlayerId: string | null;
};

export type ScoreboardEntry = {
  playerId: string; playerName: string; totalScore: number;
  isEliminated: boolean; place?: number;
};

export type MatchState = {
  id: string; roomId: string; status: "waiting" | "active" | "finished";
  handNumber: number; activePlayerIds: string[];
  eliminatedPlayerIds: string[]; previousHandWinnerPlayerId: string | null;
  winnerPlayerId: string | null;
};
