import { test } from 'node:test'
import assert from 'node:assert/strict'
import { duration, motion } from '../src/gift/motion.ts'

test('gift stays closed until the bow releases, then the star appears', () => {
  assert.equal(motion(0).face, 'idle')
  assert.equal(motion(889).open, false)
  assert.equal(motion(890).open, true)
  assert.equal(motion(1069).scale, 0)
  assert.ok(motion(1400).scale > 0)
})

test('star settles on the hat and jumps with the pet', () => {
  const end = motion(duration)
  assert.equal(end.face, 'happy')
  assert.equal(end.jump, 0)
  assert.equal(end.scale, 1)
  assert.ok(end.lidX < -125 && end.lidY > 0)
  const peak = motion(3670)
  assert.ok(peak.jump > 0)
  assert.equal(peak.y + peak.jump, end.y)
  assert.deepEqual(motion(duration + 1000), end)
  for (let t = 1070; t <= duration; t += 10) {
    const { x, y, scale } = motion(t)
    assert.ok(x + 38 * scale < 208 && y - 38 * scale > 174)
  }
})
