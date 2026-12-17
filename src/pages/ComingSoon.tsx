import { ArrowLeftRight, Sparkles } from 'lucide-react'
import type { Page } from '../types'

export function ComingSoon({ page }: { page: Page }) {
  return <><header className="topbar"><div className="breadcrumb">Your campus <span>/</span> <b>{page}</b></div></header><main className="content coming-soon"><span className="coming-icon"><ArrowLeftRight size={26} /></span><p className="eyebrow">A LITTLE SOMETHING IS IN THE WORKS</p><h1>{page}</h1><p>This space is ready for its next chapter. Keep exploring the SkillSwap foundation while we get it ready.</p><span className="coming-badge"><Sparkles size={14} /> Coming soon</span></main></>
}
