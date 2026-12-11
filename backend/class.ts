export class Dice {
    // Represents a pair of six-sided dice.
    private die1: number = 1;
    private die2: number = 1;

    // Rolls the dice and returns the total value.
    roll(): number {
        this.die1 = Math.floor(Math.random() * 6) + 1;
        this.die2 = Math.floor(Math.random() * 6) + 1;
        return this.die1 + this.die2;
    }

    //Checks if the dice are equal (double) and returns a boolean.
    isDouble(): boolean {
        return this.die1 === this.die2;
    }
}

// Represents a tile on the Monopoly board such as goToJail etc.
export enum TileType {
    Property = "property",
    Chance = "chance",
    CommunityChest = "community_chest",
    Tax = "tax",
    GoToJail = "go_to_jail",
    Corner = "corner"
}

// Represents a tile on the Monopoly board.
export class Tile {
    private tileId: number;
    private name: string;
    public position: number;
    public type: TileType;
    public game: Game;

    constructor(tileId: number, name: string, position: number, type: TileType, game: Game) {
        this.tileId = tileId;
        this.name = name;
        this.position = position;
        this.type = type;
        this.game = game;
    }

    // This method is called when a player lands on the tile. It can be overridden by subclasses to implement specific behavior. Polymorphism in other words.
    onLand(player: Player, game: Game): void {
        console.log(`${player.name} landed on ${this.name}`);
    }
}

export abstract class Property extends Tile {
    private price: number;
    private mortgageValue: number;
    private isMortgaged: boolean;
    private group: number;
    public owner: Player | null = null;

    constructor(propertyId: number, name: string, position: number, price: number, mortgageValue: number, group: number, game: Game) {
        super(propertyId, name, position, TileType.Property, game);
        this.price = price;
        this.mortgageValue = mortgageValue;
        this.isMortgaged = false;
        this.group = group;
        this.owner = null;
    }

    mortgage(): void {}
    unmortgage(): void {}
    onLand(player: Player, game: Game): void {}
    //polmorphic method for street station and utility to calculate rent based on the type of property and the game state.
    abstract calculateRent(game: Game): number;
}

export enum ColorGroup { Brown, LightBlue, Pink, Orange, Red, Yellow, Green, DarkBlue }

export class Street extends Property{
    private baseRent: number;
    private rent: number;
    private houses: number;
    private hotels: boolean;
    private colourGroup: ColorGroup;

    constructor(propertyId: number, name: string, position: number, price: number, mortgageValue: number, group: number, baseRent: number, rent: number, houses: number, hotels: boolean, colourGroup: ColorGroup, game: Game) {
        super(propertyId, name, position, price, mortgageValue, group, game);
        this.baseRent = baseRent;
        this.rent = rent;
        this.houses = houses;
        this.hotels = hotels;
        this.colourGroup = colourGroup;
    }

    calculateRent(game: Game): number {
        return this.baseRent;
    } 
}

export class Utility extends Property{
    private multiplierSingle: number;
    private multiplierDouble: number;
    private baseRent: number;

    constructor(propertyId: number, name: string, position: number, price: number, mortgageValue: number, group: number, multiplierSingle: number, multiplierDouble: number, game: Game, baseRent: number) {
        super(propertyId, name, position, price, mortgageValue, group, game);
        this.multiplierSingle = multiplierSingle;
        this.multiplierDouble = multiplierDouble;
        this.baseRent = baseRent;
    }

    calculateRent(game: Game): number {
        return this.baseRent;
    }
}

export class Station extends Property{
    private rent: number;
    private stationsOwned: number;

    constructor(propertyId: number, name: string, position: number, price: number, mortgageValue: number, group: number, rent: number, stationsOwned: number, game: Game) {
        super(propertyId, name, position, price, mortgageValue, group, game);
        this.rent = rent;
        this.stationsOwned = stationsOwned;
    }
    calculateRent(game: Game): number {
        return this.rent;
    }
}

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
        this.balance = 1500;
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
}

export class Card {
    private description: string;
    private effectType: string;
    private cardEffect: number;

    constructor(description: string, effectType: string, cardEffect: number) {
        this.description = description;
        this.effectType = effectType;
        this.cardEffect = cardEffect;
    }

    // Applies the effect of the card to the given player.
    applyEffect(player: Player): void {
        switch (this.effectType) {
            case "move":
                player.position += this.cardEffect;
                break;
            case "money":
                player.balance += this.cardEffect;
                break;
            case "jail":
                player.inJail = true;
                break;
            default:
                console.log("Okänd effekt på kortet");
        }

    }
}

export class Board {
    private tiles: Tile[];

    constructor(tiles: Tile[]) {
        this.tiles = tiles;
    }

    // Returns an array of all tiles on the board.
    getTiles(): Tile[] {
        return this.tiles;
    }

