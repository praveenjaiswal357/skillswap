import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mentors, mentorById } from '../data/mentors.ts'
import { skillCategories, skillOffers } from '../data/skillOffers.ts'
import { filterAndSortOffers } from './marketplace.ts'
import type { MarketplaceFilters } from './marketplace.ts'

const initialFilters: MarketplaceFilters = { query: '', category: 'All categories', sortBy: 'highest-rated' }

test('catalog includes at least twelve offers across all required categories', () => {
  assert.ok(skillOffers.length >= 12)
  assert.deepEqual(new Set(skillOffers.map((offer) => offer.category)), new Set(skillCategories))
  assert.ok(skillOffers.every((offer) => mentors.some((mentor) => mentor.id === offer.mentorId)))
})

test('search matches skill title, mentor name, descriptions, and keywords', () => {
  assert.ok(filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, query: 'react' }).some((offer) => offer.id === 'react-essentials'))
  assert.ok(filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, query: 'Maya Chen' }).every((offer) => offer.mentorId === 'maya'))
  assert.ok(filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, query: 'color mixing' }).some((offer) => offer.id === 'watercolor-starter'))
  assert.ok(filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, query: 'exam prep' }).some((offer) => offer.id === 'statistics-help'))
})

test('category filtering supports every category and all categories', () => {
  for (const category of skillCategories) {
    const results = filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, category })
    assert.ok(results.length > 0)
    assert.ok(results.every((offer) => offer.category === category))
  }
  assert.equal(filterAndSortOffers(skillOffers, mentorById, initialFilters).length, skillOffers.length)
})

test('sorting supports rating, credit cost, and newest listing order', () => {
  const rated = filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, sortBy: 'highest-rated' })
  assert.equal(mentorById[rated[0].mentorId]?.rating, 5)

  const lowCredits = filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, sortBy: 'lowest-credits' })
  assert.equal(lowCredits[0].creditsPerSession, 1)

  const highCredits = filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, sortBy: 'highest-credits' })
  assert.equal(highCredits[0].creditsPerSession, 2)

  const newest = filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, sortBy: 'newest' })
  assert.equal(newest[0].id, 'figma-basics')
})

test('highest-rated sorting can use updated student review averages', () => {
  const rated = filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, sortBy: 'highest-rated' }, (mentorId) => mentorId === 'maya' ? 5 : mentorId === 'priya' ? 4 : mentorById[mentorId]?.rating ?? 0)
  assert.equal(rated[0].mentorId, 'maya')
})

test('search and category filters combine, and unmatched queries return an empty list', () => {
  const combined = filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, category: 'Programming', query: 'Python' })
  assert.ok(combined.length > 0)
  assert.ok(combined.every((offer) => offer.category === 'Programming' && /python/i.test(`${offer.title} ${offer.description} ${offer.keywords.join(' ')}`)))
  assert.deepEqual(filterAndSortOffers(skillOffers, mentorById, { ...initialFilters, query: 'underwater basket weaving' }), [])
})
