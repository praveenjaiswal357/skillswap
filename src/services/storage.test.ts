import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isStudentIdentity,
  isStringArray,
  readStoredValue,
  seedStoredValueIfMissing,
  writeStoredValue,
  writeStoredBatch,
} from './storage.ts'
import { studentIdentity } from '../data/students.ts'

function withStorage<T>(entries: Record<string, string>, run: (values: Map<string, string>) => T): T {
  const originalWindow = globalThis.window
  const values = new Map(Object.entries(entries))
  const localStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)) },
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage } as unknown as Window,
  })
  try {
    return run(values)
  } finally {
    if (originalWindow === undefined) delete (globalThis as { window?: Window }).window
    else Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow })
  }
}

test('missing values use defaults and seed only the missing key', () => {
  withStorage({}, (values) => {
    const initial = ['maya']
    assert.deepEqual(readStoredValue('saved', [], isStringArray), [])
    seedStoredValueIfMissing('saved', initial)
    assert.equal(values.get('saved'), '["maya"]')
    assert.deepEqual(readStoredValue('saved', [], isStringArray), initial)
  })
})

test('writes can be read back, and seeding preserves existing user data', () => {
  withStorage({ member: '"jordan"' }, (values) => {
    assert.equal(readStoredValue('member', 'alex', (value): value is string => typeof value === 'string'), 'jordan')
    seedStoredValueIfMissing('member', 'alex')
    assert.equal(values.get('member'), '"jordan"')
    assert.equal(writeStoredValue('member', 'maya'), true)
    assert.equal(readStoredValue('member', 'alex', (value): value is string => typeof value === 'string'), 'maya')
  })
})

test('malformed JSON and invalid schemas fall back without overwriting stored bytes', () => {
  withStorage({ broken: '{not-json', saved: '[1,2]', identity: '{"name":"Alex","rollNumber":"bad"}' }, (values) => {
    assert.deepEqual(readStoredValue('broken', ['safe']), ['safe'])
    assert.deepEqual(readStoredValue('saved', ['safe'], isStringArray), ['safe'])
    assert.deepEqual(readStoredValue('identity', { rollNumber: '2601030055' }, isStudentIdentity), { rollNumber: '2601030055' })
    seedStoredValueIfMissing('broken', ['default'])
    seedStoredValueIfMissing('saved', ['default'])
    assert.equal(values.get('broken'), '{not-json')
    assert.equal(values.get('saved'), '[1,2]')
  })
})

test('storage exceptions are handled safely', () => {
  const originalWindow = globalThis.window
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } } } as unknown as Window,
  })
  try {
    assert.equal(readStoredValue('key', 'fallback'), 'fallback')
    assert.equal(writeStoredValue('key', 'value'), false)
    assert.doesNotThrow(() => seedStoredValueIfMissing('key', 'value'))
  } finally {
    if (originalWindow === undefined) delete (globalThis as { window?: Window }).window
    else Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow })
  }
})

test('student roll number is the required reusable identity and validates safely', () => {
  assert.equal(studentIdentity.rollNumber, '2601030055')
  assert.equal(isStudentIdentity(studentIdentity), true)
  assert.equal(isStudentIdentity({ rollNumber: '123' }), false)
})

test('related localStorage values write together and roll back when a write fails', () => {
  const originalWindow = globalThis.window
  const values = new Map([['bookings', '["old-booking"]'], ['wallets', '{"alex":"old-wallet"}']])
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (key === 'wallets' && value === '{"alex":"new-wallet"}') throw new Error('quota exceeded')
        values.set(key, value)
      },
      removeItem: (key: string) => { values.delete(key) },
    } } as unknown as Window,
  })
  try {
    assert.equal(writeStoredBatch([['bookings', ['new-booking']], ['wallets', { alex: 'new-wallet' }]]), false)
    assert.equal(values.get('bookings'), '["old-booking"]')
    assert.equal(values.get('wallets'), '{"alex":"old-wallet"}')
    assert.equal(writeStoredBatch([['bookings', ['saved']], ['wallets', { maya: 10 }]]), true)
    assert.equal(values.get('bookings'), '["saved"]')
    assert.equal(values.get('wallets'), '{"maya":10}')
  } finally {
    if (originalWindow === undefined) delete (globalThis as { window?: Window }).window
    else Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow })
  }
})
