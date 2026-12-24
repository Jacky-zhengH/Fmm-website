import type { Style } from './card'

// Fixed QR v4-M for https://fmm-website.pages.dev/christmas/2026/
// OpenCV QRCodeEncoder, excluding the surrounding quiet zone. No user data.
const modules = [
  '111111100011000000111001001111111',
  '100000100010100100100010001000001',
  '101110101101001010000111001011101',
  '101110101011000100100100101011101',
  '101110101011111110001101101011101',
  '100000101001111000110110101000001',
  '111111101010101010101010101111111',
  '000000001100001010011111000000000',
  '101111100010011011011010001111100',
  '000111011110010011111001001101101',
  '101110110110111111000010000010110',
  '011100010100010111111000011011101',
  '111011110101001110011111000011000',
  '101101001000010100100101101000011',
  '011110100011100111001000111001110',
  '100110011011100100000101111101100',
  '001110100110001101000010110111001',
  '100101001100011010110111101101111',
  '100100110111100100101100011110110',
  '100001011111100110001110011111100',
  '010001100101110100100101000111001',
  '101010011010000110001111111000101',
  '101001111010100000010000110001010',
  '101000001010010010011110101011110',
  '111111111101110001010010111111011',
  '000000001010001011011000100010101',
  '111111100111011101000011101010110',
  '100000101010111011101001100011111',
  '101110101100100010001110111111000',
  '101110101110000100100001110011101',
  '101110101111001111101101001100100',
  '100000100100111100000111000011100',
  '111111101111011101101010101100010',
]

type Pen = CanvasRenderingContext2D

function holly(c: Pen, x: number, y: number, direction: number) {
  c.save()
  c.translate(x, y)
  c.scale(direction, 1)
  c.fillStyle = '#386955'
  c.fill(new Path2D('M0 0Q-8 -17 -40 -11Q-29 8 0 0M0 2Q-25 0 -27 18Q-9 19 0 2'))
  c.fillStyle = '#bb4249'
  for (const [dx, dy] of [[-4, -5], [6, 2], [-6, 7]]) {
    c.beginPath()
    c.arc(dx, dy, 6, 0, 2*Math.PI)
    c.fill()
  }
  c.restore()
}

export function drawStamp(c: Pen, style: Style, signature: string) {
  c.save()
  const accent = style.ribbon === 'knit' ? '#943046' : style.accent
  const stock = style.ribbon === 'rose' ? '#fff8f7' : '#fffaf0'
  // Leave the original stationery border and the tree's ribbon ends visible.
  c.translate(132, 1548)
  c.fillStyle = stock
  c.shadowBlur = 12
  c.shadowOffsetY = 5
  c.shadowColor = '#32162445'
  c.beginPath()
  c.roundRect(0, 15, 574, 220, 12)
  c.fill()
  c.shadowColor = 'transparent'
  c.strokeStyle = accent
  c.lineWidth = 2
  c.strokeRect(9, 24, 550, 202)
  c.fillStyle = accent
  c.font = 'bold 21px Georgia, serif'
  c.fillText('C H R I S T M A S   ·   P O S T', 274, 61)
  holly(c, 97, 61, 1)
  holly(c, 451, 61, -1)
  c.fillStyle = style.ink
  c.font = 'bold 45px KaiTi, STKaiti, "Kaiti SC", serif'
  c.fillText(signature.trim() || '有一份礼物等你拆', 274, 119, 488)
  c.strokeStyle = accent + '70'
  c.beginPath()
  c.moveTo(56, 154)
  c.lineTo(492, 154)
  c.stroke()
  c.fillStyle = accent
  c.font = '29px "PingFang SC", "Microsoft YaHei", sans-serif'
  c.fillText('长按识别，拆开小芙的礼物  →', 274, 189)

  // A perforated edge outside the printed border. Keep 4+ blank modules
  // between the finder patterns and any drawing, even on dark stationery.
  c.translate(540, -12)
  c.fillStyle = stock
  c.strokeStyle = accent
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(0, 0)
  for (let side = 0; side < 4; side++) {
    for (let i = 9; i < 270; i += 18) c.arc(i, 0, 5, Math.PI, 0, true)
    c.lineTo(270, 0)
    c.translate(270, 0)
    c.rotate(Math.PI / 2)
  }
  c.closePath()
  c.fill()
  c.stroke()
  c.strokeRect(11, 11, 248, 248)
  c.fillStyle = style.ink
  modules.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '1') c.fillRect(36 + x*6, 36 + y*6, 6, 6)
    }
  })
  c.restore()
}
