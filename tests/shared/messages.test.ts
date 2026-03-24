import { MSG } from '../../src/shared/messages'

test('MSG constants are unique strings', () => {
  const values = Object.values(MSG)
  const unique = new Set(values)
  expect(unique.size).toBe(values.length)
})

test('all MSG values are non-empty strings', () => {
  Object.values(MSG).forEach(v => {
    expect(typeof v).toBe('string')
    expect(v.length).toBeGreaterThan(0)
  })
})
