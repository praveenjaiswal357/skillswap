import { ArrowDownLeft, ArrowUpRight, Clock3, Coins, Info, ShieldCheck, Sparkles, Wallet as WalletIcon } from 'lucide-react'
import { getWalletTotals } from '../services/wallet'
import type { Wallet, WalletTransaction, WalletTransactionType } from '../types'

const transactionLabels: Record<WalletTransactionType, string> = {
  'welcome-bonus': 'Welcome bonus',
  'credits-earned': 'Credits earned',
  'credits-spent': 'Credits spent',
  refund: 'Refund',
  'administrative-adjustment': 'Administrative adjustment',
}

function transactionDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function TransactionRow({ transaction }: { transaction: WalletTransaction }) {
  const isCredit = transaction.direction === 'credit'
  return <article className="transaction-row"><span className={`transaction-icon ${isCredit ? 'transaction-in' : 'transaction-out'}`}>{isCredit ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span><div className="transaction-main"><div className="transaction-title-line"><b>{transaction.description}</b><span className={`transaction-type ${isCredit ? 'earned-type' : 'spent-type'}`}>{transactionLabels[transaction.type]}</span></div><small>{transactionDate(transaction.createdAt)}</small><code>ID: {transaction.id}</code></div><div className="transaction-result"><b className={isCredit ? 'amount-in' : 'amount-out'}>{isCredit ? '+' : '−'}{transaction.amount} <small>credits</small></b><span>Balance after: {transaction.balanceAfter}</span></div></article>
}

export function WalletPage({ wallet }: { wallet: Wallet }) {
  const totals = getWalletTotals(wallet)
  return <main className="content module-content wallet-page"><section className="page-intro"><div><p className="eyebrow">YOUR TIME, YOUR CURRENCY</p><h1>Wallet</h1><p className="welcome-sub">Track the learning time you can share and spend.</p></div><span className="intro-icon wallet-intro-icon"><WalletIcon size={20} /></span></section>
    <section className="wallet-hero"><div className="wallet-hero-copy"><span className="wallet-kicker"><Sparkles size={14} /> AVAILABLE TO LEARN</span><div className="wallet-amount">{totals.available}<span>credits</span></div><p>Credits represent time shared between students. They have no real-money value.</p></div><div className="wallet-symbol"><Coins size={62} strokeWidth={1.1} /></div></section>
    <section className="wallet-stats"><article className="module-card"><span className="module-stat-icon earned-icon"><ArrowDownLeft size={18} /></span><div><small>TOTAL CREDITS EARNED</small><b>{totals.earned} credits</b><span>Includes your welcome bonus</span></div></article><article className="module-card"><span className="module-stat-icon spent-icon"><ArrowUpRight size={18} /></span><div><small>TOTAL CREDITS SPENT</small><b>{totals.spent} credits</b><span>Used toward learning</span></div></article><article className="module-card"><span className="module-stat-icon time-icon"><Clock3 size={18} /></span><div><small>TIME EXCHANGE</small><b>1 credit = 10 min</b><span>Whole credits only</span></div></article></section>
    <section className="credit-guide"><div><span className="guide-icon"><Info size={17} /></span><div><b>Simple time exchange</b><p>Credits are for learning time only, not money.</p></div></div><div className="conversion-list"><span><b>30 min</b><i>=</i><strong>3 credits</strong></span><span><b>60 min</b><i>=</i><strong>6 credits</strong></span><span><b>90 min</b><i>=</i><strong>9 credits</strong></span></div></section>
    <section className="activity-card transaction-history"><div className="panel-heading"><div><p className="eyebrow section-eyebrow">YOUR WALLET</p><h2>Recent transactions</h2></div><span className="wallet-protected"><ShieldCheck size={14} /> Wallet managed safely</span></div>{wallet.transactions.length ? <div className="transaction-list">{wallet.transactions.slice(0, 10).map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />)}</div> : <div className="activity-empty"><span><Info size={18} /></span><div><b>No transactions yet</b><p>Your credit history will appear here.</p></div></div>}</section>
  </main>
}
