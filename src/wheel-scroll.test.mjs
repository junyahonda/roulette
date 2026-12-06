import assert from 'node:assert/strict'
import test from 'node:test'
import { revealWheel } from './wheel-scroll.mjs'

function scrollOptions(rect, viewport) {
  const calls = []
  revealWheel({
    getBoundingClientRect: () => rect,
    scrollIntoView: options => calls.push(options),
  }, viewport)
  return calls
}

test('an obscured wheel is revealed immediately using the visual viewport', () => {
  const viewport = { innerHeight: 700, visualViewport: { offsetTop: 40, height: 550 } }
  const expected = [{ behavior: 'instant', block: 'start' }]
  assert.deepEqual(scrollOptions({ top: -180, bottom: -63 }, viewport), expected)
  assert.deepEqual(scrollOptions({ top: 30, bottom: 147 }, viewport), expected)
  assert.deepEqual(scrollOptions({ top: 480, bottom: 597 }, viewport), expected)
  assert.deepEqual(scrollOptions({ top: 40, bottom: 157 }, viewport), [])
})

test('without a visual viewport, wheel reveal falls back to the window height', () => {
  const viewport = { innerHeight: 620 }
  assert.deepEqual(scrollOptions({ top: 0, bottom: 117 }, viewport), [])
  assert.deepEqual(scrollOptions({ top: 550, bottom: 667 }, viewport), [{ behavior: 'instant', block: 'start' }])
})
