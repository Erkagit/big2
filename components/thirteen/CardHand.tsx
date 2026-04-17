"use client";
import { Card } from "@/lib/games/thirteen/types";
import { CardComponent } from "./CardComponent";

interface CardHandProps {
  cards: Card[];
  selectedCards: string[];
  onToggleCard: (cardId: string) => void;
  isMyTurn: boolean;
}

export function CardHand({ cards, selectedCards, onToggleCard, isMyTurn }: CardHandProps) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-1">
        {cards.map(card => (
          <CardComponent
            key={card.id}
            card={card}
            selected={selectedCards.includes(card.id)}
            onClick={isMyTurn ? () => onToggleCard(card.id) : undefined}
          />
        ))}
      </div>
      {cards.length === 0 && (
        <p className="text-gray-400 italic text-sm">No cards remaining</p>
      )}
    </div>
  );
}
