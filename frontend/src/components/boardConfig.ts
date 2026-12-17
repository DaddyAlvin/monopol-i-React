// Inställningar för hur brädet ritas. Ändra här om bilderna har andra namn, är roterade på ett annat sätt eller om brickorna inte hamnar mitt i rätt ruta.

export type SideConfig = {
  // Sökväg till bilden. Filer i frontend/public/board/ nås som /board/filnamn
  image: string
  // Hur många grader bilden är roterad moturs jämfört med standardläget där Start ligger nere till höger
  // och rutorna går åt vänster längs nederkanten (ruta 0 till 10), uppför vänster sida och så vidare.
  rotation: 0 | 90 | 180 | 270
}

export const TILES_PER_SIDE = 10
export const TOTAL_TILES = 40

// Fyra bilder av hela brädet, en per sida. Bild k är roterad så att sidan med ruta k*10 till k*10+9 ligger längst ner.
export const SIDES: SideConfig[] = [
  { image: '/board/side-0.png', rotation: 0 },
  { image: '/board/side-1.png', rotation: 90 },
  { image: '/board/side-2.png', rotation: 180 },
  { image: '/board/side-3.png', rotation: 270 },
]

// Hörnrutans bredd som del av hela brädets bredd. Ändra om brickorna hamnar förskjutna.
export const CORNER_SIZE = 0.145

// Tom marginal runt brädet i bilden, som del av bildens bredd. 0 om brädet fyller hela bilden.
export const BOARD_MARGIN = 0

// Brädets höjd delat med bredden. 1 är kvadratiskt. Ett lägre värde, till exempel 0.9, gör brädet lägre men lika brett.
// Bilden sträcks då något och brickorna räknas om så att de förblir runda.
export const BOARD_ASPECT = 1 

// Sätt till true för att rita rutnät och rutnamn ovanpå bilden. Bra när du ska pricka in positionerna.
export const SHOW_DEBUG_GRID = false

export const PLAYER_COLORS = ['#d62828', '#1d4ed8', '#15803d', '#b45309', '#7e22ce', '#0f766e']

export type Rect = { x: number; y: number; w: number; h: number }

// Vilken av de fyra bilderna som hör till en position
export function getSideIndex(position: number): number {
  return Math.floor(position / TILES_PER_SIDE) % SIDES.length
}

// Rutans plats i standardläget (Start nere till höger), som bråkdelar 0 till 1 av brädet.
function getBaseRect(position: number): { x0: number; y0: number; x1: number; y1: number } {
  const c = CORNER_SIZE
  const e = (1 - 2 * c) / 9
  const p = ((position % TOTAL_TILES) + TOTAL_TILES) % TOTAL_TILES

  if (p === 0) return { x0: 1 - c, y0: 1 - c, x1: 1, y1: 1 }
  if (p < 10) {
    const x1 = 1 - c - (p - 1) * e
    return { x0: x1 - e, y0: 1 - c, x1, y1: 1 }
  }
  if (p === 10) return { x0: 0, y0: 1 - c, x1: c, y1: 1 }
  if (p < 20) {
    const y1 = 1 - c - (p - 11) * e
    return { x0: 0, y0: y1 - e, x1: c, y1 }
  }
  if (p === 20) return { x0: 0, y0: 0, x1: c, y1: c }
  if (p < 30) {
    const x0 = c + (p - 21) * e
    return { x0, y0: 0, x1: x0 + e, y1: c }
  }
  if (p === 30) return { x0: 1 - c, y0: 0, x1: 1, y1: c }
  const y0 = c + (p - 31) * e
  return { x0: 1 - c, y0, x1: 1, y1: y0 + e }
}

// Ett kvarts varv moturs runt brädets mitt (y pekar nedåt i bilden)
function rotateCounterClockwise(x: number, y: number): [number, number] {
  return [y, 1 - x]
}

// Rutans rektangel i bilden som bråkdelar (0 till 1) av bildens bredd och höjd, med hänsyn till bildens rotation.
export function getTileRect(sideIndex: number, position: number): Rect {
  const side = SIDES[sideIndex]
  const quarterTurns = side ? side.rotation / 90 : 0
  const base = getBaseRect(position)

  let [ax, ay] = [base.x0, base.y0]
  let [bx, by] = [base.x1, base.y1]
  for (let i = 0; i < quarterTurns; i++) {
    ;[ax, ay] = rotateCounterClockwise(ax, ay)
    ;[bx, by] = rotateCounterClockwise(bx, by)
  }

  const scale = 1 - 2 * BOARD_MARGIN
  const x = BOARD_MARGIN + Math.min(ax, bx) * scale
  const y = BOARD_MARGIN + Math.min(ay, by) * scale
  return { x, y, w: Math.abs(bx - ax) * scale, h: Math.abs(by - ay) * scale }
}
