"use client";
import { Card } from "@/lib/games/thirteen/types";
import { SUIT_ORDER } from "@/lib/games/thirteen/constants";

const SUIT_SYMBOLS: Record<string, string> = {
  diamonds: "♦",
  clubs: "♣",
  hearts: "♥",
  spades: "♠",
};

const SUIT_COLORS: Record<string, string> = {
  diamonds: "text-red-500",
  clubs: "text-gray-800",
  hearts: "text-red-500",
  spades: "text-gray-800",
};

interface CardComponentProps {
  card: Card;
  selected?: boolean;
  onClick?: () => void;
  faceDown?: boolean;
  small?: boolean;
}

export function CardComponent({ card, selected, onClick, faceDown, small }: CardComponentProps) {
  if (faceDown) {
    return (
      <div className={`${small ? "w-8 h-12" : "w-14 h-20"} bg-blue-700 rounded-lg border-2 border-blue-900 shadow`} />
    );
  }

  const symbol = SUIT_SYMBOLS[card.suit];
  const colorClass = SUIT_COLORS[card.suit];

  return (
    <div
      onClick={onClick}
      className={`
        ${small ? "w-8 h-12 text-xs" : "w-14 h-20 text-sm"}
        bg-white rounded-lg border-2 shadow cursor-pointer select-none
        flex flex-col items-center justify-between p-1
        transition-all duration-150
        ${selected ? "border-yellow-400 -translate-y-3 shadow-yellow-200 shadow-lg" : "border-gray-300 hover:-translate-y-1"}
        ${onClick ? "cursor-pointer" : "cursor-default"}
      `}
    >
      <span className={`font-bold leading-none ${colorClass}`}>{card.rank}</span>
      <span className={`text-lg leading-none ${colorClass}`}>{symbol}</span>
      <span className={`font-bold leading-none rotate-180 ${colorClass}`}>{card.rank}</span>
    </div>
  );
}
