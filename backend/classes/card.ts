import type { Deck } from "./deck.js";
import type { Game } from "./game.js";
import type { Player } from "./player.js";

export class Card {
    private description: string;
    private effectType: string;
    private cardEffect: number;
    // The deck the card was drawn from, so it can be returned there if the player keeps it for a while.
    public origin: Deck | null = null;

    constructor(description: string, effectType: string, cardEffect: number) {
        this.description = description;
        this.effectType = effectType;
        this.cardEffect = cardEffect;
    }

    // Returns the description of the card.
    getDescription(): string {
        return this.description;
    }

    // Returns true if the player keeps the card in their hand instead of it going back to the deck.
    isKept(): boolean {
        return this.effectType === "jailFree";
    }

    // Applies the effect of the card to the given player.
    applyEffect(player: Player, game: Game): void {
        const boardSize = game.board.getTiles().length;

        switch (this.effectType) {
            case "move": {
                // Moves the player forward (or backward if negative) a number of steps and collects 2 000 kr when passing "Go".
                const target = player.position + this.cardEffect;
                if (target >= boardSize) {
                    player.balance += 2000;
                }
                player.position = (target + boardSize) % boardSize;
                break;
            }
            case "moveTo":
                // Moves the player to the position in cardEffect and collects 2 000 kr when passing "Go".
                if (this.cardEffect < player.position) {
                    player.balance += 2000;
                }
                player.position = this.cardEffect;
                break;
            case "money":
                player.balance += this.cardEffect;
                break;
            case "jail":
                player.goToJail();
                break;
            case "jailFree":
                player.addCard(this);
                break;
            default:
                console.log("Okänd effekt på kortet");
        }

    }
}