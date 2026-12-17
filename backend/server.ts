import express, { type Request, type Response } from "express";
import cors from "cors";
import {
    Bank,
    Board,
    Dice,
    Game,
    Player,
    Property,
    Street,
    TurnPhase
} from "./index.js";
import { createDecks, populateStandardBoard } from "./classes/boardData.js";

const app = express();
app.use(cors());
app.use(express.json());

// Spelet börjar som null tills spelarna startar en omgång via /api/game/start
let game: Game | null = null;

// Loggarna skickas utan tidsstämpel, eftersom en tidsstämpel som sätts här skulle bli tiden för hämtningen och inte tiden då händelsen hände.
function formatLogs(rawLogs: string[]) {
    return rawLogs.map((msg) => ({
        message: msg,
        level: "GAME"
    }));
}

// Beskrivningar av de kort en spelare håller i handen (t.ex. frikort från fängelset).
function getCardDescriptions(player: Player): string[] {
    return player.getCards().map((card) => card.getDescription());
}

// Det en spelare ger eller får i ett byte, så som det skickas från frontend.
type TradeSideBody = { propertyIds: number[]; money: number; jailCards: number };

// De enda åtgärder som är tillåtna medan ett bytesförslag väntar på svar.
const TRADE_RESPONSE_ACTIONS = ["ACCEPT_TRADE", "DECLINE_TRADE", "CANCEL_TRADE"];

function parseTradeSide(value: unknown): TradeSideBody | null {
    if (typeof value !== "object" || value === null) return null;
    const side = value as Partial<TradeSideBody>;
    if (!Array.isArray(side.propertyIds) || !side.propertyIds.every((id) => typeof id === "number")) return null;
    if (typeof side.money !== "number" || typeof side.jailCards !== "number") return null;
    return { propertyIds: side.propertyIds, money: side.money, jailCards: side.jailCards };
}

function serializeTradeSide(g: Game, side: TradeSideBody) {
    return {
        properties: side.propertyIds.map((id) => ({ id, name: g.board.getTile(id)?.getName() ?? `Ruta ${id}` })),
        money: side.money,
        jailCards: side.jailCards
    };
}

// Åtgärderna spelaren kan välja just nu. Medan ett bytesförslag väntar får bara svar på förslaget göras.
function getActions(g: Game): string[] {
    if (g.getPendingTrade()) {
        return TRADE_RESPONSE_ACTIONS;
    }
    const actions = g.getAvailableActions();
    const activePlayers = g.getPlayers().filter((p) => !p.getIsBankrupt()).length;
    if (!g.isGameOver() && activePlayers >= 2) {
        return [...actions, "PROPOSE_TRADE"];
    }
    return actions;
}

function createNewGame(playerNames: string[], startingBalance = 30000): Game {
    const players = playerNames.map((name, index) => {
        const player = new Player(index + 1, name);
        player.balance = startingBalance;
        return player;
    });

    const dice = new Dice();
    const { chanceDeck, communityDeck } = createDecks();
    const board = new Board([]);
    const bank = new Bank(20580, 32, 12, []);
    const newGame = new Game(players, chanceDeck, communityDeck, board, bank, dice);

    populateStandardBoard(board, newGame);
    newGame.log(`Spelet har startat med ${playerNames.join(", ")}! ${players[0]?.name} börjar.`);
    return newGame;
}

