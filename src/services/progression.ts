/**
 * Progression System — Controls biome unlocking, daily quests, mastery, and boss challenges
 */

import { useGameStore, type Quest } from '../store/gameStore'

// Biome unlock requirements
export const BIOME_UNLOCK_LEVELS: Record<string, number> = {
  hub: 1,
  math: 1,       // Always available
  science: 2,    // Unlocks at level 2
  logic: 3,      // Unlocks at level 3
  language: 4,   // Unlocks at level 4
}

// Mastery thresholds (correct answers per biome for stars)
export const MASTERY_THRESHOLDS = [10, 20, 30] // 1 star, 2 stars, 3 stars

/**
 * Check if a biome is unlocked for the current player
 */
export function isBiomeUnlocked(biome: string): boolean {
  const state = useGameStore.getState()
  const requiredLevel = BIOME_UNLOCK_LEVELS[biome] ?? 1
  return state.player.level >= requiredLevel
}

/**
 * Get mastery stars for a biome (0-3)
 */
export function getBiomeMasteryStars(biome: string): number {
  const state = useGameStore.getState()
  const biomeAnswers = state.player.biomeProgress?.[biome] ?? 0
  let stars = 0
  for (const threshold of MASTERY_THRESHOLDS) {
    if (biomeAnswers >= threshold) stars++
  }
  return stars
}

/**
 * Check if current challenge should be a boss challenge
 * (every 10th correct answer in a biome)
 */
export function isBossChallenge(biome: string): boolean {
  const state = useGameStore.getState()
  const biomeAnswers = state.player.biomeProgress?.[biome] ?? 0
  return biomeAnswers > 0 && (biomeAnswers + 1) % 10 === 0
}

/**
 * Generate daily quests based on player state
 */
export function generateDailyQuests(): Quest[] {
  const state = useGameStore.getState()
  const today = new Date().toDateString()
  
  // If quests already generated today, don't regenerate
  if (state.player.lastQuestDate === today && state.player.questLog.length > 0) {
    return state.player.questLog
  }

  const unlockedBiomes = Object.entries(BIOME_UNLOCK_LEVELS)
    .filter(([, level]) => state.player.level >= level)
    .map(([biome]) => biome)
    .filter(b => b !== 'hub')

  const questTemplates: Array<Pick<Quest, 'title' | 'kind'> & { desc: string; count: number }> = [
    { title: 'Explorer', desc: 'Answer {n} questions in {biome}', count: 3, kind: 'biome-answers' },
    { title: 'Streak Master', desc: 'Get a 3-answer streak', count: 3, kind: 'streak' },
    { title: 'Builder', desc: 'Mine {n} blocks', count: 5, kind: 'blocks-mined' },
    { title: 'Scholar', desc: 'Answer {n} questions total', count: 5, kind: 'questions-total' },
    { title: 'Monster Hunter', desc: 'Defeat {n} monsters at night', count: 3, kind: 'monsters-defeated' as const },
  ]

  const quests: Quest[] = []

  // Pick 3 random quests
  const shuffled = [...questTemplates].sort(() => Math.random() - 0.5)
  for (let i = 0; i < Math.min(3, shuffled.length); i++) {
    const template = shuffled[i]
    const biome = unlockedBiomes[Math.floor(Math.random() * unlockedBiomes.length)] || 'math'

    quests.push({
      id: `quest_${today}_${i}`,
      title: `${template.title}`,
      biome,
      description: template.desc.replace('{n}', String(template.count)).replace('{biome}', biome),
      completed: false,
      kind: template.kind,
      target: template.count,
      progress: 0,
    })
  }

  return quests
}

/**
 * Portal positions in the hub (world coordinates)
 */
export const PORTAL_POSITIONS: Record<string, [number, number, number]> = {
  math: [20, 12, 20],       // NE
  science: [-20, 12, 20],   // NW
  logic: [-20, 12, -20],    // SW
  language: [20, 12, -20],  // SE
}

/**
 * Teleport player to a biome's starting position
 */
export function teleportToBiome(biome: string): [number, number, number] {
  switch (biome) {
    case 'math': return [40, 20, 40]
    case 'science': return [-40, 20, 40]
    case 'logic': return [-40, 20, -40]
    case 'language': return [40, 20, -40]
    default: return [0, 20, 0]
  }
}
