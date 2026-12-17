import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mentorById } from '../data/mentors.ts'
import { skillOffers } from '../data/skillOffers.ts'
import type { Booking } from '../types'
import {
  acceptBooking,
  averageMentorRating,
  cancelBooking,
  completeBooking,
  confirmBooking,
  createBooking,
  createReview,
  creditsForDuration,
  filterMemberBookings,
  getMemberBookings,
  isBookingCollection,
  rejectBooking,
} from './bookings.ts'
import { createWalletCollection } from './wallet.ts'

const baseNow = new Date('2026-12-15T10:00:00.000Z')
const futureStart = '2026-12-20T12:00:00.000Z'
const offer = skillOffers.find((item) => item.id === 'python-first-steps')!
const mentor = mentorById[offer.mentorId]
const alexWallets = createWalletCollection(['alex', mentor.id], baseNow.toISOString())

function pendingBooking(id = 'booking-test', startAt = futureStart): Booking {
  return createBooking({
    bookings: [], offer, studentId: 'alex', studentName: 'Alex Morgan', mentor,
    startAt, durationMinutes: 60, id, now: baseNow,
  })
}

function acceptedBooking(id = 'booking-test'): Booking[] {
  return acceptBooking([pendingBooking(id)], id, mentor.id, baseNow)
}

test('duration converts using one credit per ten minutes', () => {
  assert.equal(creditsForDuration(30), 3)
  assert.equal(creditsForDuration(60), 6)
  assert.equal(creditsForDuration(90), 9)
})

test('valid bookings persist as pending with a credit snapshot', () => {
  const booking = pendingBooking()
  assert.equal(booking.status, 'Pending')
  assert.equal(booking.credits, 6)
  assert.ok(isBookingCollection([booking]))
})

test('rejects past dates, own-offer bookings, mismatched offers and duplicate IDs', () => {
  assert.throws(() => pendingBooking('past', '2026-12-15T09:00:00.000Z'), /future date/)
  assert.throws(() => createBooking({ bookings: [], offer, studentId: mentor.id, studentName: mentor.name, mentor, startAt: futureStart, durationMinutes: 60, now: baseNow }), /own skill offer/)
  assert.throws(() => createBooking({ bookings: [], offer: { ...offer, mentorId: 'maya' }, studentId: 'alex', studentName: 'Alex', mentor, startAt: futureStart, durationMinutes: 60, now: baseNow }), /do not match/)
  assert.throws(() => createBooking({ bookings: [pendingBooking()], offer, studentId: 'alex', studentName: 'Alex', mentor, startAt: '2026-12-21T12:00:00.000Z', durationMinutes: 60, id: 'booking-test', now: baseNow }), /already exists/)
})

test('prevents overlapping active sessions for either shared participant', () => {
  const first = pendingBooking()
  assert.throws(() => createBooking({ bookings: [first], offer, studentId: 'alex', studentName: 'Alex', mentor, startAt: '2026-12-20T12:30:00.000Z', durationMinutes: 30, id: 'second', now: baseNow }), /overlaps/)
  const otherOffer = skillOffers.find((item) => item.mentorId === 'maya')!
  assert.throws(() => createBooking({ bookings: [first], offer: otherOffer, studentId: 'jordan', studentName: 'Jordan', mentor: mentorById.maya, startAt: futureStart, durationMinutes: 30, id: 'third', now: baseNow }), /overlaps/)
  const cancelled = { ...first, status: 'Cancelled' as const }
  assert.doesNotThrow(() => createBooking({ bookings: [cancelled], offer, studentId: 'alex', studentName: 'Alex', mentor, startAt: '2026-12-20T12:30:00.000Z', durationMinutes: 30, id: 'after-cancel', now: baseNow }))
})

test('mentor can accept or reject; unrelated members cannot transition requests', () => {
  const pending = [pendingBooking()]
  assert.throws(() => acceptBooking(pending, 'booking-test', 'alex', baseNow), /Only this offer/)
  assert.equal(acceptBooking(pending, 'booking-test', mentor.id, baseNow)[0].status, 'Accepted')
  assert.equal(rejectBooking(pending, 'booking-test', mentor.id, baseNow)[0].status, 'Rejected')
})

test('session lists are scoped to the active student or mentor and filter by status group', () => {
  const pending = pendingBooking('pending')
  const accepted = { ...pendingBooking('accepted'), status: 'Accepted' as const }
  const completed = { ...pendingBooking('completed'), status: 'Completed' as const }
  const cancelled = { ...pendingBooking('cancelled'), status: 'Cancelled' as const }
  const unrelated = { ...pendingBooking('unrelated'), studentId: 'someone-else', studentName: 'Other Student', mentorId: 'maya', mentorName: 'Maya Chen' }
  const all = [pending, accepted, completed, cancelled, unrelated]
  assert.deepEqual(getMemberBookings(all, 'alex').map((booking) => booking.id), ['pending', 'accepted', 'completed', 'cancelled'])
  assert.deepEqual(filterMemberBookings(all, 'alex', 'Upcoming').map((booking) => booking.id), ['accepted'])
  assert.deepEqual(filterMemberBookings(all, mentor.id, 'Completed').map((booking) => booking.id), ['completed'])
  assert.deepEqual(filterMemberBookings(all, 'alex', 'Cancelled').map((booking) => booking.id), ['cancelled'])
})