function getGameState() {
    if (!game) {
        return {
            started: false,
            phase: null,
            isGameOver: false,
            winner: null,
            lastRoll: null,
            currentPlayer: null,
            players: [],
            tiles: [],
            pendingTrade: null,
            availableActions: [],
            logs: []
        };
    }

    const pendingTrade = game.getPendingTrade();
    const currentPlayer = game.getCurrentPlayer();
    const currentTile = currentPlayer ? game.board.getTile(currentPlayer.position) : null;

    return {
        started: true,
        phase: game.getPhase(),
        isGameOver: game.isGameOver(),
        winner: game.getWinner()?.name ?? null,
        lastRoll: game.dice.getTotal(),
        currentPlayer: currentPlayer
            ? {
                  name: currentPlayer.name,
                  balance: currentPlayer.balance,
                  position: currentPlayer.position,
                  tileName: currentTile?.getName() ?? "Okänd ruta",
                  tilePrice: currentTile instanceof Property ? currentTile.getPrice() : null,
                  // Vem som äger rutan spelaren står på (null om ingen äger den eller om rutan inte är en fastighet)
                  tileOwner: currentTile instanceof Property ? currentTile.owner?.name ?? null : null,
                  inJail: currentPlayer.inJail,
                  hasJailCard: currentPlayer.hasJailCard(),
                  cards: getCardDescriptions(currentPlayer),
                  properties: currentPlayer.getProperties(game.board).map((p) => ({
                      id: p.getTileId(),
                      name: p.getName(),
                      isMortgaged: p.getIsMortgaged(),
                      houses: p instanceof Street ? p.getHouses() : 0,
                      hasHotel: p instanceof Street ? p.hasHotel() : false,
                      canBuild: p instanceof Street ? p.canBuild(game!) : false
                  }))
              }
            : null,
        tiles: game.board.getTiles().map((tile) => ({
            position: tile.position,
            name: tile.getName(),
            type: tile.type,
            ownerName: tile instanceof Property ? tile.owner?.name ?? null : null,
            houses: tile instanceof Street ? tile.getHouses() : 0,
            hasHotel: tile instanceof Street ? tile.hasHotel() : false,
            isMortgaged: tile instanceof Property ? tile.getIsMortgaged() : false
        })),
        pendingTrade: pendingTrade
            ? {
                  from: pendingTrade.from.name,
                  to: pendingTrade.to.name,
                  give: serializeTradeSide(game, pendingTrade.give),
                  get: serializeTradeSide(game, pendingTrade.get)
              }
            : null,
        players: game.getPlayers().map((p) => ({
            name: p.name,
            balance: p.balance,
            position: p.position,
            inJail: p.inJail,
            isBankrupt: p.getIsBankrupt(),
            cards: getCardDescriptions(p),
            jailCards: p.getCards().length,
            propertyNames: p.getProperties(game!.board).map((property) => property.getName()),
            properties: p.getProperties(game!.board).map((property) => ({
                id: property.getTileId(),
                name: property.getName(),
                isMortgaged: property.getIsMortgaged(),
                tradeable: game!.isTradeable(property)
            }))
        })),
        availableActions: getActions(game),
        logs: formatLogs(game.logs)
    };
}

// --- ENDPOINTS ---

app.get("/api/status", (req: Request, res: Response) => {
    res.json({
        meddelande: "Monopol-servern är igång!",
        gameStarted: game !== null
    });
});

app.get(["/logs", "/api/logs"], (req: Request, res: Response) => {
    res.json({ logs: game ? formatLogs(game.logs) : [] });
});

app.get("/api/game", (req: Request, res: Response) => {
    res.json(getGameState());
});

// Starta ett nytt spel med valfria spelare från frontend
app.post("/api/game/start", (req: Request, res: Response) => {
    const { players, startingBalance } = req.body as {
        players?: string[];
        startingBalance?: number;
    };

    const validPlayers = (players ?? []).map((p) => p.trim()).filter(Boolean);
    if (validPlayers.length < 2) {
        res.status(400).json({ error: "Minst 2 spelare krävs för att starta." });
        return;
    }

    const balance = typeof startingBalance === "number" && startingBalance > 0 ? startingBalance : 30000;
    game = createNewGame(validPlayers, balance);
    res.json(getGameState());
});

// Avsluta / nollställ nuvarande omgång och gå tillbaka till lobbyn
app.post("/api/game/reset", (req: Request, res: Response) => {
    game = null;
    res.json(getGameState());
});

// Föreslå ett byte från den som har turen till en annan spelare
app.post("/api/game/trade/propose", (req: Request, res: Response) => {
    if (!game) {
        res.status(400).json({ error: "Inget spel har startats ännu." });
        return;
    }
    if (game.getPhase() === TurnPhase.GameOver) {
        res.status(400).json({ error: "Spelet är redan slut." });
        return;
    }

    const { to, give, get } = req.body as { to?: string; give?: unknown; get?: unknown };
    const target = game.getPlayers().find((p) => p.name === to);
    const giveSide = parseTradeSide(give);
    const getSide = parseTradeSide(get);
    if (!target || !giveSide || !getSide) {
        res.status(400).json({ error: "Ogiltigt bytesförslag." });
        return;
    }

    const error = game.proposeTrade(target, giveSide, getSide);
    if (error) {
        res.status(400).json({ error });
        return;
    }
    res.json(getGameState());
});

