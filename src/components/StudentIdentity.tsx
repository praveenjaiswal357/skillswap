import { BadgeCheck } from 'lucide-react'
import type { StudentIdentity as StudentIdentityData } from '../types'

export function StudentIdentity({ identity }: { identity: StudentIdentityData }) {
  return <div className="student-identity" aria-label={`Student roll number ${identity.rollNumber}`}>
    <span className="identity-icon"><BadgeCheck size={15} /></span>
    <span className="identity-copy"><small>STUDENT ROLL NUMBER</small><b>{identity.rollNumber}</b></span>
  </div>
}
