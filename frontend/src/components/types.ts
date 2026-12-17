export type LogEntry = {
  message: string
  level?: string
}

export type OwnedProperty = {
  id: number
  name: string
  isMortgaged: boolean
  houses: number
  hasHotel: boolean
  canBuild: boolean
}

// En ruta på brädet, används för att rita ägare och hus ovanpå bilden.
export type BoardTile = {
  position: number
  name: string
  type: string
  ownerName: string | null
  houses: number
  hasHotel: boolean
  isMortgaged: boolean
}

export type PlayerInfo = {
  name: string
  balance: number
  position: number
  inJail: boolean
  isBankrupt: boolean
  cards: string[]
  propertyNames: string[]
}

export type CurrentPlayer = {
  name: string
  balance: number
  position: number
  tileName: string
  tilePrice: number | null
  tileOwner: string | null
  inJail: boolean
  hasJailCard: boolean
  cards: string[]
  properties: OwnedProperty[]
}

export type GameState = {
  started: boolean
  phase: string | null
  isGameOver: boolean
  winner: string | null
  lastRoll: number | null
  currentPlayer: CurrentPlayer | null
  players: PlayerInfo[]
  tiles: BoardTile[]
  availableActions: string[]
  logs: LogEntry[]
}
