import { ColorGroup, TileType } from "./enum.js";
import type { Game } from "./game.js";
import type { Player } from "./player.js";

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
        if (owner === null || owner === player || this.isMortgaged) {
            return; // Gör inget automatiskt om den är ledig – spelaren väljer själv att anropa buy()
        }

        const rent = this.calculateRent(game);
        player.balance -= rent;
        owner.balance += rent;
        console.log(`${player.name} paid ${rent} in rent to ${owner.name}`);
    }

    //polmorphic method for street station and utility to calculate rent based on the type of property and the game state.
    abstract calculateRent(game: Game): number;
}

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
                return 1000;
            case ColorGroup.Pink:
            case ColorGroup.Orange:
                return 2000;
            case ColorGroup.Red:
            case ColorGroup.Yellow:
                return 3000;
            case ColorGroup.Green:
            case ColorGroup.DarkBlue:
                return 4000;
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