import { test } from 'node:test'
import assert from 'node:assert/strict'
import { count, layout, allowance } from '../src/christmas/tree.ts'
import { formats, groups, parseDialogue, recommend, transfer } from '../src/christmas/formats.ts'

const measure = (text, size) => count(text) * size

test('all twelve examples match their side-specific targets and export at both width limits', () => {
  assert.equal(groups.length, 4)
  groups.forEach((_, g) => assert.equal(formats.filter(f => f.group === g).length, 3))
  for (const f of formats) {
    assert.deepEqual(f.lines.map(row => row.map(count)), f.pairs, f.name)
    assert.deepEqual(f.pairs.slice(-2), [[2,2], [2,2]])
    for (const scale of [.92, 1.08]) {
      const full = f.pairs.map(pair => pair.map(n => '雪'.repeat(allowance(n))))
      for (const b of layout(full, measure, f.pairs, scale).flat()) {
        assert.equal(b.problem, '', f.name)
        assert.ok(b.width <= 480 && measure(b.text, b.size) <= b.width - 52)
      }
    }
  }
})

test('switching keeps the trunk, blocks dropped text and preserves unsupported phrases', () => {
  const [large, small] = formats
  assert.equal(transfer(large.lines, small), null)
  const grown = transfer(small.lines, large)
  assert.deepEqual(grown.slice(-2), small.lines.slice(-2))
  assert.deepEqual(transfer(grown, small), small.lines)
  grown[0][0] = '外面下雪啦'
  const moved = transfer(grown, small)
  assert.equal(moved[0][0], '外面下雪啦')
  assert.ok(layout(moved, measure, small.pairs)[0][0].problem)
  assert.equal(small.lines[0][0], '嘘')
})

test('bulk input recognizes pairs and alternating lines without swallowing unmatched text', () => {
  const rows = [['Hi', '在'], ['下雪啦', '❄️']]
  for (const source of ['Hi｜在\n下雪啦|❄️', 'Hi\n在\n\n下雪啦\n❄️', 'Hi\t在\n下雪啦\t❄️']) {
    assert.deepEqual(parseDialogue(source).rows, rows)
  }
  for (const source of ['', 'a\nb\nc', 'a｜', 'a｜b｜c', 'a|b\nc']) assert.ok(parseDialogue(source).error)
})

test('automatic choice honors measured width, order and maximum capacity', () => {
  for (const f of formats) {
    const match = recommend(f.lines, measure, 1)
    assert.equal(match.format.name, f.name)
    assert.deepEqual(match.rows, f.lines)
  }
  assert.equal(recommend(Array(13).fill(['嗨', '嘿']), measure, 1), undefined)
  const single = recommend([['喂', '嗯']], (s, n) => s === '喂' ? 115 : measure(s, n), 1)
  assert.ok(single.format.pairs[0][0] > 1)
  assert.deepEqual(single.rows[0], ['喂','嗯'])
  assert.deepEqual(single.rows[1], ['', ''])
})
