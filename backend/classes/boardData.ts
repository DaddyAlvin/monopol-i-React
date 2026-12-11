import { ColorGroup, TileType } from "./enum.js";
import { Board } from "./board.js";
import { Card } from "./card.js";
import { Deck } from "./deck.js";
import type { Game } from "./game.js";
import { Station, Street, Tile, Utility } from "./property.js";

export function populateStandardBoard(board: Board, game: Game): void {
    // Sida 1: Gå -> Fängelse (0-10)
    board.addTile(new Tile(0, "Gå (Start)", 0, TileType.Corner, game));
    board.addTile(new Street(1, "Västerlånggatan", 1, 60, 30, 1, 2, 2, 0, false, ColorGroup.Brown, game, [2, 10, 30, 90, 160, 250]));
    board.addTile(new Tile(2, "Allmänning", 2, TileType.CommunityChest, game));
    board.addTile(new Street(3, "Hornsgatan", 3, 60, 30, 1, 4, 4, 0, false, ColorGroup.Brown, game, [4, 20, 60, 180, 320, 450]));
    board.addTile(new Tile(4, "Inkomstskatt", 4, TileType.Tax, game, 200));
    board.addTile(new Station(5, "Södra Station", 5, 200, 100, 9, 25, 0, game));
    board.addTile(new Street(6, "Folkungagatan", 6, 100, 50, 2, 6, 6, 0, false, ColorGroup.LightBlue, game, [6, 30, 90, 270, 400, 550]));
    board.addTile(new Tile(7, "Chans", 7, TileType.Chance, game));
    board.addTile(new Street(8, "Götgatan", 8, 100, 50, 2, 6, 6, 0, false, ColorGroup.LightBlue, game, [6, 30, 90, 270, 400, 550]));
    board.addTile(new Street(9, "Ringvägen", 9, 120, 60, 2, 8, 8, 0, false, ColorGroup.LightBlue, game, [8, 40, 100, 300, 450, 600]));
    board.addTile(new Tile(10, "Fängelse / På besök", 10, TileType.Corner, game));

    // Sida 2: Fängelse -> Fri Parkering (11-20)
    board.addTile(new Street(11, "S:t Eriksgatan", 11, 140, 70, 3, 10, 10, 0, false, ColorGroup.Pink, game, [10, 50, 150, 450, 625, 750]));
    board.addTile(new Utility(12, "Elverket", 12, 150, 75, 10, 4, 10, game, 0));
    board.addTile(new Street(13, "Odengatan", 13, 140, 70, 3, 10, 10, 0, false, ColorGroup.Pink, game, [10, 50, 150, 450, 625, 750]));
    board.addTile(new Street(14, "Valhallavägen", 14, 160, 80, 3, 12, 12, 0, false, ColorGroup.Pink, game, [12, 60, 180, 500, 700, 900]));
    board.addTile(new Station(15, "Östra Station", 15, 200, 100, 9, 25, 0, game));
    board.addTile(new Street(16, "Sturegatan", 16, 180, 90, 4, 14, 14, 0, false, ColorGroup.Orange, game, [14, 70, 200, 550, 750, 950]));
    board.addTile(new Tile(17, "Allmänning", 17, TileType.CommunityChest, game));
    board.addTile(new Street(18, "Karlavägen", 18, 180, 90, 4, 14, 14, 0, false, ColorGroup.Orange, game, [14, 70, 200, 550, 750, 950]));
    board.addTile(new Street(19, "Narvavägen", 19, 200, 100, 4, 16, 16, 0, false, ColorGroup.Orange, game, [16, 80, 220, 600, 800, 1000]));
    board.addTile(new Tile(20, "Fri Parkering", 20, TileType.Corner, game));

    // Sida 3: Fri Parkering -> Gå i fängelse (21-30)
    board.addTile(new Street(21, "Strandvägen", 21, 220, 110, 5, 18, 18, 0, false, ColorGroup.Red, game, [18, 90, 250, 700, 875, 1050]));
    board.addTile(new Tile(22, "Chans", 22, TileType.Chance, game));
    board.addTile(new Street(23, "Kungsträdgårdsgatan", 23, 220, 110, 5, 18, 18, 0, false, ColorGroup.Red, game, [18, 90, 250, 700, 875, 1050]));
    board.addTile(new Street(24, "Hamngatan", 24, 240, 120, 5, 20, 20, 0, false, ColorGroup.Red, game, [20, 100, 300, 750, 925, 1100]));
    board.addTile(new Station(25, "Centralstationen", 25, 200, 100, 9, 25, 0, game));
    board.addTile(new Street(26, "Vasagatan", 26, 260, 130, 6, 22, 22, 0, false, ColorGroup.Yellow, game, [22, 110, 330, 800, 975, 1150]));
    board.addTile(new Street(27, "Kungsgatan", 27, 260, 130, 6, 22, 22, 0, false, ColorGroup.Yellow, game, [22, 110, 330, 800, 975, 1150]));
    board.addTile(new Utility(28, "Vattenverket", 28, 150, 75, 10, 4, 10, game, 0));
    board.addTile(new Street(29, "Stureplan", 29, 280, 140, 6, 24, 24, 0, false, ColorGroup.Yellow, game, [24, 120, 360, 850, 1025, 1200]));
    board.addTile(new Tile(30, "Gå i fängelse", 30, TileType.GoToJail, game));

    // Sida 4: Gå i fängelse -> Gå (31-39)
    board.addTile(new Street(31, "Gustav Adolfs Torg", 31, 300, 150, 7, 26, 26, 0, false, ColorGroup.Green, game, [26, 130, 390, 900, 1100, 1275]));
    board.addTile(new Street(32, "Drottninggatan", 32, 300, 150, 7, 26, 26, 0, false, ColorGroup.Green, game, [26, 130, 390, 900, 1100, 1275]));
    board.addTile(new Tile(33, "Allmänning", 33, TileType.CommunityChest, game));
    board.addTile(new Street(34, "Diplomatstaden", 34, 320, 160, 7, 28, 28, 0, false, ColorGroup.Green, game, [28, 150, 450, 1000, 1200, 1400]));
    board.addTile(new Station(35, "Norra Station", 35, 200, 100, 9, 25, 0, game));
    board.addTile(new Tile(36, "Chans", 36, TileType.Chance, game));
    board.addTile(new Street(37, "Centrum", 37, 350, 175, 8, 35, 35, 0, false, ColorGroup.DarkBlue, game, [35, 175, 500, 1100, 1300, 1500]));
    board.addTile(new Tile(38, "Lyxskatt", 38, TileType.Tax, game, 100));
    board.addTile(new Street(39, "Norrmalmstorg", 39, 400, 200, 8, 50, 50, 0, false, ColorGroup.DarkBlue, game, [50, 200, 600, 1400, 1700, 2000]));
}