// Utför ett spelarval
app.post("/api/game/action", (req: Request, res: Response) => {
    if (!game) {
        res.status(400).json({ error: "Inget spel har startats ännu. Anropa /api/game/start först." });
        return;
    }

    if (game.getPhase() === TurnPhase.GameOver) {
        res.status(400).json({ error: "Spelet är redan slut." });
        return;
    }

    const { action, propertyId } = req.body as { action: string; propertyId?: number };
    const player = game.getCurrentPlayer();

    if (!player) {
        res.status(400).json({ error: "Ingen aktiv spelare." });
        return;
    }

    // Medan ett bytesförslag väntar får inget annat göras
    if (game.getPendingTrade() && !TRADE_RESPONSE_ACTIONS.includes(action)) {
        res.status(400).json({ error: "Svara på bytesförslaget först (acceptera, avvisa eller dra tillbaka)." });
        return;
    }

    switch (action) {
        case "PROPOSE_TRADE":
            res.status(400).json({ error: "Föreslå byten via /api/game/trade/propose." });
            return;

        case "ACCEPT_TRADE": {
            const error = game.acceptTrade();
            if (error) {
                res.status(400).json({ error });
                return;
            }
            break;
        }

        case "DECLINE_TRADE":
            game.declineTrade();
            break;

        case "CANCEL_TRADE":
            game.cancelTrade();
            break;

        case "ROLL_DICE":
          game.rollDice();
          game.log(
              `${player.name} slog ${game.dice.getTotal()}${game.dice.isDouble() ? " (dubbel!)" : ""} och hamnade på ${game.board.getTile(player.position)?.getName() ?? player.position}.`
          );
          break;
        case "ROLL_AGAIN":
        // Gå ur ActionPhase tillbaka till WaitingForRoll (samma spelare) och slå på nytt
        if (game.endTurn()) {
            game.rollDice();
            game.log(
                `${player.name} slog om (dubbel!) och fick ${game.dice.getTotal()}${game.dice.isDouble() ? " (dubbel igen!)" : ""} -> ${game.board.getTile(player.position)?.getName() ?? player.position}.`
            );
        }
        break;

        case "PAY_JAIL_FINE":
            if (game.payToLeaveJail()) {
                game.log(`${player.name} betalade 1 000 kr och lämnade fängelset.`);
            }
            break;

        case "USE_JAIL_CARD":
            if (game.useJailCard()) {
                game.log(`${player.name} använde ett frikort och lämnade fängelset.`);
            }
            break;

        case "BUY_PROPERTY":
            if (game.buyCurrentProperty()) {
                const tile = game.board.getTile(player.position);
                game.log(`${player.name} köpte ${tile?.getName()}.`);
            }
            break;

        case "BUILD_HOUSE": {
            const tile = propertyId !== undefined ? game.board.getTile(propertyId) : null;
            if (tile instanceof Street && game.buildHouse(tile)) {
                game.log(`${player.name} byggde ett hus på ${tile.getName()}.`);
            }
            break;
        }

        case "BUILD_HOTEL": {
            const tile = propertyId !== undefined ? game.board.getTile(propertyId) : null;
            if (tile instanceof Street && game.buildHotel(tile)) {
                game.log(`${player.name} byggde ett hotell på ${tile.getName()}.`);
            }
            break;
        }

        case "SELL_HOUSE": {
            const tile = propertyId !== undefined ? game.board.getTile(propertyId) : null;
            if (tile instanceof Street) {
                game.sellHouse(tile, 1);
                game.log(`${player.name} sålde ett hus på ${tile.getName()}.`);
            }
            break;
        }

        case "MORTGAGE": {
            const tile = propertyId !== undefined ? game.board.getTile(propertyId) : null;
            if (tile instanceof Property) {
                game.mortgageProperty(tile);
                game.log(`${player.name} intecknade ${tile.getName()}.`);
            }
            break;
        }

        case "UNMORTGAGE": {
            const tile = propertyId !== undefined ? game.board.getTile(propertyId) : null;
            if (tile instanceof Property) {
                game.unmortgageProperty(tile);
                game.log(`${player.name} löste in ${tile.getName()}.`);
            }
            break;
        }

        case "DECLARE_BANKRUPTCY":
            game.log(`${player.name} förklarade sig bankrutt!`);
            game.declareBankruptcy();
            break;

        case "END_TURN":
            game.log(`${player.name} avslutade sin tur.`);
            game.endTurn();
            break;

        default:
            res.status(400).json({ error: `Okänd action: ${action}` });
            return;
    }

    res.json(getGameState());
});

app.listen(3001, () => {
    console.log("Server körs på http://localhost:3001");
});