import type {
  Booking,
  BookingStatus,
  MentorProfile,
  SessionReview,
  SkillOffer,
  WalletCollection,
} from '../types'
import { addCredits, deductCredits, refundCredits, WalletError } from './wallet.ts'

const blockingStatuses: BookingStatus[] = ['Pending', 'Accepted', 'Confirmed']
export type SessionGroup = 'All' | 'Upcoming' | 'Pending' | 'Completed' | 'Cancelled'

export type BookingErrorCode =
  | 'INVALID_BOOKING'
  | 'PAST_DATE'
  | 'OWN_OFFER'
  | 'SLOT_CONFLICT'
  | 'DUPLICATE_BOOKING'
  | 'INVALID_TRANSITION'
  | 'NOT_AUTHORIZED'
  | 'INSUFFICIENT_CREDITS'
  | 'NOT_REFUNDABLE'
  | 'NOT_COMPLETED'
  | 'DUPLICATE_REWARD'
  | 'DUPLICATE_REVIEW'
  | 'INVALID_REVIEW'

export class BookingError extends Error {
  readonly code: BookingErrorCode

  constructor(code: BookingErrorCode, message: string) {
    super(message)
    this.code = code
    this.name = 'BookingError'
  }
}

export interface CreateBookingInput {
  bookings: readonly Booking[]
  offer: SkillOffer
  studentId: string
  studentName: string
  mentor: MentorProfile
  startAt: string
  durationMinutes: number
  id?: string
  now?: Date
}

export interface WalletBookingResult {
  bookings: Booking[]
  wallets: WalletCollection
}

export function getMemberBookings(bookings: readonly Booking[], memberId: string): Booking[] {
  return bookings.filter((booking) => booking.studentId === memberId || booking.mentorId === memberId)
}

export function getSessionGroup(booking: Booking): Exclude<SessionGroup, 'All'> {
  if (booking.status === 'Pending') return 'Pending'
  if (booking.status === 'Completed') return 'Completed'
  if (booking.status === 'Rejected' || booking.status === 'Cancelled') return 'Cancelled'
  return 'Upcoming'
}

export function filterMemberBookings(bookings: readonly Booking[], memberId: string, group: SessionGroup): Booking[] {
  const mine = getMemberBookings(bookings, memberId)
  return group === 'All' ? mine : mine.filter((booking) => getSessionGroup(booking) === group)
}

