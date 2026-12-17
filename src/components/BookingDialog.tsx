import { CalendarClock, Clock3, CreditCard, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { ActiveMember, MentorProfile, SkillOffer } from '../types'
import { creditsForDuration } from '../services/bookings'

function formatLocalDateTime(value: Date) {
  const offset = value.getTimezoneOffset() * 60_000
  return new Date(value.getTime() - offset).toISOString().slice(0, 16)
}

function initialLocalTime() {
  const value = new Date(Date.now() + 24 * 60 * 60 * 1000)
  value.setMinutes(0, 0, 0)
  value.setMinutes(value.getMinutes() + 30)
  return formatLocalDateTime(value)
}

function minimumLocalTime() {
  return formatLocalDateTime(new Date(Date.now() + 60_000))
}

export function BookingDialog({ offer, mentor, member, onClose, onCreate }: {
  offer: SkillOffer
  mentor: MentorProfile
  member: ActiveMember
  onClose: () => void
  onCreate: (startAt: string, durationMinutes: number) => string | null
}) {
  const [startAt, setStartAt] = useState(initialLocalTime)
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(false)
  const credits = creditsForDuration(durationMinutes)

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const failure = onCreate(startAt, durationMinutes)
    if (failure) setError(failure)
    else { setError(''); setCreated(true) }
  }

  return <div className="profile-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="booking-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-title"><button className="profile-close" aria-label="Close booking form" onClick={onClose}><X size={18} /></button>{created ? <div className="booking-success"><span className="booking-success-mark">✓</span><p className="eyebrow">REQUEST SENT</p><h2 id="booking-title">Your session request is on its way</h2><p>{mentor.name} can review it in their Mentor Desk. Credits are only deducted after the mentor accepts and you confirm.</p><button className="profile-done" onClick={onClose}>Done</button></div> : <><p className="eyebrow">REQUEST A LEARNING SESSION</p><h2 id="booking-title">Book {offer.title}</h2><p className="booking-subtitle">Choose a time that works for you. Your credits are checked again when you confirm after mentor acceptance.</p><div className="booking-mentor"><span className={`avatar avatar-${mentor.color}`}>{mentor.initials}</span><div><b>{mentor.name}</b><small>{mentor.course}</small></div></div><form onSubmit={submit}><label className="booking-field"><span><CalendarClock size={15} /> Date and time</span><input type="datetime-local" required value={startAt} onChange={(event) => { setStartAt(event.target.value); setError('') }} min={minimumLocalTime()} /></label><label className="booking-field"><span><Clock3 size={15} /> Session length</span><select value={durationMinutes} onChange={(event) => { setDurationMinutes(Number(event.target.value)); setError('') }}><option value={30}>30 minutes</option><option value={60}>60 minutes</option><option value={90}>90 minutes</option></select></label><div className="booking-cost"><span><CreditCard size={16} /> Credit cost</span><b>{credits} credits</b><small>1 credit = 10 minutes · Current balance: {member.credits}</small></div>{member.credits < credits && <p className="booking-warning">You currently have {member.credits} credits. You may request a session, but need {credits} credits to confirm it.</p>}{error && <p className="booking-error" role="alert">{error}</p>}<button className="profile-done" type="submit">Send booking request</button></form></>}</section></div>
}
