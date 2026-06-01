import { useEffect, useMemo } from 'react'
import { useGameStore } from '../store/gameStore'

export interface AchievementDefinition {
  id: string
  title: string
  description: string
  category: 'Explorer' | 'Scholar' | 'Builder' | 'Survivor' | 'Streak'
  icon: string
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  { id: 'explorer-math', title: 'Mountain Scout', description: 'Visit Math Mountain', category: 'Explorer', icon: '🏔️' },
  { id: 'explorer-science', title: 'Jungle Scout', description: 'Visit Science Jungle', category: 'Explorer', icon: '🌿' },
  { id: 'explorer-logic', title: 'Maze Scout', description: 'Visit Logic Labyrinth', category: 'Explorer', icon: '🌀' },
  { id: 'explorer-language', title: 'Word Wanderer', description: 'Visit Word Kingdom', category: 'Explorer', icon: '📚' },
  { id: 'scholar-5', title: 'Quick Learner', description: 'Answer 5 questions correctly', category: 'Scholar', icon: '🧠' },
  { id: 'scholar-15', title: 'Knowledge Keeper', description: 'Answer 15 questions correctly', category: 'Scholar', icon: '📘' },
  { id: 'scholar-30', title: 'Master Scholar', description: 'Answer 30 questions correctly', category: 'Scholar', icon: '🎓' },
  { id: 'builder-10', title: 'Block Starter', description: 'Mine 10 blocks', category: 'Builder', icon: '🧱' },
  { id: 'builder-25', title: 'Master Builder', description: 'Mine 25 blocks', category: 'Builder', icon: '🏗️' },
  { id: 'survivor-hunter', title: 'First Catch', description: 'Hunt your first animal', category: 'Survivor', icon: '🏹' },
  { id: 'survivor-fed', title: 'Well Fed', description: 'Eat a meal to refill your energy', category: 'Survivor', icon: '🍽️' },
  { id: 'survivor-hydrated', title: 'Hydrated Hero', description: 'Refill thirst by drinking water', category: 'Survivor', icon: '💧' },
  { id: 'streak-3', title: 'On a Roll', description: 'Reach a 3-answer streak', category: 'Streak', icon: '🔥' },
  { id: 'streak-5', title: 'Hot Streak', description: 'Reach a 5-answer streak', category: 'Streak', icon: '⚡' },
  { id: 'streak-10', title: 'Legendary Mind', description: 'Reach a 10-answer streak', category: 'Streak', icon: '🏆' },
]

const categoryOrder: AchievementDefinition['category'][] = ['Explorer', 'Scholar', 'Builder', 'Survivor', 'Streak']

interface AchievementScreenProps {
  onClose: () => void
}

export function AchievementScreen({ onClose }: AchievementScreenProps) {
  const { player } = useGameStore()
  const unlocked = useMemo(() => new Set(player.achievements), [player.achievements])

  // Release pointer lock and block game fire while overlay is open
  useEffect(() => {
    document.exitPointerLock?.()
    ;(window as any).__mindcraftOverlayOpen = true

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey, true)

    return () => {
      ;(window as any).__mindcraftOverlayOpen = false
      window.removeEventListener('keydown', handleKey, true)
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', padding: '24px' }}
      onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); onClose(); }}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          width: 'min(860px, 100%)',
          maxHeight: '85vh',
          overflowY: 'auto',
          borderRadius: '24px',
          background: 'linear-gradient(180deg, #111827, #1f2937)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
          color: '#fff',
          padding: '24px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <div>
            <h2 style={{ fontSize: '28px', fontWeight: 900, margin: 0 }}>🏆 Achievements</h2>
            <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.7)' }}>
              {player.achievements.length}/{ACHIEVEMENT_DEFINITIONS.length} unlocked
            </p>
          </div>
          <button
            onMouseDown={(e) => { e.stopPropagation(); onClose(); }}
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.18)',
              borderRadius: '12px',
              color: '#fff',
              padding: '10px 14px',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            ✕ Close
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {categoryOrder.map((category) => {
            const items = ACHIEVEMENT_DEFINITIONS.filter((achievement) => achievement.category === category)
            return (
              <div key={category}>
                <h3 style={{ margin: '0 0 10px', fontSize: '18px', fontWeight: 800 }}>{category}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  {items.map((achievement) => {
                    const isUnlocked = unlocked.has(achievement.id)
                    return (
                      <div
                        key={achievement.id}
                        style={{
                          borderRadius: '18px',
                          padding: '14px',
                          background: isUnlocked ? 'rgba(74,222,128,0.18)' : 'rgba(255,255,255,0.06)',
                          border: `1px solid ${isUnlocked ? 'rgba(74,222,128,0.4)' : 'rgba(255,255,255,0.08)'}`,
                          opacity: isUnlocked ? 1 : 0.72,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                          <div style={{ fontSize: '28px' }}>{isUnlocked ? achievement.icon : '🔒'}</div>
                          <div>
                            <div style={{ fontWeight: 800 }}>{achievement.title}</div>
                            <div style={{ fontSize: '12px', color: isUnlocked ? '#86efac' : 'rgba(255,255,255,0.6)' }}>
                              {isUnlocked ? 'Unlocked' : 'Locked'}
                            </div>
                          </div>
                        </div>
                        <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5, color: 'rgba(255,255,255,0.78)' }}>
                          {achievement.description}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
