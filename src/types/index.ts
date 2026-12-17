export type Page = 'Marketplace' | 'Wallet' | 'My Sessions' | 'Mentor Desk'

export interface DemoMember {
  id: string
  name: string
  role: string
  initials: string
}

export interface ActiveMember extends DemoMember {
  credits: number
}

export interface StudentIdentity {
  rollNumber: string
}

export interface Student {
  id: string
  name: string
  initials: string
  course: string
  teaches: string
  learns: string
  rating: number
  sessions: number
  color: string
}

export type SkillCategory = 'Programming' | 'Design' | 'Business' | 'Academics' | 'Creative Skills'
export type SkillAvailability = 'Available' | 'Limited availability'
export type MarketplaceSort = 'highest-rated' | 'lowest-credits' | 'highest-credits' | 'newest'

export interface MentorProfile {
  id: string
  name: string
  initials: string
  course: string
  rating: number
  sessions: number
  bio: string
  color: string
}

export interface SkillOffer {
  id: string
  title: string
  mentorId: string
  description: string
  category: SkillCategory
  creditsPerSession: number
  availability: SkillAvailability
  createdAt: string
  keywords: string[]
}

export type WalletTransactionType = 'welcome-bonus' | 'credits-earned' | 'credits-spent' | 'refund' | 'administrative-adjustment'
export type WalletTransactionDirection = 'credit' | 'debit'

export interface WalletTransaction {
  id: string
  type: WalletTransactionType
  direction: WalletTransactionDirection
  description: string
  amount: number
  createdAt: string
  balanceAfter: number
}

export interface Wallet {
  memberId: string
  balance: number
  transactions: WalletTransaction[]
}

export type WalletCollection = Record<string, Wallet>

export type BookingStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Confirmed' | 'Cancelled' | 'Completed'

export interface Booking {
  id: string
  offerId: string
  skillTitle: string
  studentId: string
  studentName: string
  mentorId: string
  mentorName: string
  startAt: string
  durationMinutes: number
  credits: number
  status: BookingStatus
  createdAt: string
  updatedAt: string
  spendTransactionId?: string
  refundTransactionId?: string
  rewardTransactionId?: string
  cancellationReason?: string
}

export interface SessionReview {
  id: string
  bookingId: string
  mentorId: string
  studentId: string
  studentName: string
  rating: number
  comment: string
  createdAt: string
}
