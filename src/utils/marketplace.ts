import type { MarketplaceSort, MentorProfile, SkillCategory, SkillOffer } from '../types'

export type MarketplaceCategoryFilter = SkillCategory | 'All categories'

export interface MarketplaceFilters {
  query: string
  category: MarketplaceCategoryFilter
  sortBy: MarketplaceSort
}

export function filterAndSortOffers(
  offers: readonly SkillOffer[],
  mentors: Readonly<Record<string, MentorProfile>>,
  filters: MarketplaceFilters,
  getRating: (mentorId: string) => number = (mentorId) => mentors[mentorId]?.rating ?? 0,
): SkillOffer[] {
  const query = filters.query.trim().toLocaleLowerCase()
  const matches = offers.filter((offer) => {
    const categoryMatches = filters.category === 'All categories' || offer.category === filters.category
    const mentor = mentors[offer.mentorId]
    const searchable = [offer.title, offer.description, offer.category, mentor?.name ?? '', ...(offer.keywords ?? [])]
      .join(' ')
      .toLocaleLowerCase()
    return categoryMatches && (!query || searchable.includes(query))
  })

  return matches.sort((left, right) => {
    let difference = 0
    switch (filters.sortBy) {
      case 'highest-rated':
        difference = getRating(right.mentorId) - getRating(left.mentorId)
        break
      case 'lowest-credits':
        difference = left.creditsPerSession - right.creditsPerSession
        break
      case 'highest-credits':
        difference = right.creditsPerSession - left.creditsPerSession
        break
      case 'newest':
        difference = Date.parse(right.createdAt) - Date.parse(left.createdAt)
        break
    }
    return difference || left.title.localeCompare(right.title)
  })
}
