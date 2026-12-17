import { useEffect, useRef, useState } from 'react'
import type { BoardTile, PlayerInfo } from './types'
import {
  CORNER_SIZE,
  PLAYER_COLORS,
  SHOW_DEBUG_GRID,
  SIDES,
  TILES_PER_SIDE,
  TOTAL_TILES,
  getSideIndex,
  getTileRect,
  type SideConfig,
} from './boardConfig'

function colorFor(players: PlayerInfo[], name: string | null): string {
  const index = players.findIndex((p) => p.name === name)
  return PLAYER_COLORS[index % PLAYER_COLORS.length] ?? '#444444'
}

type DrawInput = {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  sideIndex: number
  players: PlayerInfo[]
  tiles: BoardTile[]
  currentName: string | null
  showGrid: boolean
  drawBackground: boolean
}

// Suddar bort allt som ritades förra gången och ritar om ägare, hus och spelbrickor.
function drawOverlay({ ctx, width, height, sideIndex, players, tiles, currentName, showGrid, drawBackground }: DrawInput) {
  ctx.clearRect(0, 0, width, height)

  // Om bilden saknas ritas en enkel bakgrund så att man ändå kan spela
  if (drawBackground) {
    ctx.fillStyle = '#d9e8d2'
    ctx.fillRect(0, 0, width, height)
  }

  // Rutans rektangel i bildens pixlar
  const tilePx = (position: number) => {
    const r = getTileRect(sideIndex, position)
    return { x: r.x * width, y: r.y * height, w: r.w * width, h: r.h * height }
  }

  for (let position = 0; position < TOTAL_TILES; position++) {
    const rect = tilePx(position)
    const tile = tiles.find((t) => t.position === position)

    if (showGrid) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)'
      ctx.lineWidth = 1
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h)
      ctx.fillStyle = '#1c1c28'
      ctx.font = `${Math.max(8, Math.round(Math.min(rect.w, rect.h) * 0.2))}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(position), rect.x + rect.w / 2, rect.y + rect.h * 0.2, rect.w * 0.9)
      if (tile) {
        ctx.fillText(tile.name, rect.x + rect.w / 2, rect.y + rect.h * 0.8, rect.w * 0.95)
      }
    }

    // Ägare: en färgad ram runt rutan (grå om fastigheten är intecknad)
    if (tile?.ownerName) {
      ctx.strokeStyle = tile.isMortgaged ? '#888888' : colorFor(players, tile.ownerName)
      ctx.lineWidth = Math.max(2, Math.min(rect.w, rect.h) * 0.08)
      ctx.strokeRect(rect.x + ctx.lineWidth / 2, rect.y + ctx.lineWidth / 2, rect.w - ctx.lineWidth, rect.h - ctx.lineWidth)
    }

    // Hus (gröna rutor) och hotell (röd ruta) i rutans övre vänstra hörn
    if (tile && (tile.houses > 0 || tile.hasHotel)) {
      const size = Math.max(3, Math.min(rect.w, rect.h) * 0.14)
      const count = tile.hasHotel ? 1 : tile.houses
      ctx.fillStyle = tile.hasHotel ? '#c0392b' : '#27ae60'
      for (let h = 0; h < count; h++) {
        ctx.fillRect(rect.x + size * 0.6 + h * size * 1.3, rect.y + size * 0.6, size, size)
      }
    }
  }

  // Markera rutan där den som har turen står
  const currentPlayer = players.find((p) => p.name === currentName && !p.isBankrupt)
  if (currentPlayer) {
    const rect = tilePx(currentPlayer.position)
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 3
    ctx.strokeRect(rect.x + 1.5, rect.y + 1.5, rect.w - 3, rect.h - 3)
  }

  // Spelbrickor, flera på samma ruta läggs i ett litet rutnät
  const edgeTile = Math.min(width, height) * ((1 - 2 * CORNER_SIZE) / 9)
  const byPosition = new Map<number, PlayerInfo[]>()
  players
    .filter((p) => !p.isBankrupt)
    .forEach((p) => {
      const group = byPosition.get(p.position) ?? []
      group.push(p)
      byPosition.set(p.position, group)
    })

  byPosition.forEach((group, position) => {
    const rect = tilePx(position)
    const centerX = rect.x + rect.w / 2
    const centerY = rect.y + rect.h / 2
    const radius = edgeTile * (group.length === 1 ? 0.3 : group.length <= 4 ? 0.22 : 0.17)
    const columns = group.length > 1 ? 2 : 1
    const rows = Math.ceil(group.length / columns)

    group.forEach((p, k) => {
      const column = k % columns
      const row = Math.floor(k / columns)
      const cx = centerX + (column - (columns - 1) / 2) * radius * 2.3
      const cy = centerY + (row - (rows - 1) / 2) * radius * 2.3

      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fillStyle = colorFor(players, p.name)
      ctx.fill()
      ctx.lineWidth = radius * 0.2
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()

      ctx.fillStyle = '#ffffff'
      ctx.font = `bold ${Math.max(7, Math.round(radius * 1.1))}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(p.name.charAt(0).toUpperCase(), cx, cy)
    })
  })
}

type BoardProps = {
  players: PlayerInfo[]
  tiles: BoardTile[]
  // Positionen som avgör vilken av de fyra bilderna som visas (den som har turen)
  focusPosition: number
  currentName: string | null
}

function Board({ players, tiles, focusPosition, currentName }: BoardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [imageSize, setImageSize] = useState({ width: 1000, height: 1000 })
  const [failedSides, setFailedSides] = useState<number[]>([])

  const sideIndex = getSideIndex(focusPosition)
  const side = (SIDES[sideIndex] ?? SIDES[0]) as SideConfig
  const firstPosition = sideIndex * TILES_PER_SIDE
  const imageFailed = failedSides.includes(sideIndex)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    drawOverlay({
      ctx,
      width: canvas.width,
      height: canvas.height,
      sideIndex,
      players,
      tiles,
      currentName,
      showGrid: SHOW_DEBUG_GRID || imageFailed,
      drawBackground: imageFailed,
    })
  }, [players, tiles, sideIndex, currentName, imageSize, imageFailed])

  return (
    <section className="mp-board">
      <div className="mp-board-frame">
        {!imageFailed && (
          <img
            key={sideIndex}
            className="mp-board-image"
            src={side.image}
            alt={`Brädet sett från sidan med ruta ${firstPosition} till ${firstPosition + TILES_PER_SIDE - 1}`}
            onLoad={(e) =>
              setImageSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })
            }
            onError={() => setFailedSides((prev) => (prev.includes(sideIndex) ? prev : [...prev, sideIndex]))}
          />
        )}
        <canvas
          ref={canvasRef}
          className={imageFailed ? 'mp-board-canvas mp-board-canvas-flow' : 'mp-board-canvas'}
          width={imageSize.width}
          height={imageSize.height}
        />
      </div>
      <p className="mp-board-caption">
        Brädet visas med ruta {firstPosition} till {firstPosition + TILES_PER_SIDE - 1} nederst
        {imageFailed ? ` (bilden ${side.image} hittades inte)` : ''}
      </p>
    </section>
  )
}

export default Board
