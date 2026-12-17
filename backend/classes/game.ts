import { TileType, TurnPhase } from "./enum.js";
import type { Bank } from "./bank.js";
import type { Board } from "./board.js";
import type { Deck } from "./deck.js";
import type { Dice } from "./dice.js";
import type { Player } from "./player.js";
import { Property, Street } from "./property.js";
import type { Tile } from "./property.js";

// What one player gives in a trade.
export interface TradeSide {
    propertyIds: number[];
    money: number;
    jailCards: number;
}
 
// A trade proposed by one player to another. "give" is what the proposer gives away, "get" is what the proposer receives.
export interface Trade {
    from: Player;
    to: Player;
    give: TradeSide;
    get: TradeSide;
}

export class Game {
    private players: Player[];
    private currentPlayerIndex: number;
    private doublesInARow: number;
    private turnCount: number;
    private phase: TurnPhase;
    private canRollAgain: boolean;

    public chanceDeck: Deck;
    public communityChestDeck: Deck;
    public board: Board;
    public bank: Bank;
    public dice: Dice;
    // Lägg till detta inne i klassen Game i class.ts:
    public logs: string[] = [];

    public log(message: string): void {
        this.logs.push(message);
        console.log(message); // Behåll om du även vill se det i backend-terminalen
    }

    constructor(players: Player[], chanceDeck: Deck, communityChestDeck: Deck, board: Board, bank: Bank, dice: Dice) {
        this.players = players;
        this.currentPlayerIndex = 0;
        this.doublesInARow = 0;
        this.turnCount = 0;
        this.phase = TurnPhase.WaitingForRoll;
        this.canRollAgain = false;
        this.chanceDeck = chanceDeck;
        this.communityChestDeck = communityChestDeck;
        this.board = board;
        this.bank = bank;
        this.dice = dice;
    }

    getPlayers(): Player[] {
        return this.players;
    }

    getCurrentPlayer(): Player | null {
        return this.players[this.currentPlayerIndex] || null;
    }

    getPhase(): TurnPhase {
        return this.phase;
    }

    // Returnerar vilka val nuvarande spelare har just nu (perfekt för att rita upp knappar i UI)
    getAvailableActions(): string[] {
        const player = this.getCurrentPlayer();
        if (!player || this.phase === TurnPhase.GameOver) return [];

        const actions: string[] = [];

        if (this.phase === TurnPhase.WaitingForRoll) {
            actions.push("ROLL_DICE");
            if (player.inJail) {
                if (player.canAfford(50)) actions.push("PAY_JAIL_FINE");
                if (player.hasJailCard()) actions.push("USE_JAIL_CARD");
            }
        }

        if (this.phase === TurnPhase.ActionPhase) {
            const tile = this.board.getTile(player.position);
            if (tile instanceof Property && tile.owner === null && player.canAfford(tile.getPrice())) {
                actions.push("BUY_PROPERTY");
            }
            actions.push(this.canRollAgain ? "ROLL_AGAIN" : "END_TURN");
        }

        if (this.phase === TurnPhase.ResolveDebt) {
            actions.push("SELL_OR_MORTGAGE");
            actions.push("DECLARE_BANKRUPTCY");
        }

        return actions;
    }

    // --- VAL 1: Fängelseval före tärningskast ---
    payToLeaveJail(): boolean {
        const player = this.getCurrentPlayer();
        if (!player || this.phase !== TurnPhase.WaitingForRoll || !player.inJail || !player.canAfford(50)) {
            return false;
        }
        this.bank.collectPayment(player, 1000);
        player.leaveJail();
        return true;
    }

    useJailCard(): boolean {
        const player = this.getCurrentPlayer();
        if (!player || this.phase !== TurnPhase.WaitingForRoll || !player.inJail || !player.hasJailCard()) {
            return false;
        }
        const card = player.useJailCard();
        if (card?.origin) {
            card.origin.returnToBottomCard(card);
        }
        player.leaveJail();
        return true;
    }