function makeId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`
}

export function creditsForDuration(durationMinutes: number): number {
  if (!Number.isSafeInteger(durationMinutes) || durationMinutes <= 0 || durationMinutes % 10 !== 0) {
    throw new BookingError('INVALID_BOOKING', 'Session length must be a positive multiple of 10 minutes.')
  }
  return durationMinutes / 10
}

export function createBooking(input: CreateBookingInput): Booking {
  const { bookings, offer, studentId, studentName, mentor, durationMinutes } = input
  const startMs = Date.parse(input.startAt)
  const now = input.now ?? new Date()
  if (!Number.isFinite(startMs) || startMs <= now.getTime()) {
    throw new BookingError('PAST_DATE', 'Choose a future date and time for this session.')
  }
  if (!studentId || !studentName.trim() || !mentor?.id || !mentor.name.trim()) {
    throw new BookingError('INVALID_BOOKING', 'Student and mentor details are required.')
  }
  if (!offer?.id || !offer.title || offer.mentorId !== mentor.id) {
    throw new BookingError('INVALID_BOOKING', 'The selected offer and mentor do not match.')
  }
  if (studentId === mentor.id) throw new BookingError('OWN_OFFER', 'You cannot book your own skill offer.')
  const credits = creditsForDuration(durationMinutes)
  const id = input.id ?? makeId('booking')
  if (bookings.some((booking) => booking.id === id)) throw new BookingError('DUPLICATE_BOOKING', 'This booking already exists.')
  const endMs = startMs + durationMinutes * 60_000
  const participants = new Set([studentId, mentor.id])
  const conflict = bookings.some((booking) => {
    if (!blockingStatuses.includes(booking.status)) return false
    const otherStart = Date.parse(booking.startAt)
    const otherEnd = otherStart + booking.durationMinutes * 60_000
    const overlaps = startMs < otherEnd && otherStart < endMs
    const sharedParticipant = participants.has(booking.studentId) || participants.has(booking.mentorId)
    return overlaps && sharedParticipant
  })
  if (conflict) throw new BookingError('SLOT_CONFLICT', 'This time overlaps another active session. Choose another time.')
  const createdAt = now.toISOString()
  return {
    id,
    offerId: offer.id,
    skillTitle: offer.title,
    studentId,
    studentName: studentName.trim(),
    mentorId: mentor.id,
    mentorName: mentor.name,
    startAt: new Date(startMs).toISOString(),
    durationMinutes,
    credits,
    status: 'Pending',
    createdAt,
    updatedAt: createdAt,
  }
}

function findBooking(bookings: readonly Booking[], bookingId: string): Booking {
  const booking = bookings.find((item) => item.id === bookingId)
  if (!booking) throw new BookingError('INVALID_BOOKING', 'Booking could not be found.')
  return booking
}

function replaceBooking(bookings: readonly Booking[], updated: Booking): Booking[] {
  return bookings.map((booking) => booking.id === updated.id ? updated : booking)
}

export function acceptBooking(bookings: readonly Booking[], bookingId: string, actorId: string, now = new Date()): Booking[] {
  const booking = findBooking(bookings, bookingId)
  if (booking.mentorId !== actorId) throw new BookingError('NOT_AUTHORIZED', 'Only this offer’s mentor can accept the request.')
  if (booking.status !== 'Pending') throw new BookingError('INVALID_TRANSITION', 'Only pending requests can be accepted.')
  return replaceBooking(bookings, { ...booking, status: 'Accepted', updatedAt: now.toISOString() })
}

export function rejectBooking(bookings: readonly Booking[], bookingId: string, actorId: string, now = new Date()): Booking[] {
  const booking = findBooking(bookings, bookingId)
  if (booking.mentorId !== actorId) throw new BookingError('NOT_AUTHORIZED', 'Only this offer’s mentor can reject the request.')
  if (booking.status !== 'Pending' && booking.status !== 'Accepted') throw new BookingError('INVALID_TRANSITION', 'This booking can no longer be rejected.')
  return replaceBooking(bookings, { ...booking, status: 'Rejected', updatedAt: now.toISOString() })
}

export function confirmBooking(bookings: readonly Booking[], wallets: WalletCollection, bookingId: string, actorId: string, now = new Date()): WalletBookingResult {
  const booking = findBooking(bookings, bookingId)
  if (booking.studentId !== actorId) throw new BookingError('NOT_AUTHORIZED', 'Only the requesting student can confirm this session.')
  if (booking.status !== 'Accepted') throw new BookingError('INVALID_TRANSITION', 'Only an accepted request can be confirmed.')
  const wallet = wallets[booking.studentId]
  if (!wallet || wallet.balance < booking.credits) throw new BookingError('INSUFFICIENT_CREDITS', 'You do not have enough credits for this session.')
  const spendTransactionId = `booking-${booking.id}-spend`
  try {
    const updatedWallet = deductCredits(wallet, booking.credits, `Session: ${booking.skillTitle}`, { id: spendTransactionId, createdAt: now.toISOString() })
    const updatedBooking: Booking = { ...booking, status: 'Confirmed', spendTransactionId, updatedAt: now.toISOString() }
    return { bookings: replaceBooking(bookings, updatedBooking), wallets: { ...wallets, [wallet.memberId]: updatedWallet } }
  } catch (error) {
    if (error instanceof WalletError && error.code === 'INSUFFICIENT_BALANCE') throw new BookingError('INSUFFICIENT_CREDITS', error.message)
    throw error
  }
}

export function cancelBooking(bookings: readonly Booking[], wallets: WalletCollection, bookingId: string, actorId: string, reason = 'Cancelled by participant', now = new Date()): WalletBookingResult {
  const booking = findBooking(bookings, bookingId)
  if (booking.studentId !== actorId && booking.mentorId !== actorId) throw new BookingError('NOT_AUTHORIZED', 'Only a session participant can cancel it.')
  if (!['Pending', 'Accepted', 'Confirmed'].includes(booking.status)) throw new BookingError('INVALID_TRANSITION', 'This session can no longer be cancelled.')
  let nextWallets = wallets
  let refundTransactionId: string | undefined
  if (booking.status === 'Confirmed') {
    if (now.getTime() >= Date.parse(booking.startAt)) throw new BookingError('NOT_REFUNDABLE', 'Confirmed sessions are refundable only before the scheduled start time.')
    const wallet = wallets[booking.studentId]
    if (!wallet || !booking.spendTransactionId || booking.refundTransactionId) throw new BookingError('INVALID_BOOKING', 'The booking refund state is invalid.')
    refundTransactionId = `booking-${booking.id}-refund`
    const updatedWallet = refundCredits(wallet, booking.credits, `Refund: ${booking.skillTitle}`, { id: refundTransactionId, createdAt: now.toISOString() })
    nextWallets = { ...wallets, [wallet.memberId]: updatedWallet }
  }
  const updatedBooking: Booking = { ...booking, status: 'Cancelled', cancellationReason: reason.trim() || 'Cancelled by participant', refundTransactionId, updatedAt: now.toISOString() }
  return { bookings: replaceBooking(bookings, updatedBooking), wallets: nextWallets }
}

export function completeBooking(bookings: readonly Booking[], wallets: WalletCollection, bookingId: string, actorId: string, now = new Date()): WalletBookingResult {
  const booking = findBooking(bookings, bookingId)
  if (booking.mentorId !== actorId) throw new BookingError('NOT_AUTHORIZED', 'Only the mentor can complete this session.')
  if (booking.status !== 'Confirmed') throw new BookingError('INVALID_TRANSITION', 'Only confirmed sessions can be completed.')
  const sessionEnd = Date.parse(booking.startAt) + booking.durationMinutes * 60_000
  if (now.getTime() < sessionEnd) throw new BookingError('NOT_COMPLETED', 'This session cannot be marked complete until its scheduled end time.')
  if (booking.rewardTransactionId) throw new BookingError('DUPLICATE_REWARD', 'This session has already rewarded the mentor.')
  const mentorWallet = wallets[booking.mentorId]
  if (!mentorWallet) throw new BookingError('INVALID_BOOKING', 'The mentor wallet could not be found.')
  const rewardTransactionId = `booking-${booking.id}-reward`
  const updatedWallet = addCredits(mentorWallet, booking.credits, `Teaching reward: ${booking.skillTitle}`, { id: rewardTransactionId, createdAt: now.toISOString() })
  const updatedBooking: Booking = { ...booking, status: 'Completed', rewardTransactionId, updatedAt: now.toISOString() }
  return { bookings: replaceBooking(bookings, updatedBooking), wallets: { ...wallets, [mentorWallet.memberId]: updatedWallet } }
}

export function createReview(input: {
  reviews: readonly SessionReview[]
  bookings: readonly Booking[]
  bookingId: string
  studentId: string
  studentName: string
  rating: number
  comment: string
  id?: string
  now?: Date
}): SessionReview {
  const booking = findBooking(input.bookings, input.bookingId)
  if (booking.status !== 'Completed' || booking.studentId !== input.studentId) throw new BookingError('NOT_AUTHORIZED', 'Only the student can review a completed session.')
  if (input.reviews.some((review) => review.bookingId === booking.id)) throw new BookingError('DUPLICATE_REVIEW', 'This session already has a review.')
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5 || input.comment.trim().length < 2 || input.comment.trim().length > 500) {
    throw new BookingError('INVALID_REVIEW', 'Choose 1–5 stars and write a review between 2 and 500 characters.')
  }
  return {
    id: input.id ?? makeId('review'),
    bookingId: booking.id,
    mentorId: booking.mentorId,
    studentId: booking.studentId,
    studentName: input.studentName,
    rating: input.rating,
    comment: input.comment.trim(),
    createdAt: (input.now ?? new Date()).toISOString(),
  }
}

export function averageMentorRating(reviews: readonly SessionReview[], mentorId: string): number | null {
  const ratings = reviews.filter((review) => review.mentorId === mentorId).map((review) => review.rating)
  if (!ratings.length) return null
  return Math.round((ratings.reduce((total, rating) => total + rating, 0) / ratings.length) * 10) / 10
}

export function isBookingCollection(value: unknown): value is Booking[] {
  if (!Array.isArray(value)) return false
  const ids = new Set<string>()
  return value.every((item: unknown) => {
    if (typeof item !== 'object' || item === null) return false
    const booking = item as Partial<Booking>
    const valid = typeof booking.id === 'string' && booking.id.length > 0
      && typeof booking.offerId === 'string' && typeof booking.skillTitle === 'string'
      && typeof booking.studentId === 'string' && typeof booking.studentName === 'string'
      && typeof booking.mentorId === 'string' && typeof booking.mentorName === 'string'
      && booking.studentId !== booking.mentorId
      && typeof booking.startAt === 'string' && !Number.isNaN(Date.parse(booking.startAt))
      && Number.isSafeInteger(booking.durationMinutes) && Number(booking.durationMinutes) > 0 && Number(booking.durationMinutes) % 10 === 0
      && booking.credits === Number(booking.durationMinutes) / 10
      && ['Pending', 'Accepted', 'Rejected', 'Confirmed', 'Cancelled', 'Completed'].includes(String(booking.status))
      && typeof booking.createdAt === 'string' && !Number.isNaN(Date.parse(booking.createdAt))
      && typeof booking.updatedAt === 'string' && !Number.isNaN(Date.parse(booking.updatedAt))
    if (!valid || ids.has(booking.id!)) return false
    ids.add(booking.id!)
    return true
  })
}

export function isReviewCollection(value: unknown): value is SessionReview[] {
  if (!Array.isArray(value)) return false
  const bookingIds = new Set<string>()
  const reviewIds = new Set<string>()
  return value.every((item: unknown) => {
    if (typeof item !== 'object' || item === null) return false
    const review = item as Partial<SessionReview>
    const valid = typeof review.id === 'string' && typeof review.bookingId === 'string'
      && typeof review.mentorId === 'string' && typeof review.studentId === 'string'
      && typeof review.studentName === 'string' && Number.isInteger(review.rating) && Number(review.rating) >= 1 && Number(review.rating) <= 5
      && typeof review.comment === 'string' && review.comment.trim().length >= 2 && review.comment.length <= 500
      && typeof review.createdAt === 'string' && !Number.isNaN(Date.parse(review.createdAt))
    if (!valid || reviewIds.has(review.id!) || bookingIds.has(review.bookingId!)) return false
    reviewIds.add(review.id!)
    bookingIds.add(review.bookingId!)
    return true
  })
}
