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