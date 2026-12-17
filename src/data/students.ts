import type { Student, StudentIdentity } from '../types'

export const studentIdentity: StudentIdentity = {
  rollNumber: '2601030055',
}

export const demoMembers = [
  { id: 'alex', name: 'Alex Rivera', role: 'Design student', initials: 'AR' },
  { id: 'maya', name: 'Maya Chen', role: 'Psychology student', initials: 'MC' },
  { id: 'jordan', name: 'Jordan Lee', role: 'Computer science student', initials: 'JL' },
] as const

export const students: Student[] = [
  { id: 'maya', name: 'Maya Chen', initials: 'MC', course: 'Psychology · 2nd year', teaches: 'UI design', learns: 'Photography', rating: 4.9, sessions: 12, color: 'peach' },
  { id: 'jordan', name: 'Jordan Lee', initials: 'JL', course: 'Computer science · 3rd year', teaches: 'Python', learns: 'Public speaking', rating: 5.0, sessions: 8, color: 'lilac' },
  { id: 'sana', name: 'Sana Patel', initials: 'SP', course: 'Fine arts · 1st year', teaches: 'Watercolor', learns: 'Spanish', rating: 4.8, sessions: 16, color: 'mint' },
]
