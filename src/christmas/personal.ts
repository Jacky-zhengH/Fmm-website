type Pen = CanvasRenderingContext2D

export interface Author {
  name: string
  photo?: HTMLImageElement
}

export async function readAvatar(file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('请选择 10 MB 内的 JPG、PNG 或 WebP 图片')
  }
  const url = URL.createObjectURL(file)
  try {
    const source = new Image()
    source.src = url
    await source.decode()
    // Keep just a small, square, local thumbnail once the selection is decoded.
    const thumb = document.createElement('canvas')
    thumb.width = thumb.height = 256
    const side = Math.min(source.naturalWidth, source.naturalHeight)
    const ctx = thumb.getContext('2d')
    if (!ctx) throw new Error()
    ctx.drawImage(source, (source.naturalWidth - side) / 2, (source.naturalHeight - side) / 2,
      side, side, 0, 0, 256, 256)
    const photo = new Image()
    photo.src = thumb.toDataURL()
    await photo.decode()
    return photo
  } catch {
    throw new Error('图片无法读取，请换一张试试')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function drawAuthor(c: Pen, author: Author, right: boolean, ink: string, trim: string) {
  const name = author.name.trim()
  if (!author.photo && !name) return
  c.save()
  c.translate(right ? 925 : 155, 435)
  c.fillStyle = '#fffdf7'
  c.strokeStyle = trim
  c.lineWidth = 2
  if (author.photo) {
    c.save()
    c.translate(0, name ? -27 : 0)
    c.beginPath()
    c.arc(0, 0, 62, 0, 2 * Math.PI)
    c.fill()
    c.stroke()
    c.beginPath()
    c.arc(0, 0, 55, 0, 2 * Math.PI)
    c.clip()
    c.drawImage(author.photo, -55, -55, 110, 110)
    c.restore()
  }
  if (name) {
    c.translate(0, author.photo ? 57 : 0)
    c.rotate(right ? .045 : -.045)
    c.font = 'bold 32px KaiTi, STKaiti, "PingFang SC", sans-serif'
    const half = Math.min(105, Math.max(69, c.measureText(name).width / 2 + 24))
    c.beginPath()
    c.roundRect(-half, -27, half * 2, 54, 5)
    c.fill()
    c.stroke()
    c.fillStyle = ink
    c.fillText(name, 0, 1, half * 2 - 24)
  }
  c.restore()
}

// Each turn follows the actual widths at its two ends. The opaque bubbles
// are drawn afterwards, leaving the thread visible only in the gaps.
export function drawRibbon(c: Pen, ys: number[], widths: number[][], color: string) {
  c.save()
  const nodes = [0, Math.round((ys.length - 3) * .33), Math.round((ys.length - 3) * .67), ys.length - 3]
  const path = new Path2D()
  path.moveTo(540, 413)
  const points = nodes.map((row, i) => {
    const side = i % 2
    const radius = Math.min(488, widths[row][side] + 100)
    return { x: 540 + (side ? radius : -radius), y: ys[row] + 28 }
  })
  const first = points[0]
  path.bezierCurveTo(508, 437, first.x, first.y - 97, first.x, first.y)
  points.slice(1).forEach((p, i) => {
    const prev = points[i]
    const bend = (p.y - prev.y) * .62
    path.bezierCurveTo(prev.x, prev.y + bend, p.x, p.y - bend, p.x, p.y)
  })
  const last = points[3]
  path.bezierCurveTo(last.x, last.y + 148, 325, ys.at(-2)!, 235, ys.at(-1)! + 50)
  const gradient = c.createLinearGradient(0, 0, 1080, 0)
  for (const [x, alpha] of [[0,'82'],[.18,'46'],[.4,'69'],[.7,'40'],[1,'82']] as const) {
    gradient.addColorStop(x, color + alpha)
  }
  c.strokeStyle = gradient
  c.lineCap = 'butt'
  c.lineWidth = 29
  c.stroke(path)
  c.strokeStyle = '#fff6d890'
  c.lineWidth = 21
  c.stroke(path)
  c.strokeStyle = gradient
  c.lineWidth = 16
  c.stroke(path)
  c.restore()
}
