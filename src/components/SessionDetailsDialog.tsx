import { CalendarClock, CheckCircle2, Clock3, CreditCard, Star, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { ActiveMember, Booking, DemoMember, SessionReview, Wallet } from '../types'

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' })

export function SessionDetailsDialog({ booking, member, members, wallet, reviews, onClose, onConfirm, onCancel, onReview }: {
  booking: Booking
  member: ActiveMember
  members: readonly DemoMember[]
  wallet: Wallet
  reviews: readonly SessionReview[]
  onClose: () => void
  onConfirm: (id: string) => string | null
  onCancel: (id: string) => string | null
  onReview: (bookingId: string, rating: number, comment: string) => string | null
}) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  useEffect(() => {
    setError('')
    setSubmitted(false)
  }, [booking.id, member.id])
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])
  const isStudent = booking.studentId === member.id
  const otherMemberId = isStudent ? booking.mentorId : booking.studentId
  const otherMember = members.find((item) => item.id === otherMemberId)
  const existingReview = reviews.find((review) => review.bookingId === booking.id)
  const review = existingReview
  const start = Date.parse(booking.startAt)
  const cancellable = ['Pending', 'Accepted'].includes(booking.status) || (booking.status === 'Confirmed' && Date.now() < start)

  const handleConfirm = () => {
    const failure = onConfirm(booking.id)
    if (failure) setError(failure)
    else onClose()
  }
  const handleCancel = () => {
    const failure = onCancel(booking.id)
    if (failure) setError(failure)
    else onClose()
  }
  const handleReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const failure = onReview(booking.id, rating, comment)
    if (failure) setError(failure)
    else { setError(''); setSubmitted(true) }
  }

  return <div className="profile-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="booking-dialog session-dialog" role="dialog" aria-modal="true" aria-labelledby="session-dialog-title"><button className="profile-close" aria-label="Close session details" onClick={onClose}><X size={18} /></button><p className="eyebrow">SESSION DETAILS</p><div className="session-dialog-heading"><h2 id="session-dialog-title">{booking.skillTitle}</h2><span className={`booking-status status-${booking.status.toLowerCase()}`}>{booking.status}</span></div><div className="session-dialog-person"><span className="avatar avatar-user">{(otherMember?.initials ?? (isStudent ? booking.mentorName : booking.studentName).slice(0, 2)).toUpperCase()}</span><div><small>{isStudent ? 'MENTOR' : 'STUDENT'}</small><b>{otherMember?.name ?? (isStudent ? booking.mentorName : booking.studentName)}</b><span>{otherMember?.role ?? 'SkillSwap student'}</span></div></div><div className="session-dialog-facts"><span><CalendarClock size={15} />{dateFormatter.format(new Date(booking.startAt))}</span><span><Clock3 size={15} />{booking.durationMinutes} minutes</span><span><CreditCard size={15} />{booking.credits} credits</span></div><p className="session-role-caption">You are viewing this session as the <b>{isStudent ? 'student' : 'mentor'}</b>.</p>{booking.status === 'Accepted' && isStudent && <div className="session-action-callout"><b>The mentor accepted your request.</b><span>Confirm to reserve the session and spend {booking.credits} credits. Your balance is {wallet.balance}.</span><button className="profile-done" onClick={handleConfirm} disabled={wallet.balance < booking.credits}>Confirm session · {booking.credits} credits</button>{wallet.balance < booking.credits && <small className="booking-warning">Not enough credits to confirm this session.</small>}</div>}{cancellable && <button className="cancel-session-button" onClick={handleCancel}>{booking.status === 'Confirmed' ? 'Cancel session · full refund' : 'Cancel request'}</button>}{booking.status === 'Confirmed' && <div className="session-action-callout"><CheckCircle2 size={17} /><span>Your credits are reserved. The mentor will receive them after completing the session.</span></div>}{booking.status === 'Completed' && isStudent && !review && !submitted && <form className="review-form" onSubmit={handleReview}><h3>Rate your mentor</h3><label>Star rating<select aria-label="Star rating" value={rating} onChange={(event) => setRating(Number(event.target.value))}><option value={5}>5 stars — Excellent</option><option value={4}>4 stars — Great</option><option value={3}>3 stars — Good</option><option value={2}>2 stars — Fair</option><option value={1}>1 star — Needs improvement</option></select></label><label>Your review<textarea value={comment} onChange={(event) => setComment(event.target.value)} minLength={2} maxLength={500} required placeholder="What did you learn?" /></label><button className="profile-done" type="submit"><Star size={14} /> Submit review</button></form>}{(review || submitted) && <div className="review-success"><CheckCircle2 size={16} /><span>{review ? `You rated this session ${review.rating} out of 5.` : 'Thanks — your review was saved.'}</span></div>}{error && <p className="booking-error" role="alert">{error}</p>}</section></div>
}
