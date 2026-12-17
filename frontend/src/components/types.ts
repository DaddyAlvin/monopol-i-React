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

export type TradeSide = {
  propertyIds: number[]
  money: number
  jailCards: number
}

export type TradeProperty = {
  id: number
  name: string
  isMortgaged: boolean
  // false om det finns byggnader i fastighetens färggrupp
  tradeable: boolean
}

// Ett bytesförslag som väntar på svar. give är vad den som föreslår ger, get är vad den får.
export type PendingTrade = {
  from: string
  to: string
  give: { properties: { id: number; name: string }[]; money: number; jailCards: number }
  get: { properties: { id: number; name: string }[]; money: number; jailCards: number }
}

export type PlayerInfo = {
  name: string
  balance: number
  position: number
  inJail: boolean
  isBankrupt: boolean
  cards: string[]
  jailCards: number
  propertyNames: string[]
  properties: TradeProperty[]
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
  pendingTrade: PendingTrade | null
  availableActions: string[]
  logs: LogEntry[]
}