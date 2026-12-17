import { useMemo, useState } from 'react'
import { CalendarDays, CalendarPlus, Clock3, Video } from 'lucide-react'
import { SessionDetailsDialog } from '../components/SessionDetailsDialog'
import type { ActiveMember, Booking, DemoMember, SessionReview, Wallet } from '../types'
import { filterMemberBookings } from '../services/bookings'

type SessionFilter = 'All' | 'Upcoming' | 'Pending' | 'Completed' | 'Cancelled'
const filters: SessionFilter[] = ['All', 'Upcoming', 'Pending', 'Completed', 'Cancelled']

export function MySessions({ member, bookings, wallet, members, reviews, onConfirm, onCancel, onReview }: {
  member: ActiveMember
  bookings: Booking[]
  wallet: Wallet
  members: readonly DemoMember[]
  reviews: SessionReview[]
  onConfirm: (id: string) => string | null
  onCancel: (id: string) => string | null
  onReview: (bookingId: string, rating: number, comment: string) => string | null
}) {
  const [filter, setFilter] = useState<SessionFilter>('All')
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null)
  const mine = useMemo(() => filterMemberBookings(bookings, member.id, 'All').sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt)), [bookings, member.id])
  const shown = useMemo(() => filterMemberBookings(bookings, member.id, filter).sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt)), [bookings, member.id, filter])
  const activeBooking = activeBookingId ? mine.find((booking) => booking.id === activeBookingId) ?? null : null

  return <main className="content module-content sessions-page"><section className="page-intro"><div><p className="eyebrow">MAKE ROOM TO LEARN</p><h1>My Sessions</h1><p className="welcome-sub">Keep track of learning time you’ve requested and shared.</p></div><span className="intro-icon sessions-intro-icon"><CalendarDays size={20} /></span></section>
    <section className="session-summary"><div><small>YOUR SESSIONS</small><b>{mine.length} total</b></div><span className="summary-divider" /><div><small>UP NEXT</small><b>{filterMemberBookings(bookings, member.id, 'Upcoming').length} sessions</b></div><span className="summary-note"><Clock3 size={15} /> 1 credit = 10 minutes</span></section>
    <section className="sessions-list"><div className="list-heading"><div><p className="eyebrow section-eyebrow">LEARNING TOGETHER</p><h2>Your session activity</h2></div></div><div className="session-filter-tabs" aria-label="Filter sessions">{filters.map((item) => <button key={item} className={filter === item ? 'active' : ''} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}<span>{filterMemberBookings(bookings, member.id, item).length}</span></button>)}</div>
      {shown.length ? <div className="session-cards-list">{shown.map((booking) => { const isStudent = booking.studentId === member.id; const counterpart = members.find((person) => person.id === (isStudent ? booking.mentorId : booking.studentId)); return <article className="session-card" key={booking.id}><div className="session-date"><b>{new Date(booking.startAt).getDate()}</b><span>{new Intl.DateTimeFormat(undefined, { month: 'short' }).format(new Date(booking.startAt)).toUpperCase()}</span></div><div className="session-details"><span className="session-type">{isStudent ? 'Learning from' : 'Teaching'} · {counterpart?.name ?? (isStudent ? booking.mentorName : booking.studentName)}</span><h3>{booking.skillTitle}</h3><div className="session-meta"><span><Clock3 size={14} />{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(booking.startAt))}</span><span><CalendarPlus size={14} />{booking.durationMinutes} min · {booking.credits} credits</span></div></div><span className={`booking-status status-${booking.status.toLowerCase()}`}>{booking.status}</span><button className="session-details-button" onClick={() => setActiveBookingId(booking.id)}>Details</button></article> })}</div> : <div className="session-empty"><span><CalendarDays size={19} /></span><h3>{filter === 'All' ? 'No sessions yet' : `No ${filter.toLowerCase()} sessions`}</h3><p>{filter === 'All' ? 'When you request or teach a skill, your sessions will appear here.' : 'There are no sessions in this group right now.'}</p></div>}</section>
    <section className="session-note"><span><Video size={16} /></span><p><b>Session status</b> — accepted requests need student confirmation before credits are reserved. Confirmed sessions can be cancelled before their start time for a full refund.</p></section>
    {activeBooking && <SessionDetailsDialog booking={activeBooking} member={member} members={members} wallet={wallet} reviews={reviews} onClose={() => setActiveBookingId(null)} onConfirm={onConfirm} onCancel={onCancel} onReview={onReview} />}
  </main>
}
