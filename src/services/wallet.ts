import type {
  Wallet,
  WalletCollection,
  WalletTransaction,
  WalletTransactionDirection,
  WalletTransactionType,
} from '../types'

export const STARTING_CREDITS = 10
export const MINUTES_PER_CREDIT = 10

export type WalletErrorCode = 'INVALID_AMOUNT' | 'INSUFFICIENT_BALANCE' | 'DUPLICATE_TRANSACTION' | 'INVALID_TRANSACTION'

export class WalletError extends Error {
  public readonly code: WalletErrorCode

  constructor(code: WalletErrorCode, message: string) {
    super(message)
    this.name = 'WalletError'
    this.code = code
  }
}

export interface TransactionOptions {
  id?: string
  createdAt?: string
}

function makeTransactionId(): string {
  const randomId = globalThis.crypto?.randomUUID?.()
  return randomId ? `txn-${randomId}` : `txn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

function isPositiveWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

export function createWallet(memberId: string, options: TransactionOptions = {}): Wallet {
  const welcome: WalletTransaction = {
    id: options.id ?? makeTransactionId(),
    type: 'welcome-bonus',
    direction: 'credit',
    description: 'Welcome bonus',
    amount: STARTING_CREDITS,
    createdAt: options.createdAt ?? new Date().toISOString(),
    balanceAfter: STARTING_CREDITS,
  }
  return { memberId, balance: STARTING_CREDITS, transactions: [welcome] }
}

export function createWalletCollection(memberIds: readonly string[], at?: string): WalletCollection {
  return Object.fromEntries(memberIds.map((memberId) => [memberId, createWallet(memberId, {
    id: `welcome-${memberId}-${at ?? new Date().toISOString()}`,
    createdAt: at ?? new Date().toISOString(),
  })]))
}

export function ensureWalletsForMembers(wallets: WalletCollection, memberIds: readonly string[]): WalletCollection {
  let next: WalletCollection | undefined
  for (const memberId of memberIds) {
    if (!wallets[memberId]) {
      next ??= { ...wallets }
      next[memberId] = createWallet(memberId, { id: `welcome-${memberId}` })
    }
  }
  return next ?? wallets
}

function validateAmount(amount: number): void {
  if (!isPositiveWholeNumber(amount)) {
    throw new WalletError('INVALID_AMOUNT', 'Credit amounts must be positive whole numbers.')
  }
}

function createTransaction(
  wallet: Wallet,
  type: WalletTransactionType,
  direction: WalletTransactionDirection,
  amount: number,
  description: string,
  options: TransactionOptions = {},
): Wallet {
  if (!isWallet(wallet)) {
    throw new WalletError('INVALID_TRANSACTION', 'The current wallet data is invalid.')
  }
  validateAmount(amount)
  const id = options.id ?? makeTransactionId()
  if (wallet.transactions.some((transaction) => transaction.id === id)) {
    throw new WalletError('DUPLICATE_TRANSACTION', `Transaction ID ${id} already exists in this wallet.`)
  }
  if (!description.trim()) {
    throw new WalletError('INVALID_TRANSACTION', 'Transactions must include a description.')
  }
  const balance = direction === 'credit' ? wallet.balance + amount : wallet.balance - amount
  if (!Number.isSafeInteger(balance)) {
    throw new WalletError('INVALID_AMOUNT', 'The resulting balance exceeds the supported credit limit.')
  }
  if (balance < 0) {
    throw new WalletError('INSUFFICIENT_BALANCE', 'There are not enough credits in this wallet.')
  }
  const createdAt = options.createdAt ?? new Date().toISOString()
  if (Number.isNaN(Date.parse(createdAt))) {
    throw new WalletError('INVALID_TRANSACTION', 'Transactions must include a valid date and time.')
  }
  const transaction: WalletTransaction = { id, type, direction, description: description.trim(), amount, createdAt, balanceAfter: balance }
  return { ...wallet, balance, transactions: [transaction, ...wallet.transactions] }
}

export function addCredits(wallet: Wallet, amount: number, description = 'Credits earned', options?: TransactionOptions): Wallet {
  return createTransaction(wallet, 'credits-earned', 'credit', amount, description, options)
}

export function deductCredits(wallet: Wallet, amount: number, description = 'Credits spent', options?: TransactionOptions): Wallet {
  return createTransaction(wallet, 'credits-spent', 'debit', amount, description, options)
}

export function refundCredits(wallet: Wallet, amount: number, description = 'Credit refund', options?: TransactionOptions): Wallet {
  return createTransaction(wallet, 'refund', 'credit', amount, description, options)
}

/** Internal-only correction helper. It is deliberately not exposed in wallet UI. */
export function applyAdministrativeAdjustment(
  wallet: Wallet,
  amount: number,
  direction: WalletTransactionDirection,
  description: string,
  options?: TransactionOptions,
): Wallet {
  return createTransaction(wallet, 'administrative-adjustment', direction, amount, description, options)
}

export function getWalletTotals(wallet: Wallet): { available: number; earned: number; spent: number } {
  return {
    available: wallet.balance,
    earned: wallet.transactions.reduce((total, transaction) => total + (
      transaction.type === 'welcome-bonus' || transaction.type === 'credits-earned' ? transaction.amount : 0
    ), 0),
    spent: wallet.transactions.reduce((total, transaction) => total + (
      transaction.type === 'credits-spent' ? transaction.amount : 0
    ), 0),
  }
}

function isWalletTransaction(value: unknown): value is WalletTransaction {
  if (typeof value !== 'object' || value === null) return false
  const transaction = value as Partial<WalletTransaction>
  const knownType = transaction.type === 'welcome-bonus'
    || transaction.type === 'credits-earned'
    || transaction.type === 'credits-spent'
    || transaction.type === 'refund'
    || transaction.type === 'administrative-adjustment'
  const knownDirection = transaction.direction === 'credit' || transaction.direction === 'debit'
  const directionMatchesType = transaction.type === 'administrative-adjustment'
    || (transaction.type === 'credits-spent' ? transaction.direction === 'debit' : transaction.direction === 'credit')
  return typeof transaction.id === 'string'
    && transaction.id.length > 0
    && knownType
    && knownDirection
    && directionMatchesType
    && typeof transaction.description === 'string'
    && transaction.description.trim().length > 0
    && isPositiveWholeNumber(transaction.amount)
    && typeof transaction.createdAt === 'string'
    && !Number.isNaN(Date.parse(transaction.createdAt))
    && Number.isSafeInteger(transaction.balanceAfter)
    && Number(transaction.balanceAfter) >= 0
}

export function isWallet(value: unknown): value is Wallet {
  if (typeof value !== 'object' || value === null) return false
  const wallet = value as Partial<Wallet>
  if (typeof wallet.memberId !== 'string' || !wallet.memberId || !Number.isSafeInteger(wallet.balance) || Number(wallet.balance) < 0 || !Array.isArray(wallet.transactions)) return false
  if (!wallet.transactions.every(isWalletTransaction)) return false
  const transactions = wallet.transactions as WalletTransaction[]
  if (new Set(transactions.map((transaction) => transaction.id)).size !== transactions.length) return false
  let balance = 0
  for (const transaction of [...transactions].reverse()) {
    balance += transaction.direction === 'credit' ? transaction.amount : -transaction.amount
    if (balance < 0 || balance !== transaction.balanceAfter) return false
  }
  return balance === wallet.balance
}

export function isWalletCollection(value: unknown): value is WalletCollection {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  return Object.entries(value).every(([memberId, wallet]) => isWallet(wallet) && wallet.memberId === memberId)
}
