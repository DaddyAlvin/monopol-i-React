// Represents a tile on the Monopoly board such as goToJail etc.
export enum TileType {
    Property = "property",
    Chance = "chance",
    CommunityChest = "community_chest",
    Tax = "tax",
    GoToJail = "go_to_jail",
    Corner = "corner"
}

export enum ColorGroup { Brown, LightBlue, Pink, Orange, Red, Yellow, Green, DarkBlue }

export enum TurnPhase {
    WaitingForRoll = "waiting_for_roll",   // Spelaren ska slå tärning (eller betala/använda kort i fängelse)
    ActionPhase = "action_phase",          // Spelaren har flyttat och kan köpa fastighet, bygga hus, inteckna eller avsluta tur
    ResolveDebt = "resolve_debt",          // Spelaren har minus på kontot och måste sälja/inteckna eller gå i konkurs
    GameOver = "game_over"
}