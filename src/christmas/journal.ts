type Pen = CanvasRenderingContext2D

function line(c: Pen, d: string, ink: string, weight = 2) {
  c.lineWidth = weight
  c.strokeStyle = ink
  c.stroke(new Path2D(d))
}

function paper(c: Pen, d: string, color: string, outline: string, weight = 2) {
  c.fillStyle = color
  c.fill(new Path2D(d))
  line(c, d, outline, weight)
}

function flake(c: Pen, x: number, y: number, radius: number, ink: string) {
  c.save()
  c.translate(x, y)
  c.scale(radius / 24, radius / 24)
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3)
    line(c, 'M0 0V24 M-6 12L0 18L6 12', ink, 2.5)
  }
  c.restore()
}

function tag(c: Pen, right: boolean, thread: string, color: string) {
  c.save()
  c.translate(right ? 923 : 157, 438)
  line(c, right ? 'M52 -209Q-4 -100 0 -27' : 'M-52 -209Q4 -100 0 -27', thread, 2)
  c.rotate(right ? .13 : -.13)
  paper(c, 'M-21 -46H21L49 -14V58H-49V-14Z', color, '#fffcf0', 6)
  c.setLineDash([5, 5])
  line(c, 'M-17 -37H17L40 -11V49H-40V-11Z', '#fff7d9', 1.4)
  c.setLineDash([])
  c.fillStyle = '#ffedc3'
  c.beginPath()
  c.arc(0, -25, 7, 0, 7)
  c.fill()
  line(c, 'M0 -26 C-56 -43 -35 -66 0 -29 C37 -66 56 -40 0 -26 L-20 -12 M0 -26L19 -11', thread, 3)
  c.font = 'bold 28px Georgia, serif'
  c.fillStyle = '#fffcf0'
  c.fillText(right ? 'YOU' : 'ME', 0, 16)
  c.restore()
}

function sticker(c: Pen, right: boolean, y: number) {
  c.save()
  c.translate(right ? 965 : 115, y)
  c.rotate(right ? .24 : -.24)
  const red = '#b7413c'
  if (right) {
    const sock = 'M-23 -45H29V29Q28 56 -2 56H-35C-71 56 -71 9 -37 9H-23Z'
    paper(c, sock, red, '#fffdf5', 11)
    line(c, sock, '#852f37')
    paper(c, 'M-29 -52H35V-30H-29Z', '#fbf5df', '#fffdf5', 8)
    line(c, 'M-29 -52H35V-30H-29Z', '#845545')
    line(c, 'M-36 12Q-20 29 -36 53 M26 27Q5 27 5 53', '#ffd497', 4)
    flake(c, 3, -4, 17, '#ffeeb9')
  } else {
    paper(c, 'M-58 -37H58V37H-58Z', '#ffedc8', '#fffdf5', 12)
    line(c, 'M-58 -37H58V37H-58Z M-57 36L0 -6L57 36', '#b77a48', 3)
    paper(c, 'M-58 -37H58L0 9Z', '#fffcf0', '#b77a48', 3)
    paper(c, 'M0 20C-39 -3 -9 -22 0 -7C12 -22 37 -3 0 20', red, red)
  }
  c.restore()
}

// Reserve the middle of each row for text, even after elastic expansion.
export function margins(c: Pen, ys: number[], widths: number[][], night: boolean, paperStyle: boolean,
  signed: boolean[], folds: { x: number, y: number }[], withGift = false) {
  const gold = night ? '#f6d48d' : '#ba813b'
  const red = '#ab3941'
  if (!signed[0]) tag(c, false, gold, paperStyle ? red : '#306154')
  if (!signed[1]) tag(c, true, gold, night ? '#3a638b' : red)
  for (const side of [0, 1]) {
    const fits = (y: number, room: number, clearance: number) =>
      ys.every((cy, i) => Math.abs(cy - y) > clearance || widths[i][side] < room)
    const stickerX = side ? 965 : 115
    const stickerY = [side ? 782 : 666, 620, 900, 1080, withGift ? 1430 : 1510].find(y =>
      fits(y, 315, 130) && folds.every(p => Math.abs(p.x - stickerX) > 114 || Math.abs(p.y - y) > 164))
    if (stickerY) sticker(c, !!side, stickerY)
    for (let i = 0; i < 23; i++) {
      const y = 535 + i * 44 + side * 19
      const x = 66 + (i * 103 + side * 156) % 274
      if (!fits(y, 478 - x, 83) || (stickerY && Math.abs(y - stickerY) < 97 && x < 224)) continue
      c.save()
      c.globalAlpha = night ? .76 : .58
      c.translate(side ? 1080 - x : x, y)
      if (i % 4 === 0) flake(c, 0, 0, 21, night ? '#cceaff' : gold)
      else if (i % 2) {
        c.fillStyle = gold
        c.fill(new Path2D('M0 -14Q1 -1 11 0Q1 1 0 14Q-1 1 -11 0Q-1 -1 0 -14'))
      } else {
        c.fillStyle = night ? '#fff' : red
        c.beginPath()
        c.arc(0, 0, 3, 0, 7)
        c.fill()
      }
      c.restore()
    }
  }
}