    // --- VAL 2: Slå tärning ---
    rollDice(): void {
        const player = this.getCurrentPlayer();
        if (!player || this.phase !== TurnPhase.WaitingForRoll) return;

        this.turnCount++;
        this.canRollAgain = false;
        const roll = this.dice.roll();
        const isDouble = this.dice.isDouble();

        // Hantera tärningskast i fängelse
        if (player.inJail) {
            if (isDouble) {
                player.leaveJail();
                // Kommer man ut via dubbel får man flytta, men inte slå igen
                this.moveAndLand(player, roll);
            } else if (player.addJailTurn() >= 3) {
                // Tvingas betala 1 000 kr efter 3 misslyckade försök
                this.bank.collectPayment(player, 1000);
                player.leaveJail();
                if (player.balance < 0) {
                    this.phase = TurnPhase.ResolveDebt;
                } else {
                    this.moveAndLand(player, roll);
                }
            } else {
                // Stannar i fängelse, turen går vidare till ActionPhase (så spelaren kan t.ex. bygga/inteckna innan End Turn)
                this.phase = TurnPhase.ActionPhase;
            }
            return;
        }

        // Hantera dubbel utanför fängelse
        if (isDouble) {
            this.doublesInARow++;
            if (this.doublesInARow === 3) {
                player.goToJail();
                this.phase = TurnPhase.ActionPhase;
                return;
            }
            this.canRollAgain = true;
        }

        this.moveAndLand(player, roll);
    }

    private moveAndLand(player: Player, roll: number): void {
        player.position = this.board.getNewPosition(player.position, roll, player);
        const tile = this.board.getTile(player.position);
        if (tile) {
            this.handleTileLanding(player, tile);
        }

        // Hamnade spelaren i fängelse via ruta/kort får den inte slå igen
        if (player.inJail) {
            this.canRollAgain = false;
        }

        if (player.balance < 0) {
            this.phase = TurnPhase.ResolveDebt;
        } else {
            this.phase = TurnPhase.ActionPhase;
        }
    }

    // --- VAL 3: Köpa fastigheten spelaren står på ---
    buyCurrentProperty(): boolean {
        const player = this.getCurrentPlayer();
        if (!player || this.phase !== TurnPhase.ActionPhase) return false;

        const tile = this.board.getTile(player.position);
        if (tile instanceof Property) {
            return tile.buy(player);
        }
        return false;
    }

    // --- VAL 4: Bygga, sälja och inteckna ---
    buildHouse(street: Street): boolean {
        const player = this.getCurrentPlayer();
        if (!player || street.owner !== player || this.phase !== TurnPhase.ActionPhase) return false;
        return street.buildHouse(this);
    }

    buildHotel(street: Street): boolean {
        const player = this.getCurrentPlayer();
        if (!player || street.owner !== player || this.phase !== TurnPhase.ActionPhase) return false;
        return street.buildHotel(this);
    }

    sellHouse(street: Street, count: number = 1): void {
        const player = this.getCurrentPlayer();
        if (!player || street.owner !== player) return;
        this.bank.sellHouses(street, count);
        this.checkDebtResolved(player);
    }

    sellHotel(street: Street): void {
        const player = this.getCurrentPlayer();
        if (!player || street.owner !== player) return;
        this.bank.sellHotels(street, 1);
        this.checkDebtResolved(player);
    }

    mortgageProperty(property: Property): void {
        const player = this.getCurrentPlayer();
        if (!player || property.owner !== player) return;
        property.mortgage();
        this.checkDebtResolved(player);
    }

    unmortgageProperty(property: Property): void {
        const player = this.getCurrentPlayer();
        if (!player || property.owner !== player || this.phase !== TurnPhase.ActionPhase) return;
        property.unmortgage();
    }

    private checkDebtResolved(player: Player): void {
        if (this.phase === TurnPhase.ResolveDebt && player.balance >= 0) {
            this.phase = TurnPhase.ActionPhase;
        }
    }

