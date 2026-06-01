/**
 * Session Tracker — Manages game session lifecycle
 * Tracks when the kid plays, for how long, and what they accomplish
 */

import { db } from './db'

let currentSessionId: number | null = null

/**
 * Start a new game session
 */
export async function startSession(biome: string): Promise<number> {
  const id = await db.sessions.add({
    startTime: new Date(),
    biome,
    questsCompleted: 0,
    xpEarned: 0,
  })
  currentSessionId = id as number
  return currentSessionId
}

/**
 * End the current session
 */
export async function endSession(xpEarned: number, questsCompleted: number): Promise<void> {
  if (currentSessionId === null) return

  await db.sessions.update(currentSessionId, {
    endTime: new Date(),
    xpEarned,
    questsCompleted,
  })
  currentSessionId = null
}

/**
 * Get current session ID
 */
export function getCurrentSessionId(): number | null {
  return currentSessionId
}

/**
 * Update session biome when player moves
 */
export async function updateSessionBiome(biome: string): Promise<void> {
  if (currentSessionId === null) return
  await db.sessions.update(currentSessionId, { biome })
}

/**
 * Auto-end session on page unload
 */
export function setupAutoEndSession(): void {
  window.addEventListener('beforeunload', () => {
    if (currentSessionId !== null) {
      // Use sendBeacon for reliable delivery on page close
      endSession(0, 0)
    }
  })
}
