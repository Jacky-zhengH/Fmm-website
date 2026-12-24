import classic from './art/classic.webp'
import paper from './art/paper.webp'
import night from './art/night.webp'
import december from './art/december.svg'
import pines from './art/pines.svg'
import berry from './art/berry.svg'
import { drawAuthor, type Author } from './personal'
import { drawRibbon } from './ribbon'
import { drawStamp } from './stamp'
import { margins, note, ruledNote } from './journal'
import { layout, width, height } from './tree'

export const styles = [
  { name: '松绿铃铛', ribbon: 'velvet' as const, art: classic, left: '#acf08a', right: '#fffefa', ink: '#193d2e', accent: '#ae3940', gold: '#c58b3c' },
  { name: '拼布手帐', ribbon: 'gingham' as const, art: paper, left: '#ffcec0', right: '#fff8e7', ink: '#66352e', accent: '#aa3e36', gold: '#be7245' },
  { name: '蓝调雪夜', ribbon: 'starlight' as const, art: night, left: '#b6ddf8', right: '#fcf8ed', ink: '#15395a', accent: '#31587a', gold: '#f8cf85' },
  { name: '十二月笺', ribbon: 'rose' as const, art: december, left: '#f9d8df', right: '#fffdfb', ink: '#552c37', accent: '#a6465b', gold: '#b1845a', simple: true },
  { name: '松间初雪', ribbon: 'pine' as const, art: pines, left: '#c6e5d4', right: '#fffefa', ink: '#184537', accent: '#ad4638', gold: '#b38848', simple: true },
  { name: '莓果针织', ribbon: 'knit' as const, art: berry, left: '#ffded6', right: '#fffaed', ink: '#5b1626', accent: '#fff5de', gold: '#f0c589', simple: true },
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
  pairs: number[][], signature: string, wide: number, tall: number, authors: Author[], ribbon: boolean,
  withGift = false) {
  const bubbles = layout(rows, measureInk(ctx), pairs, wide)
  // Leave clearance between the topper and the note at every height.
  const step = (withGift ? 980 : 1065) * tall / (rows.length - 1)
  const center = withGift ? 967 : 1000
  const ys = rows.map((_, i) => center + (i - (rows.length - 1) / 2) * step)
  const half = Math.min(54, step * .392)
  ctx.save()
  ctx.drawImage(background, 0, 0, width, height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const widths = bubbles.map(row => row.map(b => b.width))
  const folds = ribbon ? drawRibbon(ctx, ys, widths, style.ribbon) : []
  if (!style.simple) {
    margins(ctx, ys, widths, style.art === night, style.art === paper,
      authors.map(a => Boolean(a.name.trim() || a.photo)), folds, withGift)
  }
  authors.forEach((author, side) => drawAuthor(ctx, author, !!side, style.ink, style.gold))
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
      ctx.shadowColor = style.simple ? 'transparent' : '#362a2026'
      ctx.shadowBlur = 7
      ctx.shadowOffsetY = 4
      ctx.fill()
      ctx.shadowColor = 'transparent'
      if (style.simple && style.art !== berry) {
        ctx.lineWidth = 1.8
        ctx.strokeStyle = style.ink + '66'
        ctx.stroke()
      }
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
  if (withGift) drawStamp(ctx, style, signature)
  else if (!style.simple) note(ctx, signature, style.accent)
  else if (signature.trim()) {
    if (style.art === december) ruledNote(ctx)
    ctx.fillStyle = style.art === berry ? style.accent : style.ink
    ctx.font = 'bold 48px KaiTi, STKaiti, "Kaiti SC", serif'
    ctx.fillText(signature.trim(), 540, style.art === berry ? 1687 : 1722, 655)
  }
  ctx.restore()
  return bubbles
}
