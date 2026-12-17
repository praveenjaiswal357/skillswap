import { useEffect } from 'react'
import { Sidebar } from './components/Sidebar'
import { appMembers } from './data/members'
import { studentIdentity } from './data/students'
import { mentorById } from './data/mentors'
import { useLocalStorage } from './hooks/useLocalStorage'
import { AppLayout } from './layouts/AppLayout'
import { Marketplace } from './pages/Marketplace'
import { MentorDesk } from './pages/MentorDesk'
import { MySessions } from './pages/MySessions'
import { WalletPage } from './pages/Wallet'
import { storageKeys, isPage, isStudentIdentity, isStringArray, writeStoredBatch, writeStoredValue } from './services/storage'
import { acceptBooking, averageMentorRating, cancelBooking, completeBooking, confirmBooking, createBooking, createReview, isBookingCollection, isReviewCollection, rejectBooking } from './services/bookings'
import { createWalletCollection, ensureWalletsForMembers, isWalletCollection } from './services/wallet'
import type { ActiveMember, Booking, DemoMember, MentorProfile, Page, SessionReview } from './types'

const defaultWallets = createWalletCollection(appMembers.map((member) => member.id))
const emptySavedStudents: string[] = []
const emptyBookings: Booking[] = []
const emptyReviews: SessionReview[] = []

const isDemoMemberId = (value: unknown): value is string => typeof value === 'string' && appMembers.some((member) => member.id === value)

