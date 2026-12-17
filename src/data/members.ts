import { demoMembers } from './students'
import { mentors } from './mentors'
import type { DemoMember } from '../types'

const existingIds = new Set<string>(demoMembers.map((member) => member.id))

export const appMembers: DemoMember[] = [
  ...demoMembers,
  ...mentors
    .filter((mentor) => !existingIds.has(mentor.id))
    .map((mentor) => ({ id: mentor.id, name: mentor.name, role: mentor.course, initials: mentor.initials })),
]
