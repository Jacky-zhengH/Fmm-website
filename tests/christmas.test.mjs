import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allowance, blankOrExample, count, example, layout, targets, width } from '../src/christmas/tree.ts'

const measure = (text, size) => count(text) * size

test('classic example has ten growing pairs and two trunk pairs', () => {
  assert.deepEqual(targets, [1,2,3,4,5,6,7,8,9,10,2,2])
  assert.deepEqual(example.map(pair => pair.map(count)), targets.map(n => [n, n]))
  const rows = blankOrExample()
  rows[0][0] = '换'
  assert.equal(blankOrExample()[0][0], '喂')
  assert.ok(blankOrExample(true).flat().every(text => text === ''))
})

test('a family emoji is one character, spaces at the edges are ignored', () => {
  assert.equal(count(' 👩‍👩‍👧‍👦 '), 1)
  assert.equal(count('下雪啦❄️'), 4)
})

test('the flexible range fits both sides of the canvas, even for the widest row', () => {
  const inputs = targets.map(n => ['雪'.repeat(allowance(n)), '嗯'])
  const pairs = layout(inputs, measure)
  assert.equal(pairs[2][0].text.length, 5)
  for (const [i, pair] of pairs.entries()) {
    pair.forEach((bubble, side) => {
      assert.equal(bubble.problem, '')
      assert.ok(bubble.width + 22 < width / 2 - 25)
      assert.ok(measure(bubble.text, bubble.size) + 52 <= bubble.width)
      if (i > 0 && i < 10) assert.ok(bubble.width >= pairs[i-1][side].width)
    })
  }
  assert.ok(pairs[10][0].width < pairs[9][0].width)
})

test('blank, overlong and extra-wide phrases cannot silently export', () => {
  const rows = blankOrExample()
  rows[0] = ['   ', '这是树尖']
  rows[1][0] = '超宽'
  const out = layout(rows, (text, size) => text === '超宽' ? 300 : measure(text, size))
  assert.match(out[0][0].problem, /填写/)
  assert.match(out[0][1].problem, /最多/)
  assert.match(out[1][0].problem, /太宽/)
  assert.equal(out[0][1].text, '这是树尖')
  assert.equal(rows[0][1], '这是树尖')
})
