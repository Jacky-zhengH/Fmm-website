type Pen = CanvasRenderingContext2D
type Turn = { x: number, y: number, half: number }

// Positions are fractions of the crown height. Different spacing keeps the
// turns clear of the illustrations, and leaves room beside the trunk for a tail.
const fabrics = {
  velvet: {
    shades: ['#641324', '#b02032', '#ed6260', '#ffe8ab'], edge: '#ffdb88',
    turns: [.09, .30, .52, .75, .97], right: true, half: 35, drape: 1, reach: 121,
  },
  gingham: {
    shades: ['#783624', '#d44634', '#f69274', '#fff2d2'], edge: '#fff9e8',
    turns: [.11, .34, .54, .76, .98], right: false, half: 36, drape: .82, reach: 115,
  },
  starlight: {
    shades: ['#74431e', '#d49a45', '#ffe29b', '#fffdee'], edge: '#fff6c9',
    turns: [.08, .26, .45, .63, .81, 1], right: true, half: 31, drape: 1.1, reach: 119,
  },
  rose: {
    shades: ['#852644', '#ce5974', '#f699a8', '#fff0e7'], edge: '#fff0ce',
    turns: [.075, .285, .525, .745, .975], right: false, half: 34, drape: 1.18, reach: 135,
  },
  pine: {
    shades: ['#0b3f39', '#217153', '#69b393', '#deeed1'], edge: '#f3d491',
    turns: [.105, .39, .67, .945], right: true, half: 36, drape: .76, reach: 128,
  },
  knit: {
    shades: ['#9e583c', '#e0ab7a', '#ffe5b8', '#fff8e5'], edge: '#982339',
    turns: [.085, .30, .515, .75, .965], right: true, half: 38, drape: .65, reach: 109,
  },
}
type Fabric = keyof typeof fabrics

function folds(ys: number[], widths: number[][], kind: Fabric) {
  const f = fabrics[kind]
  const last = ys.length - 3
  const step = ys[1] - ys[0]
  const points = f.turns.map((t, i) => {
    const right = (i % 2 === 0) === f.right
    const row = t * last
    const y = ys[0] + step * row
    const side = right ? 1 : 0
    // A long reply just above or below the fold also needs clearance.
    const extent = Math.max(...widths.slice(0, last + 1).map((w, k) =>
      w[side] - Math.abs(ys[k] - y) * .62))
    const radius = Math.min(i === 0 ? 250 : 492, extent + f.reach + 22)
    return { x: 540 + (right ? radius : -radius), y, half: f.half * (.83 + .25 * t) }
  })
  // On shorter trees the trunk occupies up to two fifths of the page.
  // Wrap it once more instead of cutting diagonally across the empty space.
  if (last <= 4) {
    const side = points.at(-1)!.x < 540 ? 1 : 0
    const radius = Math.min(330, widths[last + 1][side] + f.reach + 35)
    points.push({ x: 540 + (side ? radius : -radius), y: ys[last + 1], half: f.half })
  }
  const tailRight = points.at(-1)!.x < 540
  const end = ys.at(-1)!
  const tail = { x: 540 + (tailRight ? 271 : -271), y: Math.min(1561, end + 22), half: f.half * 1.12 }
  return [{ x: f.right ? 584 : 496, y: ys[0], half: 13 }, ...points, tail]
}