export function ruledNote(c: Pen) {
  c.save()
  paper(c, 'M62 1653H1018V1794H62Z', '#fffdfc', '#8e5163')
  line(c, 'M90 1762H990M139 1654V1792', '#d39ba5', 1.6)
  paper(c, 'M112 1653V1613H309V1653Z', '#f7d7dd', '#8e5163')
  c.fillStyle = '#793348'
  c.font = '22px Georgia, serif'
  c.fillText('F O R   Y O U', 210, 1634)
  line(c, 'M944 1672V1619C944 1596 975 1596 975 1619V1691C975 1711 953 1711 953 1691V1624', '#904e60', 5)
  c.translate(830, 1650)
  c.rotate(.1)
  c.fillStyle = '#ed9bae70'
  c.fillRect(-90, -20, 180, 40)
  for (let x = -90; x < 90; x += 20) c.fillRect(x, -20, 9, 40)
  for (let y = -20; y < 20; y += 20) c.fillRect(-90, y, 180, 9)
  c.restore()
}

export function note(c: Pen, text: string, accent: string) {
  if (!text.trim()) return
  c.save()
  c.translate(540, 1744)
  c.rotate(-.033)
  c.shadowColor = '#44271041'
  c.shadowBlur = 12
  c.shadowOffsetY = 7
  c.fillStyle = '#fffcf3'
  c.fillRect(-300, -78, 600, 156)
  c.shadowColor = 'transparent'
  c.strokeStyle = '#c4a783'
  c.strokeRect(-300, -78, 600, 156)
  line(c, 'M-282 -29H282M-282 37H282M-282 58H282', '#e2cbb6', 1.5)
  line(c, 'M-257 -77V77', '#e3a8a0', 1.5)
  c.fillStyle = accent
  c.fillRect(-212, -96, 156, 48)
  c.font = 'bold 22px Georgia, serif'
  c.fillStyle = '#fffdf1'
  c.fillText('FOR YOU', -134, -71)
  line(c, 'M-260 -37V-82C-260 -103 -235 -103 -235 -82V-24C-235 -7 -253 -7 -253 -24V-72', '#80643d', 4)
  c.save()
  c.translate(203, -73)
  c.rotate(.18)
  c.globalAlpha = .65
  c.fillStyle = '#e4b6a0'
  c.fillRect(-92, -19, 184, 38)
  for (let i = -91; i < 90; i += 13) c.fillRect(i, -19, 6, 38)
  for (let i = -15; i < 19; i += 12) c.fillRect(-92, i, 184, 5)
  c.restore()
  c.font = 'bold 46px KaiTi, STKaiti, "Kaiti SC", "Songti SC", serif'
  c.fillStyle = '#40352c'
  const message = text.trim()
  if (c.measureText(message).width > 468) c.font = 'bold 34px KaiTi, STKaiti, "Kaiti SC", "Songti SC", serif'
  c.fillText(message, -4, 6, 468)
  c.translate(279, 70)
  c.rotate(-.09)
  c.globalAlpha = .82
  c.strokeStyle = accent
  for (const radius of [48, 55]) {
    c.beginPath()
    c.arc(0, 0, radius, 0, 7)
    c.lineWidth = 2
    c.stroke()
  }
  for (const y of [-12, 0, 12]) {
    c.save()
    c.translate(0, y)
    line(c, 'M-118 0C-97 -18 -77 16 -47 0', accent, 2)
    c.restore()
  }
  flake(c, 0, -15, 18, accent)
  c.font = 'bold 25px Georgia, serif'
  c.fillStyle = accent
  c.fillText('12.25', 0, 20)
  c.restore()
}
