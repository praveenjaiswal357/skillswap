import { BookOpenCheck, BriefcaseBusiness, LayoutDashboard, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { AppHeader } from '../components/AppHeader'
import type { ActiveMember, DemoMember, Page } from '../types'

const mobileLinks: { label: Page; icon: typeof Wallet }[] = [
  { label: 'Marketplace', icon: LayoutDashboard },
  { label: 'Wallet', icon: Wallet },
  { label: 'My Sessions', icon: BookOpenCheck },
  { label: 'Mentor Desk', icon: BriefcaseBusiness },
]

export function AppLayout({ page, member, members, sessionAttentionCount, onNavigate, onMemberChange, sidebar, children }: { page: Page; member: ActiveMember; members: readonly DemoMember[]; sessionAttentionCount: number; onNavigate: (page: Page) => void; onMemberChange: (id: string) => void; sidebar: ReactNode; children: ReactNode }) {
  return <div className="app-shell">{sidebar}<div className="main-area"><AppHeader page={page} member={member} members={members} onNavigate={onNavigate} onMemberChange={onMemberChange} />{children}</div><nav className="mobile-nav" aria-label="Mobile navigation">{mobileLinks.map(({ label, icon: Icon }) => <button key={label} className={page === label ? 'active' : ''} aria-current={page === label ? 'page' : undefined} onClick={() => onNavigate(label)}><Icon size={18} /><span>{label}</span>{label === 'My Sessions' && sessionAttentionCount > 0 && <small>{sessionAttentionCount}</small>}</button>)}</nav></div>
}