    // Returns the tile at the given position on the board, or null if no tile exists at that position.
    getTile(position: number): Tile | null {
        return this.tiles.find(tile => tile.position === position) || null;
    }

    // Calculates the new position of a player after rolling the dice, taking into account passing "Go" and collecting $200.
    getNewPosition(currentPosition: number, roll: number, player: Player): number {
        const newPosition = (currentPosition + roll) % this.tiles.length;
        player.position > 39 ? player.balance += 200 : null;
        return newPosition;
    }

    // Returns the type of tile at the given position on the board, or null if no tile exists at that position.
    getTileType(position: number): string | null {
        const tile = this.tiles.find(tile => tile.position === position);
        return tile ? tile.type : null;
    }
}

export class Bank {
    private availableFunds: number;
    private availableHouses: number;
    private availableHotels: number;
    private properties: Tile[];

    constructor(availableFunds: number, availableHouses: number, availableHotels: number, properties: Tile[]) {
        this.availableFunds = availableFunds;
        this.availableHouses = availableHouses;
        this.availableHotels = availableHotels;
        this.properties = properties;
    }

    // Collects a tax amount from the given player and adds it to the bank's available funds.
    collectTax(player: Player, game: Game, amount: number): void {
        player.balance -= amount;
        this.availableFunds += amount;
    }
    sellHouses(street:Street, numberOfHouses:number): void {
        //vilket hus som ska säljas o mängden av hus som ska säljas, uppdatera bankens tillgängliga hus och spelarens balans
        this.availableHouses += numberOfHouses;
        //street.houses -= numberOfHouses;
    }
    sellHotels(street:Street, numberOfHotels:number): void {
        //vilket hotell som ska säljas o mängden av hotell som ska säljas, uppdatera bankens tillgängliga hotell och spelarens balans
        this.availableHotels += numberOfHotels;
        //street.hotels -= numberOfHotels;
    }
}

export class Deck {
    private cards: Card[];

    constructor(cards: Card[]) {
        this.cards = cards;
    }

    //shuffle(): void {

    // Draws a card from the top of the deck and returns it. If the deck is empty, returns null.
    drawCard(): Card | null {
        if (this.cards.length === 0) {
            return null;
        }
        return this.cards.pop() || null;
    }

    // Returns the number of cards remaining in the deck.
    returnToBottomCard(card: Card): void {
        this.cards.unshift(card);
    }
}

export class Game {
    private players: Player[];
    private currentPlayerIndex: number;

    public chanceDeck: Deck;
    public communityChestDeck: Deck;
    public board: Board;
    public bank: Bank;
    public dice: Dice;

    constructor(players: Player[], chanceDeck: Deck, communityChestDeck: Deck, board: Board, bank: Bank, dice: Dice) {
        this.players = players;
        this.currentPlayerIndex = 0;
        this.chanceDeck = chanceDeck;
        this.communityChestDeck = communityChestDeck;
        this.board = board;
        this.bank = bank;
        this.dice = dice;
    }

    // Starts the game loop, which continues until the game is over (i.e., a player goes bankrupt).
    startGameLoop(): void {
        while (!this.isGameOver()) {
            this.gameLoop();
        }
    }

    // Checks if any player has gone bankrupt, which ends the game.
    isGameOver(): boolean {
        return this.players.some(player => player.balance <= 0);
    }

    // Executes a single turn for the current player, rolling the dice, moving to the new position, and handling the tile they land on. Then moves to the next player.
    gameLoop(): void {
        const currentPlayer = this.players[this.currentPlayerIndex];
        if (!currentPlayer) return;

        const roll = this.dice.roll();
        currentPlayer.position = this.board.getNewPosition(currentPlayer.position, roll, currentPlayer);
        const tile = this.board.getTile(currentPlayer.position);
        if (tile) {
            this.handleTileLanding(currentPlayer, tile);
        }

        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    }

    // Handles the effect of a player landing on a tile.
    handleTileLanding(player: Player, tile: Tile): void {
        if (tile instanceof Property) {
            tile.onLand(player, this);
            return;
        }

        switch (tile.type) {
            case TileType.GoToJail:
                player.inJail = true;
                player.position = 10;
                break;
            case TileType.Tax:
                player.balance -= 200;
                break;
            case TileType.Chance: {
                const card = this.chanceDeck.drawCard();
                if (card) {
                    card.applyEffect(player);
                    this.chanceDeck.returnToBottomCard(card);
                }
                break;
            }
            case TileType.CommunityChest: {
                const card = this.communityChestDeck.drawCard();
                if (card) {
                    card.applyEffect(player);
                    this.communityChestDeck.returnToBottomCard(card);
                }
                break;
            }
            case TileType.Corner:
            case TileType.Property:
                break;
        }
    }
}