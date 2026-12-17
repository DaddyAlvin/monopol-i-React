import type { Board } from "./board.js";
import type { Card } from "./card.js";
import { Property } from "./property.js";

export class Player {
    private id: number;
    public name: string;
    public position: number;
    public balance: number;
    private cardInHand: Card[] = [];
    public inJail: boolean;
    private isBankrupt: boolean;
    private jailTurns: number;

    constructor(id: number, name: string) {
        this.id = id;
        this.name = name;
        this.position = 0;
        this.balance = 30000;
        this.cardInHand = [];
        this.inJail = false;
        this.isBankrupt = false;
        this.jailTurns = 0;
    }

    // Returns an array of properties owned by the player from the given board.
    getProperties(board: Board): Property[] {
    return board.getTiles().filter(
        (tile): tile is Property => tile instanceof Property && tile.owner === this
    );
    }

    // Returns true if the player has enough money to pay the given amount.
    canAfford(amount: number): boolean {
        return this.balance >= amount;
    }

    // Returns the total worth of the player: the balance plus the price of all owned properties.
    getNetWorth(board: Board): number {
        return this.balance + this.getProperties(board).reduce((sum, property) => sum + property.getPrice(), 0);
    }

    // Returns true if the player has gone bankrupt.
    getIsBankrupt(): boolean {
        return this.isBankrupt;
    }

    // Sends the player straight to jail (position 10) without collecting 2 000 kr for passing "Go".
    goToJail(): void {
        this.inJail = true;
        this.position = 10;
        this.jailTurns = 0;
    }

    getJailTurns(): number {
    return this.jailTurns;
        }

    // Lets the player out of jail.
    leaveJail(): void {
        this.inJail = false;
        this.jailTurns = 0;
    }

    // Counts one more turn spent in jail and returns the total number of turns spent there.
    addJailTurn(): number {
        this.jailTurns++;
        return this.jailTurns;
    }

    // Adds a card the player keeps in their hand, for example "get out of jail free".
    addCard(card: Card): void {
        this.cardInHand.push(card);
    }

        // Returns the cards the player holds.
    getCards(): Card[] {
        return this.cardInHand;   // byt till det fältnamn du faktiskt har
    }

    // Returns true if the player holds a "get out of jail free" card.
    hasJailCard(): boolean {
        return this.cardInHand.length > 0;
    }

    // Removes and returns a "get out of jail free" card from the player's hand, or null if the player has none.
    useJailCard(): Card | null {
        return this.cardInHand.pop() || null;
    }

    // Declares the player bankrupt, gives all properties and cards back and removes the player from the game.
    declareBankrupt(board: Board): void {
        this.getProperties(board).forEach(property => property.release());
        this.cardInHand.forEach(card => card.origin?.returnToBottomCard(card));
        this.cardInHand = [];
        this.balance = 0;
        this.inJail = false;
        this.isBankrupt = true;
        console.log(`${this.name} went bankrupt`);
    }
}
