/**
 * Pattern Engine — Tracks student performance and identifies weak areas
 * Provides adaptive recommendations to help kids improve
 */

import { db, type AnswerRecord, type PatternData, type Recommendation } from './db'

export interface PerformanceSnapshot {
  subject: string
  topic: string
  accuracy: number
  totalAttempts: number
  recentTrend: 'improving' | 'declining' | 'stable'
  isWeak: boolean
}

/**
 * Record an answer and update patterns
 */
export async function recordAnswer(
  sessionId: number,
  subject: string,
  topic: string,
  question: string,
  userAnswer: string,
  correctAnswer: string,
  isCorrect: boolean,
  timeSpentMs: number
): Promise<void> {
  // Save the answer
  await db.answers.add({
    sessionId,
    timestamp: new Date(),
    subject,
    topic,
    question,
    userAnswer,
    correctAnswer,
    isCorrect,
    difficulty: 'medium',
    timeSpentMs,
  })

  // Update pattern data
  await updatePatternData(subject, topic, isCorrect)

  // Generate recommendations if needed
  await checkAndRecommend(subject, topic)
}

/**
 * Update pattern data for a subject/topic
 */
async function updatePatternData(subject: string, topic: string, isCorrect: boolean): Promise<void> {
  const existing = await db.patterns
    .where({ subject, topic })
    .first()

  if (existing) {
    const newTotal = existing.totalAttempts + 1
    const newCorrect = existing.correctCount + (isCorrect ? 1 : 0)
    const newAccuracy = (newCorrect / newTotal) * 100

    await db.patterns.update(existing.id!, {
      totalAttempts: newTotal,
      correctCount: newCorrect,
      accuracy: newAccuracy,
      lastAttempt: new Date(),
    })
  } else {
    await db.patterns.add({
      subject,
      topic,
      totalAttempts: 1,
      correctCount: isCorrect ? 1 : 0,
      accuracy: isCorrect ? 100 : 0,
      lastAttempt: new Date(),
      weakAreas: isCorrect ? [] : [topic],
    })
  }
}

/**
 * Check if a topic needs recommendations
 */
async function checkAndRecommend(subject: string, topic: string): Promise<void> {
  const pattern = await db.patterns.where({ subject, topic }).first()
  if (!pattern || pattern.totalAttempts < 3) return

  // If accuracy is below 60%, generate a recommendation
  if (pattern.accuracy < 60) {
    const existing = await db.recommendations
      .where({ topic, acted: 0 })
      .first()
    
    if (!existing) {
      await db.recommendations.add({
        timestamp: new Date(),
        biome: subjectToBiome(subject),
        topic,
        reason: `Accuracy is ${Math.round(pattern.accuracy)}% — needs more practice!`,
        priority: pattern.accuracy < 40 ? 3 : 2,
        acted: false,
      })
    }
  }
}

function subjectToBiome(subject: string): string {
  const map: Record<string, string> = {
    math: 'math',
    science: 'science',
    logic: 'logic',
    language: 'language',
  }
  return map[subject] || 'hub'
}

/**
 * Get all performance snapshots
 */
export async function getPerformanceSnapshots(): Promise<PerformanceSnapshot[]> {
  const patterns = await db.patterns.toArray()
  const snapshots: PerformanceSnapshot[] = []

  for (const p of patterns) {
    // Get recent answers to determine trend
    const recentAnswers = await db.answers
      .where({ subject: p.subject, topic: p.topic })
      .reverse()
      .limit(5)
      .toArray()

    let trend: 'improving' | 'declining' | 'stable' = 'stable'
    if (recentAnswers.length >= 3) {
      const recentAccuracy = recentAnswers.filter(a => a.isCorrect).length / recentAnswers.length
      if (recentAccuracy > p.accuracy / 100 + 0.1) trend = 'improving'
      else if (recentAccuracy < p.accuracy / 100 - 0.1) trend = 'declining'
    }

    snapshots.push({
      subject: p.subject,
      topic: p.topic,
      accuracy: p.accuracy,
      totalAttempts: p.totalAttempts,
      recentTrend: trend,
      isWeak: p.accuracy < 60,
    })
  }

  return snapshots
}

/**
 * Get weak areas that need focus
 */
export async function getWeakAreas(): Promise<string[]> {
  const patterns = await db.patterns
    .filter(p => p.accuracy < 60 && p.totalAttempts >= 3)
    .toArray()
  return patterns.map(p => p.topic)
}

/**
 * Get pending recommendations (for robot buddy messages)
 */
export async function getPendingRecommendations(): Promise<Recommendation[]> {
  return db.recommendations
    .where('acted')
    .equals(0)
    .reverse()
    .sortBy('priority')
}

/**
 * Mark a recommendation as acted upon
 */
export async function markRecommendationActed(id: number): Promise<void> {
  await db.recommendations.update(id, { acted: true })
}

/**
 * Get overall stats for parent dashboard
 */
export async function getOverallStats() {
  const answers = await db.answers.toArray()
  const patterns = await db.patterns.toArray()
  const sessions = await db.sessions.toArray()

  const totalAnswers = answers.length
  const correctAnswers = answers.filter(a => a.isCorrect).length
  const overallAccuracy = totalAnswers > 0 ? (correctAnswers / totalAnswers) * 100 : 0

  const subjectStats: Record<string, { accuracy: number; total: number; correct: number }> = {}
  for (const a of answers) {
    if (!subjectStats[a.subject]) {
      subjectStats[a.subject] = { accuracy: 0, total: 0, correct: 0 }
    }
    subjectStats[a.subject].total++
    if (a.isCorrect) subjectStats[a.subject].correct++
  }
  for (const s of Object.values(subjectStats)) {
    s.accuracy = (s.correct / s.total) * 100
  }

  const weakTopics = patterns.filter(p => p.accuracy < 60 && p.totalAttempts >= 3)
  const strongTopics = patterns.filter(p => p.accuracy >= 80 && p.totalAttempts >= 3)

  const totalTimePlayed = sessions.reduce((acc, s) => {
    if (s.endTime) {
      return acc + (new Date(s.endTime).getTime() - new Date(s.startTime).getTime())
    }
    return acc
  }, 0)

  return {
    totalAnswers,
    correctAnswers,
    overallAccuracy: Math.round(overallAccuracy),
    subjectStats,
    weakTopics: weakTopics.map(t => ({ subject: t.subject, topic: t.topic, accuracy: Math.round(t.accuracy) })),
    strongTopics: strongTopics.map(t => ({ subject: t.subject, topic: t.topic, accuracy: Math.round(t.accuracy) })),
    totalSessions: sessions.length,
    totalTimePlayed: Math.round(totalTimePlayed / 60000), // in minutes
  }
}
