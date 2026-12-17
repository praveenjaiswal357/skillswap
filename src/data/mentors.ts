import type { MentorProfile } from '../types'

export const mentors: MentorProfile[] = [
  { id: 'maya', name: 'Maya Chen', initials: 'MC', course: 'Psychology · 2nd year', rating: 4.9, sessions: 12, bio: 'I love making thoughtful interfaces that feel simple to use. We can work through the basics together and practice on a project you care about.', color: 'peach' },
  { id: 'jordan', name: 'Jordan Lee', initials: 'JL', course: 'Computer science · 3rd year', rating: 5.0, sessions: 8, bio: 'I enjoy helping people get comfortable with code, from their first Python script to building a small web app.', color: 'lilac' },
  { id: 'sana', name: 'Sana Patel', initials: 'SP', course: 'Fine arts · 1st year', rating: 4.8, sessions: 16, bio: 'I work with watercolor, illustration, and visual storytelling. Bring a sketchbook and we’ll make something together.', color: 'mint' },
  { id: 'leo', name: 'Leo Martinez', initials: 'LM', course: 'Data science · 3rd year', rating: 4.9, sessions: 19, bio: 'I help classmates turn messy data into clear insights using Python, spreadsheets, and practical examples.', color: 'butter' },
  { id: 'amira', name: 'Amira Okafor', initials: 'AO', course: 'Communication · 4th year', rating: 4.7, sessions: 11, bio: 'I’m passionate about helping people tell a clear story, whether that’s in a presentation, pitch, or portfolio.', color: 'lilac' },
  { id: 'ethan', name: 'Ethan Park', initials: 'EP', course: 'Economics · 3rd year', rating: 4.8, sessions: 14, bio: 'I like breaking business ideas into manageable steps and sharing practical ways to test them.', color: 'peach' },
  { id: 'nina', name: 'Nina Brooks', initials: 'NB', course: 'Biology · 2nd year', rating: 4.9, sessions: 9, bio: 'I’ve developed approachable study systems for science courses and enjoy helping others find what works for them.', color: 'mint' },
  { id: 'owen', name: 'Owen Clarke', initials: 'OC', course: 'Music · 2nd year', rating: 4.6, sessions: 7, bio: 'I teach beginner guitar in a relaxed, hands-on way. We can focus on chords, rhythm, and songs you enjoy.', color: 'butter' },
  { id: 'priya', name: 'Priya Shah', initials: 'PS', course: 'Architecture · 4th year', rating: 5.0, sessions: 21, bio: 'I can help you get started with 3D modeling and communicate your ideas through clear architectural diagrams.', color: 'peach' },
]

export const mentorById = Object.fromEntries(mentors.map((mentor) => [mentor.id, mentor])) as Record<string, MentorProfile>
