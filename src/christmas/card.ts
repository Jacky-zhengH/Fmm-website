import { height, layout, width } from './tree'

const face = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
const ink = '#173e34'
const gold = '#ce923c'
const red = '#aa4136'

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, points: number) {
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const angle = Math.PI * i / points
    const r = i % 2 ? radius * (points === 4 ? .24 : .46) : radius
    ctx.lineTo(x + Math.sin(angle) * r, y - Math.cos(angle) * r)
  }
  ctx.closePath()
  ctx.fill()
}

function sprig(ctx: CanvasRenderingContext2D, x: number, y: number, direction: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(direction, 1)
  for (const angle of [.12, .68, 1.18]) {
    ctx.save()
    ctx.rotate(angle)
    ctx.strokeStyle = '#43755a'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(101, 0)
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = i % 2 ? '#477f65' : '#285742'
        ctx.beginPath()
        ctx.ellipse(16 + i * 14, side * 8, 19 - i, 4, side * .6, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    ctx.restore()
  }
  for (const [dx, dy] of [[0, 0], [19, 11], [0, 22]]) {
    dot(ctx, dx, dy, 11, red)
    dot(ctx, dx - 3, dy - 4, 3, '#ffd2a6')
  }
  ctx.restore()
}

function stationery(ctx: CanvasRenderingContext2D) {
  const paper = ctx.createLinearGradient(0, 0, 0, height)
  paper.addColorStop(0, '#fff6de')
  paper.addColorStop(.48, '#eaf2e7')
  paper.addColorStop(1, '#dcebdd')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#c89146'
  for (let i = 0; i < 54; i++) {
    const x = 62 + i * 163 % 960
    const y = 265 + i * 311 % 1370
    if (i % 4 === 0) star(ctx, x, y, 10, 4)
    else dot(ctx, x, y, 3, '#c89146')
  }
  for (const side of [1, -1]) {
    sprig(ctx, side === 1 ? 56 : 1024, 56, side)
    ctx.save()
    if (side === -1) {
      ctx.translate(width, 0)
      ctx.scale(-1, 1)
    }
    for (let i = 0; i < 9; i++) {
      const x = 35 + i * 52
      const h = (275 - i * 20) * (i % 2 ? .74 : 1)
      ctx.fillStyle = ['#9abca8', '#729d87', '#467863'][i % 3]
      for (let j = 0; j < 3; j++) {
        const top = height - h * (1 - j * .24)
        const radius = h * (.18 + j * .06)
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x - radius, top + h * .58)
        ctx.lineTo(x + radius, top + h * .58)
        ctx.fill()
      }
    }
    ctx.restore()
  }
  ctx.fillStyle = '#f9f9ed'
  ctx.beginPath()
  ctx.moveTo(0, 1852)
  ctx.quadraticCurveTo(280, 1818, 540, 1860)
  ctx.quadraticCurveTo(840, 1888, width, 1824)
  ctx.lineTo(width, height)
  ctx.lineTo(0, height)
  ctx.fill()
  ctx.strokeStyle = ink
  ctx.lineWidth = 24
  ctx.strokeRect(0, 0, width, height)
  ctx.strokeStyle = gold
  ctx.lineWidth = 2
  ctx.strokeRect(25, 25, width - 50, height - 50)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'italic bold 82px Georgia, "Times New Roman", serif'
  ctx.fillStyle = ink
  ctx.fillText('Merry Christmas', 540, 123, 770)
  ctx.fillStyle = red
  ctx.font = '36px ' + face
  ctx.fillText('圣 诞 快 乐', 540, 219)
  ctx.fillStyle = gold
  star(ctx, 396, 219, 13, 4)
  star(ctx, 684, 219, 13, 4)
  star(ctx, 540, 306, 53, 5)
  ctx.strokeStyle = '#af682e'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.fillStyle = '#ffdf83'
  star(ctx, 540, 305, 36, 5)
}

export function drawCard(ctx: CanvasRenderingContext2D, rows: string[][], signature: string) {
  stationery(ctx)
  const bubbles = layout(rows, (text, size) => {
    ctx.font = size + 'px ' + face
    return ctx.measureText(text).width
  })
  bubbles.forEach((pair, row) => {
    const y = 411 + row * 110
    dot(ctx, 540, y, 5, row % 2 ? red : gold)
    pair.forEach((bubble, side) => {
      const dir = side ? 1 : -1
      const edge = 540 + dir * 22
      const x = side ? edge : edge - bubble.width
      ctx.fillStyle = side ? '#ffffff' : '#99ea74'
      ctx.beginPath()
      ctx.roundRect(x, y - 39, bubble.width, 78, 13)
      ctx.moveTo(edge + dir, y - 12)
      ctx.lineTo(edge - dir * 12, y)
      ctx.lineTo(edge + dir, y + 12)
      ctx.closePath()
      ctx.shadowColor = '#23452b20'
      ctx.shadowBlur = 7
      ctx.shadowOffsetY = 4
      ctx.fill()
      ctx.shadowColor = 'transparent'
      ctx.font = bubble.size + 'px ' + face
      ctx.fillStyle = bubble.problem ? red : '#142c23'
      ctx.fillText(bubble.problem ? (bubble.text ? '超长' : '…') : bubble.text, x + bubble.width / 2, y + 2)
    })
  })
  ctx.font = '40px ' + face
  ctx.fillStyle = ink
  ctx.fillText(signature.trim(), 540, 1750, 590)
  ctx.fillStyle = red
  star(ctx, 540, 1817, 17, 4)
  return bubbles
}
