import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readStoredValue, seedStoredValueIfMissing, writeStoredValue } from './storage.ts'
import {
  addCredits,
  applyAdministrativeAdjustment,
  createWallet,
  createWalletCollection,
  deductCredits,
  getWalletTotals,
  isWallet,
  isWalletCollection,
  refundCredits,
  WalletError,
} from './wallet.ts'
import type { WalletCollection } from '../types'

const at = '2026-12-15T12:00:00.000Z'

function baseWallet() {
  return createWallet('alex', { id: 'welcome-alex', createdAt: at })
}

function withLocalStorage<T>(initial: Record<string, string>, run: (stored: Map<string, string>) => T): T {
  const originalWindow = globalThis.window
  const stored = new Map(Object.entries(initial))
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => { stored.set(key, String(value)) },
    } } as unknown as Window,
  })
  try {
    return run(stored)
  } finally {
    if (originalWindow === undefined) delete (globalThis as { window?: Window }).window
    else Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow })
  }
}

test('new wallets start with 10 credits and a welcome bonus transaction', () => {
  const wallet = baseWallet()
  assert.equal(wallet.balance, 10)
  assert.equal(wallet.transactions.length, 1)
  assert.equal(wallet.transactions[0].type, 'welcome-bonus')
  assert.equal(wallet.transactions[0].amount, 10)
  assert.equal(wallet.transactions[0].balanceAfter, 10)
})

test('wallet data is retrieved unchanged after a simulated refresh', () => {
  withLocalStorage({}, (stored) => {
    const wallets: WalletCollection = { alex: addCredits(baseWallet(), 6, 'Peer teaching', { id: 'earned-1', createdAt: at }) }
    assert.equal(writeStoredValue('wallets', wallets), true)
    const afterReload = readStoredValue('wallets', createWalletCollection(['alex'], at), isWalletCollection)
    assert.deepEqual(afterReload, wallets)
    assert.equal(afterReload.alex.balance, 16)
    seedStoredValueIfMissing('wallets', createWalletCollection(['alex'], at))
    assert.deepEqual(JSON.parse(stored.get('wallets') ?? '{}'), wallets)
  })
})

test('valid credits can be added and deducted with running balances', () => {
  const earned = addCredits(baseWallet(), 6, 'Teaching a design skill', { id: 'earned-1', createdAt: at })
  const spent = deductCredits(earned, 3, 'Learning session', { id: 'spent-1', createdAt: at })
  assert.equal(earned.balance, 16)
  assert.equal(spent.balance, 13)
  assert.deepEqual(spent.transactions.map((transaction) => transaction.balanceAfter), [13, 16, 10])
  assert.ok(isWallet(spent))
})

test('insufficient balance is rejected without changing the wallet', () => {
  const wallet = baseWallet()
  assert.throws(() => deductCredits(wallet, 11, 'Too many credits'), (error: unknown) => error instanceof WalletError && error.code === 'INSUFFICIENT_BALANCE')
  assert.equal(wallet.balance, 10)
  assert.equal(wallet.transactions.length, 1)
})

test('negative, fractional, zero, and non-finite credit amounts are rejected', () => {
  for (const amount of [-1, 1.5, 0, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => addCredits(baseWallet(), amount, 'Invalid credit amount'), (error: unknown) => error instanceof WalletError && error.code === 'INVALID_AMOUNT')
  }
})

test('an amount that would exceed the safe balance range is rejected', () => {
  assert.throws(() => addCredits(baseWallet(), Number.MAX_SAFE_INTEGER, 'Too many credits'), (error: unknown) => error instanceof WalletError && error.code === 'INVALID_AMOUNT')
})

test('duplicate transaction IDs are rejected', () => {
  const wallet = baseWallet()
  assert.throws(() => addCredits(wallet, 1, 'Duplicate', { id: 'welcome-alex', createdAt: at }), (error: unknown) => error instanceof WalletError && error.code === 'DUPLICATE_TRANSACTION')
})

test('welcome bonus, earned, spent, and refund totals are calculated consistently', () => {
  let wallet = addCredits(baseWallet(), 9, 'Teaching session', { id: 'earned-1', createdAt: at })
  wallet = deductCredits(wallet, 3, 'Learning time', { id: 'spent-1', createdAt: at })
  wallet = refundCredits(wallet, 3, 'Session refund', { id: 'refund-1', createdAt: at })
  assert.deepEqual(getWalletTotals(wallet), { available: 19, earned: 19, spent: 3 })
  assert.equal(wallet.transactions.length, 4)
  assert.ok(isWallet(wallet))
})

test('administrative adjustments are recorded as internal credit or debit entries', () => {
  const increased = applyAdministrativeAdjustment(baseWallet(), 2, 'credit', 'Internal correction', { id: 'admin-in', createdAt: at })
  const decreased = applyAdministrativeAdjustment(increased, 1, 'debit', 'Internal correction', { id: 'admin-out', createdAt: at })
  assert.equal(decreased.balance, 11)
  assert.equal(decreased.transactions[0].type, 'administrative-adjustment')
  assert.ok(isWallet(decreased))
})

test('corrupted wallet storage falls back safely and is not overwritten during initialization', () => {
  withLocalStorage({ wallets: '{bad-json' }, (stored) => {
    const fallback = createWalletCollection(['alex'], at)
    const walletData = readStoredValue('wallets', fallback, isWalletCollection)
    assert.deepEqual(walletData, fallback)
    seedStoredValueIfMissing('wallets', fallback)
    assert.equal(stored.get('wallets'), '{bad-json')
  })
})

test('each member gets a separate 10-credit wallet in a new wallet collection', () => {
  const wallets = createWalletCollection(['alex', 'maya', 'jordan'], at)
  assert.deepEqual(Object.values(wallets).map((wallet) => wallet.balance), [10, 10, 10])
  assert.equal(new Set(Object.values(wallets).flatMap((wallet) => wallet.transactions.map((transaction) => transaction.id))).size, 3)
  assert.ok(isWalletCollection(wallets))
})
