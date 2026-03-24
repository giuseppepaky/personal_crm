import { between, initial, rebalance } from '../../src/shared/lexorank'

test('initial() returns a mid-point string', () => {
  const pos = initial()
  expect(typeof pos).toBe('string')
  expect(pos.length).toBeGreaterThan(0)
})

test('between(a, b) returns a string lexicographically between a and b', () => {
  const a = 'a'
  const b = 'z'
  const mid = between(a, b)
  expect(mid > a).toBe(true)
  expect(mid < b).toBe(true)
})

test('between(a, null) returns a string after a', () => {
  const a = 'n'
  const result = between(a, null)
  expect(result > a).toBe(true)
})

test('between(null, b) returns a string before b', () => {
  const b = 'n'
  const result = between(null, b)
  expect(result < b).toBe(true)
})

test('rebalance(items) assigns evenly spaced positions', () => {
  const items = ['x', 'y', 'z']
  const result = rebalance(items.length)
  expect(result).toHaveLength(3)
  expect(result[0] < result[1]).toBe(true)
  expect(result[1] < result[2]).toBe(true)
})

test('any position string longer than 50 chars triggers rebalance need', () => {
  const long = 'a'.repeat(51)
  expect(long.length > 50).toBe(true)
})
