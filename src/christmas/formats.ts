import { count, example, layout, targets, type Measure } from './tree.ts'

export const groups = ['逐字长高', '每层多两字', '双层松枝', '一长一短']

function format(group: number, name: string, left: number[], story: string, note: string, right = left) {
  const pairs = left.map((n, i) => [n, right[i]]).concat([[2, 2], [2, 2]])
  const lines = story ? story.split(' ').map(row => row.split('/')) : example
  return { group, name, pairs, lines, note }
}

const long = [2, 3, 5, 6, 8, 9]
const short = [1, 2, 2, 3, 4, 5]
export const formats = [
  format(0, '初雪之约', targets.slice(0, -2), '', '愿每个冬天都有你'),
  format(0, '平安夜', [1,2,3,4,5,6], '嘘/嗯 听呀/风声 不对哦/是铃铛 快看门口/谁来啦呀 你的圣诞鹿/怎么是你呀 还带了热可可/快进来暖暖手 圣诞/快乐 干杯/干杯', '今晚的快乐双份'),
  format(0, '远方来信', [1,2,3,4,5,6,7,8], '嗨/嘿 收到/什么 一封信/在哪儿 翻开那本/蓝色的书 数到第七页/这里有片叶 是去年那片吗/你竟然还记得 是我们走过的秋/现在寄给你的冬 下次一起去捡叶子/我把下一页留给你 约好/一定 想你/我也', '隔着四季也能见字如面'),
  format(1, '烤栗子', [1,3,5,7], '冷/来 伸出手/干嘛呀 给你颗栗子/还热乎的呢 我剥了整整一袋/那就分你一半吧 一颗/一颗 慢吃/好呀', '愿你手心常暖'),
  format(1, '末班车', [2,4,6,8], '到了/哪儿 末班车站/你抬头看 怎么还没回家/在等一个朋友 这个朋友我认识吗/傻瓜就是你本人呀 走吧/好呀 回家/一起', '幸好有你顺路'),
  format(1, '捎颗星', [1,3,5,7,9], '喂/嗨 看天上/好多星 想要哪一颗/最亮的那颗 那我帮你摘下来/你要怎么摘下来 我把它藏在这张卡里/原来你是我的圣诞树 收好/遵命 晚安/好梦', '送你一小片星空'),
  format(2, '壁炉边', [1,3,5,3,5,7], '咦/嗯 猫呢呀/在炉边 又睡着了吗/还打呼噜呢 你听听/呼噜噜 像一台火车/开往哪里呢 开去暖和的春天/我也想搭个便车 上车/来啦 晚安/好梦', '今夜请做一个暖梦'),
  format(2, '圣诞放映厅', [2,4,6,4,6,8], '今晚/有空 看部电影/老地方吗 沙发第一排哦/我要靠窗的座 可乐薯片/毯子抱枕 还缺点什么呢/还缺一位观众 叮咚请来门口接我/欢迎光临圣诞专场 关灯/好嘞 开演/干杯', '和你看什么都好'),
  format(2, '雪人合影', [1,2,4,6,3,5,7,9], '嘿/嗯 快来/来啦 堆个雪人/我滚雪球 我给它围围巾/再加一顶帽子 站好啦/干嘛呀 一起拍张照/那谁来拍呢 交给路过的雪花/记得开个倒计时 三二一都要笑起来呀/照片背后写圣诞快乐 咔嚓/定格 珍藏/永远', '把这一天好好收藏'),
  format(3, '我来说', long, '在吗/嗯 出来玩/好呀 想去看灯吗/想去 整条街都亮了/真的吗 还有你爱吃的蛋糕/等我一下 给你留了靠窗的位子/马上就来啦 不急/等我 见面/抱抱', '把一路的灯都点给你', short),
  format(3, '听你讲', short, '嗨/在吗 怎么/想你啦 多想/一整个冬天 还有呢/还有下个冬天 有多长呀/从第一片雪花飘落 然后呢然后/一直到我们白了头呀 说好/当然 盖章/拉钩', '想念有回音', long),
  format(3, '交换愿望', [1,3,2,6,4,9], '嘘/许愿 许好啦/说说 保密/那我先说吧 想和你去旅行/去哪里 去看极光/这也是我的小愿望呀 那我们就一起出发吧/我来订车票 约好/约好 圣诞/快乐', '下一个目的地是见面', [2,2,5,3,9,5]),
]
export type Format = typeof formats[number]

// Keep the two trunk replies anchored. Never drop a filled row to change shape.
export function transfer(rows: string[][], target: Format) {
  const crown = rows.slice(0, -2)
  const capacity = target.pairs.length - 2
  if (crown.slice(capacity).some(pair => pair.some(text => text.trim()))) return null
  return target.pairs.map((_, i) =>
    (i < capacity ? crown[i] : rows[rows.length - 2 + i - capacity])?.slice() ?? ['', ''])
}

export function parseDialogue(input: string) {
  const lines = input.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  if (!lines.length) return { error: '先写几句对话吧。' }
  const split = /[|｜\t]/
  if (lines.some(line => split.test(line))) {
    const rows = lines.map(line => line.split(split).map(word => word.trim()))
    const bad = rows.findIndex(pair => pair.length !== 2 || pair.some(word => !word))
    if (bad >= 0) return { error: '第 ' + (bad + 1) + ' 行请按「左边｜右边」填写。' }
    return { rows }
  }
  if (lines.length % 2) return { error: '还差最后一句回应，请补齐后再排版。' }
  return { rows: lines.filter((_, i) => i % 2 === 0).map((line, i) => [line, lines[2 * i + 1]]) }
}

export function recommend(rows: string[][], measure: Measure, scale: number) {
  let best
  let score = Infinity
  for (const format of formats) {
    if (format.pairs.length < rows.length) continue
    const filled = format.pairs.map((_, i) => rows[i] ?? ['', ''])
    const bubbles = layout(filled, measure, format.pairs, scale)
    let penalty = (filled.length - rows.length) * 100
    rows.forEach((pair, i) => pair.forEach((value, j) => {
      penalty += Math.abs(count(value) - format.pairs[i][j])
      if (bubbles[i][j].problem) penalty += 1000
    }))
    if (penalty < score) {
      score = penalty
      best = { format, rows: filled }
    }
  }
  return best
}
