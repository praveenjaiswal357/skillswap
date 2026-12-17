import { ArrowLeftRight, BookOpenCheck, BriefcaseBusiness, LayoutDashboard, Wallet } from 'lucide-react'
import type { ActiveMember, Page } from '../types'

const links: { label: Page; icon: typeof Wallet }[] = [
  { label: 'Marketplace', icon: LayoutDashboard },
  { label: 'Wallet', icon: Wallet },
  { label: 'My Sessions', icon: BookOpenCheck },
  { label: 'Mentor Desk', icon: BriefcaseBusiness },
]

export function Sidebar({ page, member, sessionAttentionCount, onNavigate }: { page: Page; member: ActiveMember; sessionAttentionCount: number; onNavigate: (page: Page) => void }) {
  return <aside className="sidebar">
    <a className="brand" href="#marketplace" onClick={(event) => { event.preventDefault(); onNavigate('Marketplace') }}><span className="brand-mark"><ArrowLeftRight size={19} /></span><span>Skill<span className="brand-light">Swap</span></span></a>
    <div className="workspace-label">STUDENT EXCHANGE</div>
    <nav className="main-nav" aria-label="Main navigation">{links.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} aria-current={page === label ? 'page' : undefined} onClick={() => onNavigate(label)}><Icon size={18} strokeWidth={1.8} />{label}{label === 'My Sessions' && sessionAttentionCount > 0 && <span className="nav-count">{sessionAttentionCount}</span>}</button>)}</nav>
    <div className="sidebar-bottom"><div className="sidebar-credit"><span className="credit-help">YOUR AVAILABLE BALANCE</span><div className="credit-number">{member.credits} <small>credits</small></div><div className="credit-caption">1 credit = 10 minutes</div></div><div className="profile-mini"><div className="avatar avatar-user">{member.initials}</div><span><b>{member.name}</b><small>{member.role}</small></span></div></div>
  </aside>
}
