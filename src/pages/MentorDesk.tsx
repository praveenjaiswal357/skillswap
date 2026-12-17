import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, Check, CheckCircle2, Clock3, Lightbulb, Sparkles, Star, Users } from 'lucide-react'
import { SessionDetailsDialog } from '../components/SessionDetailsDialog'
import { mentorById } from '../data/mentors'
import type { ActiveMember, Booking, DemoMember, SessionReview, Wallet } from '../types'
import { averageMentorRating } from '../services/bookings'

export function MentorDesk({ member, bookings, wallet, members, reviews, onAccept, onReject, onComplete, onConfirm, onCancel, onReview }: {
  member: ActiveMember
  bookings: Booking[]
  wallet: Wallet
  members: readonly DemoMember[]
  reviews: SessionReview[]
  onAccept: (id: string) => string | null
  onReject: (id: string) => string | null
  onComplete: (id: string) => string | null
  onConfirm: (id: string) => string | null
  onCancel: (id: string) => string | null
  onReview: (bookingId: string, rating: number, comment: string) => string | null
}) {
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  useEffect(() => { setActionError('') }, [member.id])
  const incoming = bookings.filter((booking) => booking.mentorId === member.id && booking.status === 'Pending')
  const awaitingStudent = bookings.filter((booking) => booking.mentorId === member.id && booking.status === 'Accepted')
  const scheduled = bookings.filter((booking) => booking.mentorId === member.id && booking.status === 'Confirmed').sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))
  const completed = bookings.filter((booking) => booking.mentorId === member.id && booking.status === 'Completed').sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt))
  const mentorReviews = reviews.filter((review) => review.mentorId === member.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const earned = wallet.transactions.filter((transaction) => transaction.type === 'credits-earned' && transaction.description.startsWith('Teaching reward:')).reduce((sum, transaction) => sum + transaction.amount, 0)
  const rating = averageMentorRating(reviews, member.id) ?? mentorById[member.id]?.rating ?? 0
  const act = (action: (id: string) => string | null, id: string) => setActionError(action(id) ?? '')
  const now = Date.now()
  const activeBooking = activeBookingId ? bookings.find((booking) => booking.id === activeBookingId && booking.mentorId === member.id) ?? null : null

  return <main className="content module-content mentor-page"><section className="page-intro"><div><p className="eyebrow">SHARE WHAT YOU KNOW</p><h1>Mentor Desk</h1><p className="welcome-sub">Manage student requests and the sessions you teach.</p></div><span className="intro-icon mentor-intro-icon"><Lightbulb size={20} /></span></section>
    <section className="mentor-banner"><div className="mentor-banner-icon"><Sparkles size={22} /></div><div><span className="wallet-kicker">YOUR KNOWLEDGE HAS VALUE</span><h2>Teach an hour. Help someone grow.</h2><p>Credits are rewarded after you mark a confirmed session completed. Each 10 minutes is one credit.</p></div></section>
    <section className="mentor-metrics"><article className="module-card"><span className="module-stat-icon earned-icon"><BookOpen size={18} /></span><div><small>TEACHING REWARDS</small><b>{earned} credits earned</b><span>Transferred after completed sessions</span></div></article><article className="module-card"><span className="module-stat-icon spent-icon"><Star size={18} /></span><div><small>MENTOR RATING</small><b>{rating ? `${rating.toFixed(1)} / 5` : 'No ratings yet'}</b><span>{mentorReviews.length} {mentorReviews.length === 1 ? 'student review' : 'student reviews'}</span></div></article></section>
    {actionError && <p className="booking-error mentor-action-error" role="alert">{actionError}</p>}
    <section className="mentor-section module-card"><div className="panel-heading"><div><p className="eyebrow section-eyebrow">REVIEW AND RESPOND</p><h2>Incoming booking requests</h2></div><span className="mentor-count">{incoming.length}</span></div>{incoming.length ? <div className="mentor-booking-list">{incoming.map((booking) => { const student = members.find((person) => person.id === booking.studentId); return <article className="mentor-booking-row" key={booking.id}><div className="session-row-icon"><Users size={17} /></div><div className="mentor-booking-info"><b>{booking.skillTitle}</b><span>{student?.name ?? booking.studentName} · {student?.role ?? 'Student'}</span><small><Clock3 size={13} />{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(booking.startAt))} · {booking.durationMinutes} min · {booking.credits} credits</small></div><button className="session-details-button" onClick={() => setActiveBookingId(booking.id)}>Student details</button><button className="mentor-accept-button" onClick={() => act(onAccept, booking.id)}>Accept</button><button className="mentor-reject-button" onClick={() => act(onReject, booking.id)}>Reject</button></article> })}</div> : <div className="mentor-empty"><span><Users size={17} /></span><div><b>No incoming requests</b><p>New session requests for your skills will appear here.</p></div></div>}</section>
    {awaitingStudent.length > 0 && <section className="mentor-section module-card"><div className="panel-heading"><div><p className="eyebrow section-eyebrow">REQUEST ACCEPTED</p><h2>Awaiting student confirmation</h2></div><span className="mentor-count">{awaitingStudent.length}</span></div>{awaitingStudent.map((booking) => <article className="mentor-compact-row" key={booking.id}><span>{booking.skillTitle} · {booking.studentName}</span><span>Credits are reserved after student confirmation.</span></article>)}</section>}
    <section className="mentor-section module-card"><div className="panel-heading"><div><p className="eyebrow section-eyebrow">ON YOUR CALENDAR</p><h2>Scheduled teaching sessions</h2></div><span className="mentor-count">{scheduled.length}</span></div>{scheduled.length ? <div className="mentor-booking-list">{scheduled.map((booking) => { const eligible = now >= Date.parse(booking.startAt) + booking.durationMinutes * 60_000; return <article className="mentor-booking-row" key={booking.id}><div className="session-row-icon scheduled-icon"><Clock3 size={17} /></div><div className="mentor-booking-info"><b>{booking.skillTitle}</b><span>Student: {booking.studentName}</span><small>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(booking.startAt))} · {booking.durationMinutes} minutes · {booking.credits} credits</small></div><button className="session-details-button" onClick={() => setActiveBookingId(booking.id)}>Details</button><button className="complete-session-button" disabled={!eligible} onClick={() => act(onComplete, booking.id)}>{eligible ? <><Check size={14} /> Mark completed</> : 'Not finished yet'}</button></article> })}</div> : <div className="mentor-empty"><span><Clock3 size={17} /></span><div><b>No confirmed sessions</b><p>Once a student confirms an accepted request, it will show up here.</p></div></div>}</section>
    <section className="mentor-section module-card"><div className="panel-heading"><div><p className="eyebrow section-eyebrow">COMPLETED TEACHING</p><h2>Teaching history</h2></div><span className="mentor-count">{completed.length}</span></div>{completed.length ? completed.map((booking) => <article className="mentor-compact-row" key={booking.id}><span><CheckCircle2 size={14} />{booking.skillTitle} · {booking.studentName}</span><b>+{booking.credits} credits</b></article>) : <div className="mentor-empty"><span><BookOpen size={17} /></span><div><b>No completed sessions yet</b><p>Completed teaching sessions and their rewards will be kept here.</p></div></div>}</section>
    <section className="mentor-section module-card"><div className="panel-heading"><div><p className="eyebrow section-eyebrow">KIND WORDS FROM STUDENTS</p><h2>Ratings and reviews</h2></div><span className="mentor-count">{mentorReviews.length}</span></div>{mentorReviews.length ? mentorReviews.map((review) => <article className="mentor-review-row" key={review.id}><div><b>{review.studentName}</b><span>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)} · {review.rating}/5</span></div><p>{review.comment}</p></article>) : <div className="mentor-empty"><span><Star size={17} /></span><div><b>No reviews yet</b><p>Students can leave one review after a session is completed.</p></div></div>}</section>
    <section className="mentor-tip"><span><Lightbulb size={17} /></span><div><b>Local demo note</b><p>Booking and credit updates are stored in this browser. A backend must enforce availability across different devices and users.</p></div><ArrowRight size={16} /></section>
    {activeBooking && <SessionDetailsDialog booking={activeBooking} member={member} members={members} wallet={wallet} reviews={reviews} onClose={() => setActiveBookingId(null)} onConfirm={onConfirm} onCancel={onCancel} onReview={onReview} />}
  </main>
}
