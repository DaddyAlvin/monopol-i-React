import type { Game } from "./game.js";
import type { Player } from "./player.js";
import type { Street, Tile } from "./property.js";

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