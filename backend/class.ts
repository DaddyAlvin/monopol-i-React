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

    // Returns the total value of the last roll without rolling again.
    getTotal(): number {
        return this.die1 + this.die2;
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
    // Amount to pay when landing on a tax tile, only used by TileType.Tax.
    public taxAmount: number;

    constructor(tileId: number, name: string, position: number, type: TileType, game: Game, taxAmount: number = 200) {
        this.tileId = tileId;
        this.name = name;
        this.position = position;
        this.type = type;
        this.game = game;
        this.taxAmount = taxAmount;
    }

    // Returns the id of the tile.
    getTileId(): number {
        return this.tileId;
    }

    // Returns the name of the tile.
    getName(): string {
        return this.name;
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

    // Returns the purchase price of the property.
    getPrice(): number {
        return this.price;
    }

    // Returns the mortgage value of the property.
    getMortgageValue(): number {
        return this.mortgageValue;
    }

    // Returns the group (colour set, stations or utilities) the property belongs to.
    getGroup(): number {
        return this.group;
    }

    // Returns true if the property is currently mortgaged.
    getIsMortgaged(): boolean {
        return this.isMortgaged;
    }

    // Returns all properties on the board that belong to the same group as this one.
    getGroupProperties(game: Game): Property[] {
        return game.board.getTiles().filter(
            (tile): tile is Property => tile instanceof Property && tile.group === this.group
        );
    }

    // Returns how many properties in the group are owned by the owner of this property.
    countOwnedInGroup(game: Game): number {
        if (this.owner === null) {
            return 0;
        }
        return this.getGroupProperties(game).filter(property => property.owner === this.owner).length;
    }

    // Returns true if the owner of this property owns every property in the group.
    ownsFullGroup(game: Game): boolean {
        if (this.owner === null) {
            return false;
        }
        return this.getGroupProperties(game).every(property => property.owner === this.owner);
    }

    // Lets the player buy the property from the bank if it is unowned and the player can afford it. Returns true if the property was bought.
    buy(player: Player): boolean {
        if (this.owner !== null || !player.canAfford(this.price)) {
            return false;
        }
        this.game.bank.collectPayment(player, this.price);
        this.owner = player;
        console.log(`${player.name} bought ${this.getName()} for ${this.price}`);
        return true;
    }

    // Mortgages the property, the owner receives the mortgage value from the bank.
    mortgage(): void {
        if (this.owner === null || this.isMortgaged) {
            return;
        }
        this.game.bank.payPlayer(this.owner, this.mortgageValue);
        this.isMortgaged = true;
    }

    // Unmortgages the property by paying the mortgage value plus 10% interest to the bank.
    unmortgage(): void {
        if (this.owner === null || !this.isMortgaged) {
            return;
        }
        const cost = Math.ceil(this.mortgageValue * 1.1);
        if (!this.owner.canAfford(cost)) {
            return;
        }
        this.game.bank.collectPayment(this.owner, cost);
        this.isMortgaged = false;
    }

    // Gives the property back to the bank, used when a player goes bankrupt.
    release(): void {
        this.owner = null;
        this.isMortgaged = false;
    }

    // Called when a player lands on the property. Unowned properties are bought if the player can afford it, otherwise rent is paid to the owner.
    onLand(player: Player, game: Game): void {
        super.onLand(player, game);

        const owner = this.owner;
        if (owner === null) {
            this.buy(player);
            return;
        }
        if (owner === player || this.isMortgaged) {
            return;
        }

        const rent = this.calculateRent(game);
        player.balance -= rent;
        owner.balance += rent;
        console.log(`${player.name} paid ${rent} in rent to ${owner.name}`);
    }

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
    private rentTable: number[];

    constructor(propertyId: number, name: string, position: number, price: number, mortgageValue: number, group: number, baseRent: number, rent: number, houses: number, hotels: boolean, colourGroup: ColorGroup, game: Game, rentTable: number[] = []) {
        super(propertyId, name, position, price, mortgageValue, group, game);
        this.baseRent = baseRent;
        this.rent = rent;
        this.houses = houses;
        this.hotels = hotels;
        this.colourGroup = colourGroup;
        // Rent for 0-4 houses and a hotel. If no table is given, a standard multiplier of the base rent is used.
        this.rentTable = rentTable.length === 6 ? rentTable : [1, 5, 15, 45, 80, 125].map(multiplier => baseRent * multiplier);
    }

    // Returns the number of houses on the street.
    getHouses(): number {
        return this.houses;
    }

    // Returns true if the street has a hotel.
    hasHotel(): boolean {
        return this.hotels;
    }

    // Returns the colour group of the street.
    getColourGroup(): ColorGroup {
        return this.colourGroup;
    }

    // Returns the cost of building one house (or the hotel) on the street, which depends on the colour group.
    getHouseCost(): number {
        switch (this.colourGroup) {
            case ColorGroup.Brown:
            case ColorGroup.LightBlue:
                return 50;
            case ColorGroup.Pink:
            case ColorGroup.Orange:
                return 100;
            case ColorGroup.Red:
            case ColorGroup.Yellow:
                return 150;
            case ColorGroup.Green:
            case ColorGroup.DarkBlue:
                return 200;
        }
    }

    // Adds houses to the street, called by the bank when the owner buys houses.
    addHouses(numberOfHouses: number): void {
        this.houses += numberOfHouses;
    }

    // Removes houses from the street, called by the bank when the owner sells houses.
    removeHouses(numberOfHouses: number): void {
        this.houses = Math.max(0, this.houses - numberOfHouses);
    }

    // Replaces the houses on the street with a hotel.
    addHotel(): void {
        this.houses = 0;
        this.hotels = true;
    }

    // Removes the hotel from the street.
    removeHotel(): void {
        this.hotels = false;
    }

    // Returns 0-4 for houses and 5 for a hotel, used to make sure the owner builds evenly.
    private getBuildingLevel(): number {
        return this.hotels ? 5 : this.houses;
    }

    // Returns true if the owner is allowed to build on the street: the whole colour group is owned, none of it is mortgaged and the street is not ahead of the others.
    canBuild(game: Game): boolean {
        if (this.owner === null || this.hotels || !this.ownsFullGroup(game)) {
            return false;
        }
        const streets = this.getGroupProperties(game).filter(
            (property): property is Street => property instanceof Street
        );
        return streets.every(street => !street.getIsMortgaged() && this.getBuildingLevel() <= street.getBuildingLevel());
    }

    // Builds a house on the street if the rules allow it. Returns true if a house was built.
    buildHouse(game: Game): boolean {
        if (!this.canBuild(game) || this.houses >= 4) {
            return false;
        }
        const housesBefore = this.houses;
        game.bank.buyHouses(this, 1);
        return this.houses > housesBefore;
    }

    // Replaces four houses with a hotel if the rules allow it. Returns true if a hotel was built.
    buildHotel(game: Game): boolean {
        if (!this.canBuild(game) || this.houses < 4) {
            return false;
        }
        game.bank.buyHotels(this, 1);
        return this.hotels;
    }

    // A street with buildings on it can not be mortgaged until the buildings are sold.
    mortgage(): void {
        if (this.houses > 0 || this.hotels) {
            return;
        }
        super.mortgage();
    }

    calculateRent(game: Game): number {
        if (this.hotels) {
            this.rent = this.rentTable[5] ?? this.baseRent;
        } else if (this.houses > 0) {
            this.rent = this.rentTable[this.houses] ?? this.baseRent;
        } else if (this.ownsFullGroup(game)) {
            // Rent is doubled on a street without buildings when the owner has the whole colour group.
            this.rent = this.baseRent * 2;
        } else {
            this.rent = this.baseRent;
        }
        return this.rent;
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

    // Rent is the last dice roll times multiplierSingle if the owner has one utility, and times multiplierDouble if the owner has both.
    calculateRent(game: Game): number {
        const multiplier = this.countOwnedInGroup(game) >= 2 ? this.multiplierDouble : this.multiplierSingle;
        return game.dice.getTotal() * multiplier;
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

    // Rent doubles for every station the owner has, for example 25, 50, 100 and 200.
    calculateRent(game: Game): number {
        this.stationsOwned = this.countOwnedInGroup(game);
        return this.rent * Math.pow(2, Math.max(this.stationsOwned, 1) - 1);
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

    // Sends the player straight to jail (position 10) without collecting $200 for passing "Go".
    goToJail(): void {
        this.inJail = true;
        this.position = 10;
        this.jailTurns = 0;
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
                // Moves the player forward (or backward if negative) a number of steps and collects $200 when passing "Go".
                const target = player.position + this.cardEffect;
                if (target >= boardSize) {
                    player.balance += 200;
                }
                player.position = (target + boardSize) % boardSize;
                break;
            }
            case "moveTo":
                // Moves the player to the position in cardEffect and collects $200 when passing "Go".
                if (this.cardEffect < player.position) {
                    player.balance += 200;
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

export class Board {
    private tiles: Tile[];

    constructor(tiles: Tile[]) {
        this.tiles = tiles;
    }

    // Adds a tile to the board. Useful since tiles need a Game, and the Game needs a Board.
    addTile(tile: Tile): void {
        this.tiles.push(tile);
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
        // Passing "Go" means the position wraps around the board.
        if (currentPosition + roll >= this.tiles.length) {
            player.balance += 200;
        }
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

    // Returns the funds the bank has left.
    getAvailableFunds(): number {
        return this.availableFunds;
    }

    // Returns the number of houses the bank has left.
    getAvailableHouses(): number {
        return this.availableHouses;
    }

    // Returns the number of hotels the bank has left.
    getAvailableHotels(): number {
        return this.availableHotels;
    }

    // Collects a tax amount from the given player and adds it to the bank's available funds.
    collectTax(player: Player, game: Game, amount: number): void {
        player.balance -= amount;
        this.availableFunds += amount;
    }

    // Collects a payment (for example for a property) from the given player and adds it to the bank's available funds.
    collectPayment(player: Player, amount: number): void {
        player.balance -= amount;
        this.availableFunds += amount;
    }

    // Pays an amount from the bank's available funds to the given player (for example for a mortgage).
    payPlayer(player: Player, amount: number): void {
        player.balance += amount;
        this.availableFunds -= amount;
    }

    // Lets the owner of the street buy houses from the bank, if the bank has enough houses and the owner can afford it.
    buyHouses(street: Street, numberOfHouses: number): void {
        const owner = street.owner;
        const cost = street.getHouseCost() * numberOfHouses;
        if (owner === null || this.availableHouses < numberOfHouses || !owner.canAfford(cost)) {
            return;
        }
        this.collectPayment(owner, cost);
        this.availableHouses -= numberOfHouses;
        street.addHouses(numberOfHouses);
    }

    // Lets the owner of the street buy a hotel from the bank. The houses on the street go back to the bank.
    buyHotels(street: Street, numberOfHotels: number): void {
        const owner = street.owner;
        const cost = street.getHouseCost() * numberOfHotels;
        if (owner === null || this.availableHotels < numberOfHotels || !owner.canAfford(cost)) {
            return;
        }
        this.collectPayment(owner, cost);
        this.availableHotels -= numberOfHotels;
        this.availableHouses += street.getHouses();
        street.addHotel();
    }

    sellHouses(street:Street, numberOfHouses:number): void {
        if (numberOfHouses > street.getHouses()) {
            return;
        }
        //vilket hus som ska säljas o mängden av hus som ska säljas, uppdatera bankens tillgängliga hus och spelarens balans
        this.availableHouses += numberOfHouses;
        street.removeHouses(numberOfHouses);
        // The owner gets half of the building cost back.
        if (street.owner !== null) {
            this.payPlayer(street.owner, (street.getHouseCost() / 2) * numberOfHouses);
        }
    }
    sellHotels(street:Street, numberOfHotels:number): void {
        if (!street.hasHotel()) {
            return;
        }
        //vilket hotell som ska säljas o mängden av hotell som ska säljas, uppdatera bankens tillgängliga hotell och spelarens balans
        this.availableHotels += numberOfHotels;
        street.removeHotel();

        const half = street.getHouseCost() / 2;
        let refund = half * numberOfHotels;
        // The hotel is replaced by four houses if the bank has them, otherwise the houses are paid out too.
        if (this.availableHouses >= 4) {
            this.availableHouses -= 4;
            street.addHouses(4);
        } else {
            refund += half * 4;
        }
        if (street.owner !== null) {
            this.payPlayer(street.owner, refund);
        }
    }
}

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

export class Game {
    private players: Player[];
    private currentPlayerIndex: number;
    private doublesInARow: number;
    private turnCount: number;
    // The game ends after this many turns even if no one has gone bankrupt, since the game can get stuck when nobody can trade or build.
    public maxTurns: number;

    public chanceDeck: Deck;
    public communityChestDeck: Deck;
    public board: Board;
    public bank: Bank;
    public dice: Dice;

    constructor(players: Player[], chanceDeck: Deck, communityChestDeck: Deck, board: Board, bank: Bank, dice: Dice) {
        this.players = players;
        this.currentPlayerIndex = 0;
        this.doublesInARow = 0;
        this.turnCount = 0;
        this.maxTurns = 2000;
        this.chanceDeck = chanceDeck;
        this.communityChestDeck = communityChestDeck;
        this.board = board;
        this.bank = bank;
        this.dice = dice;
    }

    // Returns all players in the game.
    getPlayers(): Player[] {
        return this.players;
    }

    // Returns the player whose turn it is, or null if there is none.
    getCurrentPlayer(): Player | null {
        return this.players[this.currentPlayerIndex] || null;
    }

    // Starts the game loop, which continues until the game is over (i.e., only one player is left).
    startGameLoop(): void {
        while (!this.isGameOver()) {
            this.gameLoop();
        }
        const winner = this.getWinner();
        if (winner) {
            console.log(`${winner.name} won the game!`);
        }
    }

    // Checks if the game is over, which happens when all players but one have gone bankrupt or the turn limit is reached.
    isGameOver(): boolean {
        const activePlayers = this.players.filter(player => !player.getIsBankrupt());
        return activePlayers.length <= 1 || this.turnCount >= this.maxTurns;
    }

    // Returns the winner: the last player who has not gone bankrupt, or the player with the highest net worth if the turn limit was reached. Returns null while the game is still going.
    getWinner(): Player | null {
        if (!this.isGameOver()) {
            return null;
        }
        const remaining = this.players.filter(player => !player.getIsBankrupt());
        return remaining.reduce<Player | null>((richest, player) => {
            return richest === null || player.getNetWorth(this.board) > richest.getNetWorth(this.board) ? player : richest;
        }, null);
    }

    // Executes a single turn for the current player, rolling the dice, moving to the new position, and handling the tile they land on. Then moves to the next player (a double gives the same player another turn).
    gameLoop(): void {
        this.turnCount++;
        const currentPlayer = this.players[this.currentPlayerIndex];
        if (!currentPlayer) return;

        if (currentPlayer.getIsBankrupt()) {
            this.nextPlayer();
            return;
        }

        const wasInJail = currentPlayer.inJail;
        const roll = this.dice.roll();

        // A player in jail only moves if they manage to get out.
        if (wasInJail && !this.tryLeaveJail(currentPlayer)) {
            this.nextPlayer();
            return;
        }

        // Three doubles in a row sends the player to jail.
        if (!wasInJail && this.dice.isDouble()) {
            this.doublesInARow++;
            if (this.doublesInARow === 3) {
                currentPlayer.goToJail();
                this.nextPlayer();
                return;
            }
        }

        currentPlayer.position = this.board.getNewPosition(currentPlayer.position, roll, currentPlayer);
        const tile = this.board.getTile(currentPlayer.position);
        if (tile) {
            this.handleTileLanding(currentPlayer, tile);
        }

        if (currentPlayer.balance < 0) {
            this.resolveDebt(currentPlayer);
        }
        if (!currentPlayer.getIsBankrupt()) {
            this.buildOnStreets(currentPlayer);
        }

        // A double gives the player another turn, unless they got out of jail with it, went to jail or went bankrupt.
        if (!wasInJail && this.dice.isDouble() && !currentPlayer.inJail && !currentPlayer.getIsBankrupt()) {
            return;
        }
        this.nextPlayer();
    }

    // Moves on to the next player and resets the doubles counter.
    nextPlayer(): void {
        this.doublesInARow = 0;
        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    }

    // Tries to get a player out of jail by using a card, rolling a double or paying $50 after three turns. Returns true if the player is free to move.
    tryLeaveJail(player: Player): boolean {
        if (player.hasJailCard()) {
            const card = player.useJailCard();
            if (card && card.origin) {
                card.origin.returnToBottomCard(card);
            }
            player.leaveJail();
            return true;
        }
        if (this.dice.isDouble()) {
            player.leaveJail();
            return true;
        }
        if (player.addJailTurn() >= 3) {
            this.bank.collectPayment(player, 50);
            player.leaveJail();
            return true;
        }
        return false;
    }

    // Lets the player build houses and hotels on their streets as long as they keep a reserve of $500.
    buildOnStreets(player: Player): void {
        for (const property of player.getProperties(this.board)) {
            if (property instanceof Street && player.balance > 500) {
                if (!property.buildHouse(this)) {
                    property.buildHotel(this);
                }
            }
        }
    }

    // Tries to raise money for a player in debt by selling buildings and mortgaging properties. The player goes bankrupt if that is not enough.
    resolveDebt(player: Player): void {
        const properties = player.getProperties(this.board);

        for (const property of properties) {
            if (player.balance >= 0) return;
            if (property instanceof Street) {
                if (property.hasHotel()) {
                    this.bank.sellHotels(property, 1);
                }
                if (property.getHouses() > 0) {
                    this.bank.sellHouses(property, property.getHouses());
                }
            }
        }

        for (const property of properties) {
            if (player.balance >= 0) return;
            property.mortgage();
        }

        if (player.balance < 0) {
            player.declareBankrupt(this.board);
        }
    }

    // Draws a card from the given deck, applies it to the player and puts it at the bottom of the deck again (unless the player keeps it).
    drawCard(player: Player, deck: Deck): void {
        const card = deck.drawCard();
        if (!card) return;

        console.log(`${player.name} drew: ${card.getDescription()}`);
        const oldPosition = player.position;
        card.applyEffect(player, this);
        if (!card.isKept()) {
            deck.returnToBottomCard(card);
        }

        // If the card moved the player, they land on the new tile.
        if (player.position !== oldPosition && !player.inJail) {
            const tile = this.board.getTile(player.position);
            if (tile) {
                this.handleTileLanding(player, tile);
            }
        }
    }

    // Handles the effect of a player landing on a tile.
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
}