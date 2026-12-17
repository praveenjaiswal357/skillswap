import { BookOpen, Star, X } from 'lucide-react'
import { useEffect } from 'react'
import type { MentorProfile, SessionReview, SkillOffer } from '../types'

export function MentorProfileDialog({ mentor, offers, reviews, rating, onClose }: { mentor: MentorProfile | null; offers: SkillOffer[]; reviews: SessionReview[]; rating: number; onClose: () => void }) {
  useEffect(() => {
    if (!mentor) return
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [mentor, onClose])

  if (!mentor) return null
  const mentorOffers = offers.filter((offer) => offer.mentorId === mentor.id)
  const mentorReviews = reviews.filter((review) => review.mentorId === mentor.id).sort((left, right) => right.createdAt.localeCompare(left.createdAt))
  return <div className="profile-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title"><button className="profile-close" aria-label="Close mentor profile" onClick={onClose}><X size={18} /></button><div className={`avatar avatar-${mentor.color} profile-avatar`}>{mentor.initials}</div><p className="eyebrow">STUDENT MENTOR</p><h2 id="profile-title">{mentor.name}</h2><p className="profile-course">{mentor.course}</p><div className="profile-rating"><Star size={15} fill="currentColor" /><b>{rating.toFixed(1)}</b><span>· {mentor.sessions} completed sessions{mentorReviews.length > 0 ? ` · ${mentorReviews.length} ${mentorReviews.length === 1 ? 'review' : 'reviews'}` : ''}</span></div><p className="profile-bio">{mentor.bio}</p><div className="profile-offers-title"><BookOpen size={15} /> Skills offered</div><div className="profile-offers">{mentorOffers.map((offer) => <div className="profile-offer" key={offer.id}><span>{offer.title}</span><small>{offer.creditsPerSession} {offer.creditsPerSession === 1 ? 'credit' : 'credits'} / session</small></div>)}</div>{mentorReviews.length > 0 && <section className="profile-reviews"><h3>Student reviews</h3>{mentorReviews.slice(0, 4).map((review) => <article key={review.id}><span><Star size={12} fill="currentColor" /> {review.rating} · {review.studentName}</span><p>{review.comment}</p></article>)}</section>}<button className="profile-done" onClick={onClose}>Close profile</button></section></div>
}
