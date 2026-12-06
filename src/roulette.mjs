export const STARTING_BALANCE = 1000
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
export const NUMBERS = Array.from({ length: 37 }, (_, n) => n)
const red = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])

export function colorOf(number) {
  return number === 0 ? 'green' : red.has(number) ? 'red' : 'black'
}

export function spinDate(timestamp) {
  if (typeof timestamp !== 'number') return null
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? null : date
}

const range = (start, end) => NUMBERS.slice(start, end + 1)
const bet = (id, label, numbers, odds) => ({ id, label, numbers, odds })
export const STRAIGHTS = NUMBERS.map(number => bet(`number-${number}`, String(number), [number], 35))
export const COLUMNS = [1, 2, 3].map(column => bet(`column-${column}`, '2:1', range(1, 36).filter(n => (n - column) % 3 === 0), 2))
export const DOZENS = ['1st 12', '2nd 12', '3rd 12'].map((label, i) => bet(`dozen-${i + 1}`, label, range(1 + i * 12, 12 + i * 12), 2))
export const OUTSIDE = [
  bet('low', '1–18', range(1, 18), 1),
  bet('even', 'Even', range(1, 36).filter(n => n % 2 === 0), 1),
  bet('red', 'Red', NUMBERS.filter(n => colorOf(n) === 'red'), 1),
  bet('black', 'Black', NUMBERS.filter(n => colorOf(n) === 'black'), 1),
  bet('odd', 'Odd', range(1, 36).filter(n => n % 2 === 1), 1),
  bet('high', '19–36', range(19, 36), 1),
]
const betsById = new Map([...STRAIGHTS, ...COLUMNS, ...DOZENS, ...OUTSIDE].map(item => [item.id, item]))

export function drawNumber(random = globalThis.crypto) {
  const sample = new Uint32Array(1)
  const limit = 2 ** 32 - (2 ** 32 % NUMBERS.length)
  do {
    random.getRandomValues(sample)
  } while (sample[0] >= limit)
  return sample[0] % NUMBERS.length
}

export function settle(bets, number) {
  let stake = 0
  let returned = 0
  for (const { id, amount } of bets) {
    const { numbers, odds } = betsById.get(id)
    stake += amount
    if (numbers.includes(number)) returned += amount * (odds + 1)
  }
  return { stake, returned, net: returned - stake }
}

export function summarize(spins) {
  const frequency = NUMBERS.map(() => 0)
  const colors = { red: 0, black: 0, green: 0 }
  const parity = { odd: 0, even: 0 }
  for (const { number } of spins) {
    frequency[number]++
    colors[colorOf(number)]++
    if (number !== 0) parity[number % 2 ? 'odd' : 'even']++
  }
  const rank = (a, b) => frequency[b] - frequency[a] || a - b
  return {
    frequency,
    colors,
    parity,
    hot: NUMBERS.filter(n => frequency[n] > 0).sort(rank).slice(0, 3),
    cold: spins.length ? [...NUMBERS].sort((a, b) => frequency[a] - frequency[b] || a - b).slice(0, 3) : [],
  }
}
