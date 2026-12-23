import classic from './art/classic.webp'
import paper from './art/paper.webp'
import night from './art/night.webp'
import { margins, note } from './journal'
import { layout, width, height } from './tree'

export const styles = [
  { name: '松绿铃铛', art: classic, left: '#acf08a', right: '#fffefa', ink: '#193d2e', accent: '#ae3940', gold: '#c58b3c' },
  { name: '拼布手帐', art: paper, left: '#ffcec0', right: '#fff8e7', ink: '#66352e', accent: '#aa3e36', gold: '#be7245' },
  { name: '蓝调雪夜', art: night, left: '#b6ddf8', right: '#fcf8ed', ink: '#15395a', accent: '#31587a', gold: '#f8cf85' },
]
export type Style = typeof styles[number]
const face = '"PingFang SC", "Microsoft YaHei", sans-serif'
type Pen = CanvasRenderingContext2D

export function measureInk(ctx: Pen) {
  return (text: string, size: number) => {
    ctx.font = size + 'px ' + face
    return ctx.measureText(text).width
  }
}

export function drawCard(ctx: Pen, background: HTMLImageElement, style: Style, rows: string[][],
  pairs: number[][], signature: string, wide: number, tall: number) {
  const bubbles = layout(rows, measureInk(ctx), pairs, wide)
  // The tallest bow ends at 382 and the note begins at 1635.
  const step = 1065 * tall / (rows.length - 1)
  const ys = rows.map((_, i) => 1000 + (i - (rows.length - 1) / 2) * step)
  const half = Math.min(54, step * .392)
  ctx.save()
  ctx.drawImage(background, 0, 0, width, height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  margins(ctx, ys, bubbles.map(row => row.map(b => b.width)), style.art === night, style.art === paper)
  ctx.save()
  ctx.strokeStyle = style.gold
  ctx.setLineDash([3, 9])
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(540, 385)
  ctx.lineTo(540, ys[ys.length - 1])
  ctx.stroke()
  ctx.restore()
  bubbles.forEach((pair, row) => {
    const y = ys[row]
    ctx.fillStyle = row % 2 && style.art !== night ? style.accent : style.gold
    ctx.beginPath()
    ctx.arc(540, y, 5, 0, 7)
    ctx.fill()
    pair.forEach((bubble, side) => {
      const dir = side ? 1 : -1
      const edge = 540 + dir * 22
      const x = side ? edge : edge - bubble.width
      ctx.fillStyle = side ? style.right : style.left
      ctx.beginPath()
      ctx.roundRect(x, y - half, bubble.width, 2 * half, 13)
      ctx.moveTo(edge + dir, y - 12)
      ctx.lineTo(edge - dir * 12, y)
      ctx.lineTo(edge + dir, y + 12)
      ctx.closePath()
      ctx.shadowColor = '#362a2026'
      ctx.shadowBlur = 7
      ctx.shadowOffsetY = 4
      ctx.fill()
      ctx.shadowColor = 'transparent'
      if (style.art === paper) {
        ctx.save()
        ctx.lineWidth = 1.6
        ctx.strokeStyle = '#ba5e488c'
        ctx.setLineDash([6, 6])
        ctx.beginPath()
        ctx.roundRect(x + 6, y - half + 6, bubble.width - 12, 2 * half - 12, 9)
        ctx.stroke()
        ctx.restore()
      }
      ctx.font = bubble.size + 'px ' + face
      ctx.fillStyle = bubble.problem ? '#a2312c' : style.ink
      ctx.fillText(bubble.problem ? (bubble.text ? '超长' : '…') : bubble.text,
        x + bubble.width / 2, y + 2, bubble.width - 22)
    })
  })
  note(ctx, signature, style.accent)
  ctx.restore()
  return bubbles
}