    // --- VAL 5: Gå i konkurs (om spelaren inte kan/vill betala sin skuld) ---
    declareBankruptcy(): void {
        const player = this.getCurrentPlayer();
        if (!player || this.phase !== TurnPhase.ResolveDebt) return;

        player.declareBankrupt(this.board);
        this.canRollAgain = false;
        this.advanceToNextPlayer();
    }

    // --- VAL 6: Avsluta sin tur (eller slå igen vid dubbel) ---
    endTurn(): boolean {
        const player = this.getCurrentPlayer();
        if (!player || this.phase !== TurnPhase.ActionPhase) return false;

        if (this.canRollAgain && !player.inJail) {
            this.phase = TurnPhase.WaitingForRoll;
            return true;
        }

        this.advanceToNextPlayer();
        return true;
    }

    private advanceToNextPlayer(): void {
        const activePlayers = this.players.filter(p => !p.getIsBankrupt());
        if (activePlayers.length <= 1) {
            this.phase = TurnPhase.GameOver;
            return;
        }

        this.doublesInARow = 0;
        this.canRollAgain = false;

        do {
            this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
        } while (this.players[this.currentPlayerIndex]?.getIsBankrupt());

        this.phase = TurnPhase.WaitingForRoll;
    }

    // Behåll drawCard() och handleTileLanding() precis som du redan har skrivit dem
    drawCard(player: Player, deck: Deck): void {
        const card = deck.drawCard();
        if (!card) return;

        console.log(`${player.name} drew: ${card.getDescription()}`);
        const oldPosition = player.position;
        card.applyEffect(player, this);
        if (!card.isKept()) {
            deck.returnToBottomCard(card);
        }

        if (player.position !== oldPosition && !player.inJail) {
            const tile = this.board.getTile(player.position);
            if (tile) {
                this.handleTileLanding(player, tile);
            }
        }
    }

    handleTileLanding(player: Player, tile: Tile): void {
        if (tile instanceof Property) {
            tile.onLand(player, this);
            return;
        }

        switch (tile.type) {
            case TileType.GoToJail:
                player.goToJail();
                break;
            case TileType.Tax:
                this.bank.collectTax(player, this, tile.taxAmount);
                break;
            case TileType.Chance:
                this.drawCard(player, this.chanceDeck);
                break;
            case TileType.CommunityChest:
                this.drawCard(player, this.communityChestDeck);
                break;
            case TileType.Corner:
            case TileType.Property:
                break;
        }
    }

     private pendingTrade: Trade | null = null;
 
    // Returns the trade that is waiting for an answer, or null if there is none.
    getPendingTrade(): Trade | null {
        return this.pendingTrade;
    }
 
    // Returns true if the property can be traded: there must be no buildings on it or on any street in its colour group.
    isTradeable(property: Property): boolean {
        return property.getGroupProperties(this).every(
            (p) => !(p instanceof Street) || (p.getHouses() === 0 && !p.hasHotel())
        );
    }
 
    // Checks that a player really can give what is offered. Returns an error message, or null if everything is fine.
    private checkTradeSide(player: Player, side: TradeSide): string | null {
        if (!Number.isInteger(side.money) || side.money < 0 || !Number.isInteger(side.jailCards) || side.jailCards < 0) {
            return `Ogiltigt belopp eller antal kort från ${player.name}.`;
        }
        if (new Set(side.propertyIds).size !== side.propertyIds.length) {
            return `Samma fastighet är vald flera gånger av ${player.name}.`;
        }
        if (player.balance < side.money) {
            return `${player.name} har inte råd med ${side.money} kr.`;
        }
        if (player.getCards().length < side.jailCards) {
            return `${player.name} har inte så många kort.`;
        }
        for (const id of side.propertyIds) {
            const tile = this.board.getTile(id);
            if (!(tile instanceof Property) || tile.owner !== player) {
                return `${player.name} äger inte fastigheten med id ${id}.`;
            }
            if (!this.isTradeable(tile)) {
                return `${tile.getName()} kan inte bytas eftersom det finns byggnader i dess färggrupp.`;
            }
        }
        return null;
    }
 
