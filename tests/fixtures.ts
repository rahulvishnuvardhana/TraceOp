import type { Contact, UserProfile } from '@/lib/types'

export function makeProfile(over: Partial<UserProfile> = {}): UserProfile {
  return {
    name: 'Rahul',
    apiKey: '',
    program: 'MS Computer Science',
    skills: 'PyTorch, reinforcement learning, python',
    researchInterests: 'robot learning, deep learning',
    coursework: 'Deep Learning, Robotics',
    githubUrl: 'github.com/rahul',
    resumeHighlights: 'Built a PPO agent for quadruped locomotion in Isaac Gym',
    extraContext: '',
    followUpThresholdDays: 7,
    ...over,
  }
}

export function makeContact(over: Partial<Contact> = {}): Contact {
  return {
    id: '1',
    name: 'Jane Smith',
    dept: 'ECE',
    area: 'reinforcement learning',
    email: 'js@northeastern.edu',
    githubUrl: '',
    linkedinUrl: '',
    googleScholar: '',
    facultyPage: '',
    labName: 'RL Lab',
    labWebsite: '',
    researchSummary: 'sim-to-real reinforcement learning for legged robots',
    recentPapers: [{ title: 'Sim2Real Transfer', year: '2025', url: '' }],
    isHiring: 'maybe',
    hiringNote: '',
    pitchAngle: '',
    collaborators: '',
    citationStats: '',
    topicKeywords: 'RL, robotics',
    grants: [{ title: 'RL Grant', agency: 'NSF', source: 'nsf.gov' }],
    status: 'Not contacted',
    ...over,
  }
}

export const daysAgo = (n: number): string => new Date(Date.now() - n * 86400000).toISOString()
