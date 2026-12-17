import type { Player } from "./player.js";
import type { Tile } from "./property.js";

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

    // Calculates the new position of a player after rolling the dice, taking into account passing "Go" and collecting 2 000 kr.
    getNewPosition(currentPosition: number, roll: number, player: Player): number {
        const newPosition = (currentPosition + roll) % this.tiles.length;
        // Passing "Go" means the position wraps around the board.
        if (currentPosition + roll >= this.tiles.length) {
            player.balance += 2000;
        }
        return newPosition;
    }

    // Returns the type of tile at the given position on the board, or null if no tile exists at that position.
    getTileType(position: number): string | null {
        const tile = this.tiles.find(tile => tile.position === position);
        return tile ? tile.type : null;
    }
}