    // Returns a short text about what a trade side contains, used in the log.
    private describeTradeSide(side: TradeSide): string {
        const parts = side.propertyIds.map((id) => this.board.getTile(id)?.getName() ?? `ruta ${id}`);
        if (side.money > 0) parts.push(`${side.money} kr`);
        if (side.jailCards > 0) parts.push(`${side.jailCards} frikort`);
        return parts.length > 0 ? parts.join(", ") : "ingenting";
    }
 
    // Lets the current player propose a trade to another player. Returns an error message, or null if the proposal was made.
    proposeTrade(to: Player, give: TradeSide, get: TradeSide): string | null {
        const from = this.getCurrentPlayer();
        if (!from) return "Ingen aktiv spelare.";
        if (this.pendingTrade) return "Det finns redan ett förslag som väntar på svar.";
        if (to === from) return "Du kan inte byta med dig själv.";
        if (from.getIsBankrupt() || to.getIsBankrupt()) return "Bankrutta spelare kan inte byta.";
 
        const isEmpty = (side: TradeSide) => side.propertyIds.length === 0 && side.money === 0 && side.jailCards === 0;
        if (isEmpty(give) && isEmpty(get)) return "Förslaget är tomt.";
 
        const error = this.checkTradeSide(from, give) ?? this.checkTradeSide(to, get);
        if (error) return error;
 
        this.pendingTrade = { from, to, give, get };
        this.log(`${from.name} föreslår ett byte med ${to.name}: ${from.name} ger ${this.describeTradeSide(give)}, ${to.name} ger ${this.describeTradeSide(get)}.`);
        return null;
    }
 
    // Moves money, properties and cards from one player to another. Mortgaged properties stay mortgaged.
    private transferTradeSide(giver: Player, receiver: Player, side: TradeSide): void {
        giver.balance -= side.money;
        receiver.balance += side.money;
        for (const id of side.propertyIds) {
            const tile = this.board.getTile(id);
            if (tile instanceof Property) {
                tile.owner = receiver;
            }
        }
        for (let i = 0; i < side.jailCards; i++) {
            const card = giver.useJailCard();
            if (card) receiver.addCard(card);
        }
    }
 
    // The player who was asked accepts the pending trade. Everything is checked again since balances and properties may have changed. Returns an error message, or null if the trade was made.
    acceptTrade(): string | null {
        const trade = this.pendingTrade;
        if (!trade) return "Det finns inget byte att acceptera.";
 
        const error = this.checkTradeSide(trade.from, trade.give) ?? this.checkTradeSide(trade.to, trade.get);
        if (error) {
            this.pendingTrade = null;
            this.log(`Bytet avbröts: ${error}`);
            return error;
        }
 
        this.transferTradeSide(trade.from, trade.to, trade.give);
        this.transferTradeSide(trade.to, trade.from, trade.get);
        this.pendingTrade = null;
        this.log(`${trade.to.name} accepterade bytet med ${trade.from.name}.`);
        return null;
    }
 
    // The player who was asked declines the pending trade.
    declineTrade(): void {
        const trade = this.pendingTrade;
        if (!trade) return;
        this.pendingTrade = null;
        this.log(`${trade.to.name} avvisade ${trade.from.name}s förslag.`);
    }
 
    // The proposer withdraws the pending trade.
    cancelTrade(): void {
        const trade = this.pendingTrade;
        if (!trade) return;
        this.pendingTrade = null;
        this.log(`${trade.from.name} drog tillbaka sitt förslag.`);
    }

    isGameOver(): boolean {
        return this.phase === TurnPhase.GameOver;
    }

    getWinner(): Player | null {
        if (!this.isGameOver()) return null;
        return this.players.find(p => !p.getIsBankrupt()) || null;
    }
}