function panel(c: Pen, a: Turn, b: Turn, kind: Fabric, back: boolean, tail: boolean) {
  const f = fabrics[kind]
  const [dark, base, light, shine] = f.shades
  const length = Math.abs(b.x - a.x)
  const rise = b.y - a.y
  const bend = Math.min(95, rise * .58) * f.drape
  const x1 = length * (back ? .07 : .025)
  const x2 = length * (tail ? .84 : back ? .98 : .94)
  const y2 = rise - (tail ? 37 : bend)
  const cut = tail ? b.half * 1.02 : 0
  c.save()
  c.translate(a.x, a.y)
  c.scale(b.x > a.x ? 1 : -1, 1)

  // The two selvedges share endpoints at a fold but have independent
  // curvature. The back curls under the lit face, narrowing at the twist.
  function edge(path: Path2D, v: number, reverse = false) {
    const start = a.half * v
    const end = rise + b.half * v
    const first = bend + start * .52
    const second = y2 + v * b.half * (tail ? .8 : .28)
    if (reverse) {
      path.bezierCurveTo(x2, second, x1, first, 0, start)
    } else {
      path.moveTo(0, start)
      path.bezierCurveTo(x1, first, x2, second, length, end)
    }
  }
  const cloth = new Path2D()
  edge(cloth, -1)
  if (tail) cloth.lineTo(length - cut, rise - cut * .22)
  cloth.lineTo(length, rise + b.half)
  edge(cloth, 1, true)
  cloth.closePath()

  const silk = c.createLinearGradient(0, 0, length, 0)
  const sheen = kind === 'knit' || kind === 'gingham' ? light : shine
  const stops = back
    ? [dark, base, dark, base, light, base, dark]
    : [dark, light, sheen, base, light, sheen, base, dark]
  const positions = back ? [0, .07, .19, .45, .59, .76, 1] : [0, .037, .095, .215, .70, .85, .955, 1]
  stops.forEach((color, i) => silk.addColorStop(positions[i], color))
  c.globalAlpha = back ? .76 : .88
  c.fillStyle = silk
  c.fill(cloth)
  c.clip(cloth)
  function seam(v: number, color: string, weight: number, dash: number[] = []) {
    const path = new Path2D()
    edge(path, v)
    c.strokeStyle = color
    c.lineWidth = weight
    c.setLineDash(dash)
    c.stroke(path)
  }
  c.lineCap = 'butt'
  c.globalAlpha = .32
  seam(.95, dark, 5)
  seam(-.94, shine, 5)
  for (let i = -8; i <= 8; i++) seam(i / 10, '#ffffff35', 1)
  c.globalAlpha = back ? .47 : .85
  if (kind === 'gingham') {
    c.fillStyle = '#fff8e561'
    for (let x = -10; x < length; x += 26) c.fillRect(x, -55, 12, rise + 110)
    for (const v of [-.48, .48]) seam(v, '#fff8e58c', 12)
  }
  for (const v of [-.77, .77]) {
    seam(v, f.edge, kind === 'knit' ? 4 : 2.6, kind === 'rose' || kind === 'gingham' ? [9, 6] : [])
    if (kind === 'velvet' || kind === 'pine') seam(v * .78, f.edge, 1.3)
  }
  if (kind === 'knit' || kind === 'starlight') {
    c.fillStyle = f.edge
    c.strokeStyle = f.edge
    c.lineWidth = 4
    c.setLineDash([])
    // Place woven crosses and metallic stars along the centre curve.
    const n = Math.round(length / (kind === 'knit' ? 30 : 50))
    for (let i = 1; i < n; i++) {
      const t = i / n, u = 1 - t
      const x = 3*u*u*t*x1 + 3*u*t*t*x2 + t*t*t*length
      if (x < 17 || x > length - cut - 17) continue
      const y = 3*u*u*t*bend + 3*u*t*t*y2 + t*t*t*rise
      c.save()
      c.translate(x, y)
      if (kind === 'knit') {
        c.stroke(new Path2D('M-7 -7L7 7M-7 7L7 -7'))
      } else {
        c.fill(new Path2D('M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12'))
      }
      c.restore()
    }
  }
  c.restore()
}

export function drawRibbon(c: Pen, ys: number[], widths: number[][], kind: Fabric) {
  const turns = folds(ys, widths, kind)
  const last = turns.length - 2
  // Paint the underside first so the front overlaps it at each return.
  for (const back of [true, false]) {
    for (let i = 0; i <= last; i++) {
      if (((last - i) % 2 === 1) === back) panel(c, turns[i], turns[i + 1], kind, back, i === last)
    }
  }
  return turns
}