test('student confirmation deducts once and records balance and booking transaction', () => {
  const result = confirmBooking(acceptedBooking(), alexWallets, 'booking-test', 'alex', baseNow)
  assert.equal(result.wallets.alex.balance, 4)
  assert.equal(result.bookings[0].status, 'Confirmed')
  assert.equal(result.bookings[0].spendTransactionId, 'booking-booking-test-spend')
  assert.equal(result.wallets.alex.transactions[0].balanceAfter, 4)
  assert.throws(() => confirmBooking(result.bookings, result.wallets, 'booking-test', 'alex', baseNow), /Only an accepted/)
  const poorWallets = { ...alexWallets, alex: { ...alexWallets.alex, balance: 2 } }
  assert.throws(() => confirmBooking(acceptedBooking(), poorWallets, 'booking-test', 'alex', baseNow), /enough credits/)
})

test('confirmed booking can be cancelled before start and refunded exactly once', () => {
  const confirmed = confirmBooking(acceptedBooking(), alexWallets, 'booking-test', 'alex', baseNow)
  const cancelled = cancelBooking(confirmed.bookings, confirmed.wallets, 'booking-test', 'alex', 'Plans changed', baseNow)
  assert.equal(cancelled.bookings[0].status, 'Cancelled')
  assert.equal(cancelled.wallets.alex.balance, 10)
  assert.equal(cancelled.wallets.alex.transactions[0].type, 'refund')
  assert.throws(() => cancelBooking(cancelled.bookings, cancelled.wallets, 'booking-test', 'alex', 'Again', baseNow), /can no longer/)
  assert.throws(() => cancelBooking(confirmed.bookings, confirmed.wallets, 'booking-test', 'alex', 'Late', new Date(futureStart)), /only before/)
})

test('completed session rewards mentor once and enables a single valid student review', () => {
  const confirmed = confirmBooking(acceptedBooking(), alexWallets, 'booking-test', 'alex', baseNow)
  const completedAt = new Date(Date.parse(futureStart) + 60 * 60_000)
  const completed = completeBooking(confirmed.bookings, confirmed.wallets, 'booking-test', mentor.id, completedAt)
  assert.equal(completed.bookings[0].status, 'Completed')
  assert.equal(completed.wallets[mentor.id].balance, 16)
  assert.equal(completed.wallets[mentor.id].transactions[0].amount, 6)
  assert.throws(() => completeBooking(completed.bookings, completed.wallets, 'booking-test', mentor.id, completedAt), /Only confirmed/)

  const review = createReview({ reviews: [], bookings: completed.bookings, bookingId: 'booking-test', studentId: 'alex', studentName: 'Alex Morgan', rating: 5, comment: 'Clear and useful session', id: 'review-test', now: completedAt })
  assert.equal(review.rating, 5)
  assert.equal(averageMentorRating([review], mentor.id), 5)
  assert.equal(averageMentorRating([review, { ...review, id: 'review-2', bookingId: 'booking-2', rating: 4 }], mentor.id), 4.5)
  assert.throws(() => createReview({ reviews: [review], bookings: completed.bookings, bookingId: 'booking-test', studentId: 'alex', studentName: 'Alex', rating: 4, comment: 'Another review' }), /already has a review/)
  assert.throws(() => createReview({ reviews: [], bookings: completed.bookings, bookingId: 'booking-test', studentId: 'alex', studentName: 'Alex', rating: 6, comment: 'Too many stars' }), /1–5 stars/)
  assert.throws(() => createReview({ reviews: [], bookings: completed.bookings, bookingId: 'booking-test', studentId: 'alex', studentName: 'Alex', rating: 3, comment: ' ' }), /1–5 stars/)
})

test('blocks early completion and duplicate mentor rewards even on tampered booking state', () => {
  const confirmed = confirmBooking(acceptedBooking(), alexWallets, 'booking-test', 'alex', baseNow)
  const beforeEnd = new Date(Date.parse(futureStart) + 30 * 60_000)
  assert.throws(() => completeBooking(confirmed.bookings, confirmed.wallets, 'booking-test', mentor.id, beforeEnd), /scheduled end time/)
  const afterEnd = new Date(Date.parse(futureStart) + 60 * 60_000)
  const tampered = [{ ...confirmed.bookings[0], rewardTransactionId: 'booking-booking-test-reward' }]
  assert.throws(() => completeBooking(tampered, confirmed.wallets, 'booking-test', mentor.id, afterEnd), /already rewarded/)
})