export function createDecks(): { chanceDeck: Deck; communityDeck: Deck } {
    const chanceDeck = new Deck([
        new Card("Gå fram till Gå (inkassera $200)", "moveTo", 0),
        new Card("Gå fram till Norrmalmstorg", "moveTo", 39),
        new Card("Gå fram till Hamngatan", "moveTo", 24),
        new Card("Backa 3 steg", "move", -3),
        new Card("Banken betalar utdelning: +$50", "money", 50),
        new Card("Fortkörningsböter: Betala $15", "money", -15),
        new Card("Gå direkt i fängelse (passera ej Gå)", "jail", 0),
        new Card("Slipp ut ur fängelse gratis", "jailFree", 0)
    ]);

    const communityDeck = new Deck([
        new Card("Gå fram till Gå (inkassera $200)", "moveTo", 0),
        new Card("Bankfel till din fördel: +$200", "money", 200),
        new Card("Läkararvode: Betala $50", "money", -50),
        new Card("Skatteåterbäring: +$20", "money", 20),
        new Card("Du ärver $100", "money", 100),
        new Card("Sjukhusräkning: Betala $100", "money", -100),
        new Card("Gå direkt i fängelse (passera ej Gå)", "jail", 0),
        new Card("Slipp ut ur fängelse gratis", "jailFree", 0)
    ]);

    chanceDeck.shuffle();
    communityDeck.shuffle();
    return { chanceDeck, communityDeck };
}