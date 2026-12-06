import assert from 'node:assert/strict'
import test from 'node:test'
import { colorOf, drawNumber, NUMBERS, settle, summarize, WHEEL } from './roulette.mjs'

test('the European wheel has one of each number and 18 pockets per nonzero color', () => {
  assert.deepEqual([...WHEEL].sort((a, b) => a - b), NUMBERS)
  assert.equal(colorOf(0), 'green')
  assert.equal(NUMBERS.filter(n => colorOf(n) === 'red').length, 18)
  assert.equal(NUMBERS.filter(n => colorOf(n) === 'black').length, 18)
})

test('straight, dozen, column, and outside wins return the stake plus the proper profit', () => {
  const wager = (id, amount = 10) => ({ id, amount })
  assert.deepEqual(settle([wager('number-0')], 0), { stake: 10, returned: 360, net: 350 })
  assert.deepEqual(settle([wager('dozen-2'), wager('column-2'), wager('even'), wager('low'), wager('red')], 14),
    { stake: 50, returned: 120, net: 70 })
  assert.deepEqual(settle([wager('odd'), wager('black'), wager('high')], 35), { stake: 30, returned: 60, net: 30 })
  assert.deepEqual(settle([wager('number-1'), wager('red'), wager('black'), wager('even'), wager('low'), wager('dozen-1'), wager('column-3')], 0),
    { stake: 70, returned: 0, net: -70 })
})

test('random draws reject values that would skew the distribution', () => {
  const inputs = [2 ** 32 - 1, 73]
  assert.equal(drawNumber({ getRandomValues(sample) { sample[0] = inputs.shift() } }), 36)
  assert.deepEqual(inputs, [])
})

test('history tallies all 37 pockets with zero excluded from parity', () => {
  const stats = summarize([0, 1, 1, 2, 3].map(number => ({ number })))
  assert.deepEqual(stats.colors, { red: 3, black: 1, green: 1 })
  assert.deepEqual(stats.parity, { odd: 3, even: 1 })
  assert.deepEqual(stats.hot, [1, 0, 2])
  assert.deepEqual(stats.cold, [4, 5, 6])
  assert.equal(stats.frequency.length, 37)
  assert.equal(stats.frequency[0], 1)
  assert.deepEqual(summarize([]).cold, [])
})
