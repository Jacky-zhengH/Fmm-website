export const width = 1080
export const height = 1920
export const targets = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 2, 2] as const
export const example = [
  ['喂', '嗯'],
  ['在吗', '在呀'],
  ['下雪啦', '真的诶'],
  ['要出门吗', '等我一下'],
  ['记得戴围巾', '就戴红色的'],
  ['带上你的手套', '另一只在你那'],
  ['那就一人戴一只', '剩下的手怎么办'],
  ['剩下的手给我牵呀', '那你可别偷偷松开'],
  ['明年也想和你看雪呀', '那就提前约好这一天'],
  ['以后每年都陪你看初雪', '那我每年都把手给你牵'],
  ['拉钩', '说定'],
  ['晚安', '好梦'],
]

export const sides = ['左', '右'] as const

export function blankOrExample(blank = false) {
  return example.map(pair => blank ? ['', ''] : pair.slice())
}

export function allowance(target: number) {
  return target + (target < 3 ? 1 : 2)
}

const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('zh', { granularity: 'grapheme' }) : null

export function count(text: string) {
  return segmenter ? Array.from(segmenter.segment(text.trim())).length : Array.from(text.trim()).length
}

export interface Bubble {
  text: string
  size: number
  width: number
  problem: string
}

// The preview and exported image share the same measurements in 1080px coordinates.
export type Measure = (text: string, size: number) => number

export function layout(rows: string[][], measure: Measure, pairs = targets.map(n => [Number(n), Number(n)]), scale = 1): Bubble[][] {
  const largest = Math.max(...pairs.flat())
  const unit = Math.min(57, 400 / largest) * scale
  const result = rows.map((pair, i) => pair.map((value, side) => {
    const text = value.trim().replace(/[\r\n]+/g, ' ')
    const target = pairs[i][side]
    const max = allowance(target)
    // Emoji fallback fonts can exceed one em even for a single grapheme.
    const maxInk = Math.min(428, max * Math.max(50, unit))
    let size = Math.min(48, Math.round(unit))
    while (size > 34 && measure(text, size) > maxInk) size--
    const ink = measure(text, size)
    let problem = ''
    if (!text) problem = '请填写这一句'
    else if (count(text) > max) problem = `建议 ${target} 字，最多 ${max} 字`
    else if (ink > maxInk) problem = '这句太宽了，请换个短说法'
    const inside = Math.min(428, Math.max(problem ? 0 : ink, target * unit))
    return { text, size, width: Math.ceil(inside) + 52, problem }
  }))
  // Extend the next branch slightly if a previous phrase needed extra room.
  for (let i = 1; i < rows.length - 2; i++) {
    result[i].forEach((bubble, side) => {
      if (pairs[i][side] <= pairs[i - 1][side]) return
      bubble.width = Math.min(480, Math.max(bubble.width, result[i - 1][side].width + 10))
    })
  }
  return result
}
