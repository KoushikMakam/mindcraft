import Dexie, { type Table } from 'dexie'

export interface PlayerProfile {
  id: string
  name: string
  avatar: string
  level: number
  xp: number
  badges: string[]
  createdAt: Date
  language: string
}

export interface GameSession {
  id?: number
  startTime: Date
  endTime?: Date
  biome: string
  questsCompleted: number
  xpEarned: number
}

export interface AnswerRecord {
  id?: number
  sessionId: number
  timestamp: Date
  subject: string
  topic: string
  question: string
  userAnswer: string
  correctAnswer: string
  isCorrect: boolean
  difficulty: string
  timeSpentMs: number
}

export interface PatternData {
  id?: number
  subject: string
  topic: string
  totalAttempts: number
  correctCount: number
  accuracy: number
  lastAttempt: Date
  weakAreas: string[]
}

export interface Recommendation {
  id?: number
  timestamp: Date
  biome: string
  topic: string
  reason: string
  priority: number
  acted: boolean
}

class MindCraftDB extends Dexie {
  profiles!: Table<PlayerProfile>
  sessions!: Table<GameSession>
  answers!: Table<AnswerRecord>
  patterns!: Table<PatternData>
  recommendations!: Table<Recommendation>

  constructor() {
    super('MindCraftDB')
    this.version(1).stores({
      profiles: 'id, name',
      sessions: '++id, startTime, biome',
      answers: '++id, sessionId, subject, topic, timestamp',
      patterns: '++id, subject, topic',
      recommendations: '++id, timestamp, biome, priority',
    })
  }
}

export const db = new MindCraftDB()