function pageFromRoute(route: string): Page | null {
  const normalized = route.trim().toLowerCase().replace(/^[/#]+/, '').replaceAll('-', ' ')
  if (normalized === 'marketplace') return 'Marketplace'
  if (normalized === 'wallet') return 'Wallet'
  if (normalized === 'my sessions') return 'My Sessions'
  if (normalized === 'mentor desk') return 'Mentor Desk'
  return null
}

export default function App() {
  const [page, setPage] = useLocalStorage<Page>(storageKeys.activePage, 'Marketplace', isPage)
  const [memberId, setMemberId] = useLocalStorage<string>(storageKeys.activeMember, appMembers[0].id, isDemoMemberId)
  const [saved, setSaved] = useLocalStorage<string[]>(storageKeys.savedStudents, emptySavedStudents, isStringArray)
  const [identity] = useLocalStorage(storageKeys.studentIdentity, studentIdentity, isStudentIdentity)
  const [wallets, setWallets] = useLocalStorage(storageKeys.wallets, defaultWallets, isWalletCollection)
  const [bookings, setBookings] = useLocalStorage<Booking[]>(storageKeys.bookings, emptyBookings, isBookingCollection)
  const [reviews, setReviews] = useLocalStorage<SessionReview[]>(storageKeys.reviews, emptyReviews, isReviewCollection)
  const memberProfile = appMembers.find((item) => item.id === memberId) ?? appMembers[0]
  const wallet = wallets[memberId] ?? defaultWallets[memberId]
  const member: ActiveMember = { ...memberProfile, credits: wallet.balance }
  const sessionAttentionCount = bookings.filter((booking) =>
    (booking.mentorId === memberId && booking.status === 'Pending')
    || (booking.studentId === memberId && booking.status === 'Accepted'),
  ).length

  useEffect(() => {
    const syncPageFromLocation = () => {
      const nextPage = pageFromRoute(window.location.hash) ?? pageFromRoute(window.location.pathname)
      if (nextPage) setPage(nextPage)
    }
    window.addEventListener('hashchange', syncPageFromLocation)
    syncPageFromLocation()
    return () => window.removeEventListener('hashchange', syncPageFromLocation)
  }, [])

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPage('Marketplace')
        window.location.hash = 'marketplace'
        window.setTimeout(() => document.querySelector<HTMLInputElement>('[aria-label="Search skill offers"]')?.focus(), 0)
      }
    }
    window.addEventListener('keydown', handleSearchShortcut)
    return () => window.removeEventListener('keydown', handleSearchShortcut)
  }, [])

  useEffect(() => {
    const completed = ensureWalletsForMembers(wallets, appMembers.map((item) => item.id))
    if (completed !== wallets) setWallets(completed)
  }, [wallets, setWallets])
  const navigate = (nextPage: Page) => {
    setPage(nextPage)
    const slug = nextPage.toLowerCase().replaceAll(' ', '-')
    if (window.location.pathname !== '/') window.history.replaceState(null, '', `/#${slug}`)
    else window.location.hash = slug
  }
  const toggleSaved = (id: string) => setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])

  const saveBookings = (nextBookings: Booking[]) => {
    if (!writeStoredValue(storageKeys.bookings, nextBookings)) return 'Could not save the booking. Check that browser storage is available.'
    setBookings(nextBookings)
    return null
  }
  const saveWalletBookingResult = (result: { bookings: Booking[]; wallets: typeof wallets }) => {
    if (!writeStoredBatch([[storageKeys.bookings, result.bookings], [storageKeys.wallets, result.wallets]])) return 'Could not save this wallet update. No changes were applied.'
    setBookings(result.bookings)
    setWallets(result.wallets)
    return null
  }
  const createBookingRequest = (offer: Parameters<typeof createBooking>[0]['offer'], mentor: MentorProfile, startAt: string, durationMinutes: number) => {
    try {
      const booking = createBooking({ bookings, offer, studentId: member.id, studentName: member.name, mentor, startAt, durationMinutes })
      return saveBookings([booking, ...bookings])
    } catch (error) {
      return error instanceof Error ? error.message : 'Could not create this request.'
    }
  }
  const acceptRequest = (id: string) => {
    try { return saveBookings(acceptBooking(bookings, id, member.id)) }
    catch (error) { return error instanceof Error ? error.message : 'Could not accept this request.' }
  }
  const rejectRequest = (id: string) => {
    try { return saveBookings(rejectBooking(bookings, id, member.id)) }
    catch (error) { return error instanceof Error ? error.message : 'Could not reject this request.' }
  }
  const confirmRequest = (id: string) => {
    try { return saveWalletBookingResult(confirmBooking(bookings, wallets, id, member.id)) }
    catch (error) { return error instanceof Error ? error.message : 'Could not confirm this session.' }
  }
  const cancelRequest = (id: string) => {
    try { return saveWalletBookingResult(cancelBooking(bookings, wallets, id, member.id)) }
    catch (error) { return error instanceof Error ? error.message : 'Could not cancel this session.' }
  }
  const completeRequest = (id: string) => {
    try { return saveWalletBookingResult(completeBooking(bookings, wallets, id, member.id)) }
    catch (error) { return error instanceof Error ? error.message : 'Could not complete this session.' }
  }
  const addReview = (bookingId: string, rating: number, comment: string) => {
    try {
      const review = createReview({ reviews, bookings, bookingId, studentId: member.id, studentName: member.name, rating, comment })
      const nextReviews = [review, ...reviews]
      if (!writeStoredValue(storageKeys.reviews, nextReviews)) return 'Could not save the review. Check browser storage.'
      setReviews(nextReviews)
      return null
    } catch (error) {
      return error instanceof Error ? error.message : 'Could not save the review.'
    }
  }

  const mentorRating = (mentorId: string) => averageMentorRating(reviews, mentorId) ?? mentorById[mentorId]?.rating ?? 0
  const sharedSessionProps = { member, bookings, wallet, members: appMembers as readonly DemoMember[], reviews, onConfirm: confirmRequest, onCancel: cancelRequest, onReview: addReview }

  let content
  switch (page) {
    case 'Wallet': content = <WalletPage wallet={wallet} />; break
    case 'My Sessions': content = <MySessions {...sharedSessionProps} />; break
    case 'Mentor Desk': content = <MentorDesk {...sharedSessionProps} onAccept={acceptRequest} onReject={rejectRequest} onComplete={completeRequest} />; break
    default: content = <Marketplace member={member} identity={identity} saved={saved} onSave={toggleSaved} onNavigate={navigate} reviews={reviews} bookings={bookings} getMentorRating={mentorRating} onCreateBooking={createBookingRequest} />
  }

  return <AppLayout page={page} member={member} members={appMembers} sessionAttentionCount={sessionAttentionCount} onNavigate={navigate} onMemberChange={setMemberId} sidebar={<Sidebar page={page} member={member} sessionAttentionCount={sessionAttentionCount} onNavigate={navigate} />}>{content}</AppLayout>
}
