import { Bookmark, Clock3, Star } from 'lucide-react'
import type { MentorProfile, SkillOffer } from '../types'

export function SkillOfferCard({ offer, mentor, saved, rating, isOwnOffer, onToggleSave, onViewProfile, onBook }: {
  offer: SkillOffer
  mentor: MentorProfile
  saved: boolean
  rating: number
  isOwnOffer: boolean
  onToggleSave: () => void
  onViewProfile: () => void
  onBook: () => void
}) {
  return <article className="offer-card">
    <div className="offer-card-top"><span className="offer-category">{offer.category}</span><button className={`save-button ${saved ? 'saved' : ''}`} aria-label={saved ? `Unsave ${mentor.name}` : `Save ${mentor.name}`} onClick={onToggleSave}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'} /></button></div>
    <h3>{offer.title}</h3>
    <div className="offer-mentor"><span className={`avatar avatar-${mentor.color}`}>{mentor.initials}</span><div><b>{mentor.name}</b><small>{mentor.course}</small></div></div>
    <p className="offer-description">{offer.description}</p>
    <div className="offer-meta"><span className="offer-rating"><Star size={14} fill="currentColor" /><b>{rating.toFixed(1)}</b><small>({mentor.sessions} sessions)</small></span><span className={`availability ${offer.availability === 'Available' ? 'available' : 'limited'}`}><i />{offer.availability}</span></div>
    <div className="offer-card-footer"><span className="offer-credit"><Clock3 size={14} /><b>{offer.creditsPerSession}</b> {offer.creditsPerSession === 1 ? 'credit' : 'credits'} <small>/ session</small></span><div className="offer-card-actions"><button className="view-profile-button" onClick={onViewProfile}>View Profile</button><button className="book-session-button" onClick={onBook} disabled={isOwnOffer}>{isOwnOffer ? 'Your offer' : 'Book a session'}</button></div></div>
  </article>
}
