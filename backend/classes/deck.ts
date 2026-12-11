import type { Card } from "./card.js";

export class Deck {
    private cards: Card[];

    constructor(cards: Card[]) {
        this.cards = cards;
    }

    // Shuffles the deck using the Fisher-Yates algorithm.
    shuffle(): void {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = this.cards[i] as Card;
            this.cards[i] = this.cards[j] as Card;
            this.cards[j] = temp;
        }
    }

    // Draws a card from the top of the deck and returns it. If the deck is empty, returns null.
    drawCard(): Card | null {
        if (this.cards.length === 0) {
            return null;
        }
        const card = this.cards.pop() || null;
        if (card) {
            card.origin = this;
        }
        return card;
    }

    // Puts a card at the bottom of the deck.
    returnToBottomCard(card: Card): void {
        this.cards.unshift(card);
    }

    // Returns the number of cards remaining in the deck.
    cardsRemaining(): number {
        return this.cards.length;
    }
}