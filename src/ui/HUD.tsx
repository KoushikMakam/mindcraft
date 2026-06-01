import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useGameStore, type Quest } from '../store/gameStore'
import { BIOME_UNLOCK_LEVELS, getBiomeMasteryStars } from '../services/progression'
import { AchievementScreen } from './AchievementScreen'
import { HelpGuide } from './HelpGuide'

interface HUDProps {
  onParentDash?: () => void
  onSettings?: () => void
}

const biomeNames: Record<string, string> = {
  hub: '🏠 Home Base',
  math: '🏔️ Math Mountain',
  science: '🌿 Science Jungle',
  logic: '🌀 Logic Labyrinth',
  language: '📚 Word Kingdom',
}

const biomeColorMap: Record<string, string> = {
  hub: '#f59e0b',
  math: '#3b82f6',
  science: '#22c55e',
  logic: '#a855f7',
  language: '#eab308',
}

const pill: CSSProperties = {
  background: 'rgba(0,0,0,0.55)',
  backdropFilter: 'blur(8px)',
  borderRadius: '12px',
  border: '1px solid rgba(255,255,255,0.1)',
  color: '#fff',
}

const barTrack: CSSProperties = {
  height: '8px',
  background: 'rgba(255,255,255,0.12)',
  borderRadius: '4px',
  overflow: 'hidden',
  flex: 1,
}

const sidebarSection: CSSProperties = {
  borderRadius: '18px',
  border: '1px solid rgba(255,255,255,0.08)',
  background: 'rgba(255,255,255,0.05)',
  padding: '14px',
}

function SurvivalBar({ icon, value, color }: { icon: string; value: number; color: string }) {
  return (
    <div style={{ ...pill, padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '8px', minWidth: '160px' }}>
      <span style={{ fontSize: '16px', width: '20px', textAlign: 'center' }}>{icon}</span>
      <div style={barTrack}>
        <div
          style={{
            height: '100%',
            borderRadius: '4px',
            transition: 'width 0.5s',
            width: `${value}%`,
            background: color,
            boxShadow: value < 30 ? `0 0 8px ${color}` : 'none',
          }}
        />
      </div>
      <span style={{ fontSize: '11px', fontWeight: 700, width: '28px', textAlign: 'right', opacity: 0.8 }}>
        {Math.round(value)}
      </span>
    </div>
  )
}

const MINIMAP_SIZE = 120
const BIOME_COLORS: Record<string, string> = {
  hub: '#f59e0b',
  math: '#3b82f6',
  science: '#22c55e',
  logic: '#a855f7',
  language: '#eab308',
}

function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [playerPos, setPlayerPos] = useState<[number, number]>([0, 0])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const size = MINIMAP_SIZE
    const scale = 1.5

    for (let px = 0; px < size; px++) {
      for (let py = 0; py < size; py++) {
        const worldX = (px - size / 2) * scale
        const worldZ = (py - size / 2) * scale
        const dist = Math.sqrt(worldX * worldX + worldZ * worldZ)

        let biome: string
        if (dist < 30) biome = 'hub'
        else {
          const angle = Math.atan2(worldZ, worldX)
          if (angle >= 0 && angle < Math.PI / 2) biome = 'math'
          else if (angle >= Math.PI / 2 && angle < Math.PI) biome = 'science'
          else if (angle >= -Math.PI && angle < -Math.PI / 2) biome = 'logic'
          else biome = 'language'
        }

        ctx.fillStyle = BIOME_COLORS[biome] || '#333'
        ctx.globalAlpha = 0.6
        ctx.fillRect(px, py, 1, 1)

        if (dist > 23 && dist < 32) {
          ctx.fillStyle = '#38bdf8'
          ctx.globalAlpha = 0.85
          ctx.fillRect(px, py, 1, 1)
        }
      }
    }
    ctx.globalAlpha = 1
  }, [])

  useEffect(() => {
    const interval = setInterval(async () => {
      const { getEngine } = await import('../engine/initEngine')
      const noa = getEngine()
      if (!noa) return
      const pos = noa.ents.getPosition(noa.playerEntity)
      setPlayerPos([pos[0], pos[2]])
    }, 500)
    return () => clearInterval(interval)
  }, [])

  const scale = 1.5
  const dotX = MINIMAP_SIZE / 2 + playerPos[0] / scale
  const dotY = MINIMAP_SIZE / 2 + playerPos[1] / scale

  const dist = Math.sqrt(playerPos[0] * playerPos[0] + playerPos[1] * playerPos[1])
  let currentBiome = '🏠 Home'
  if (dist >= 30) {
    const angle = Math.atan2(playerPos[1], playerPos[0])
    if (angle >= 0 && angle < Math.PI / 2) currentBiome = '🏔️ Math'
    else if (angle >= Math.PI / 2 && angle < Math.PI) currentBiome = '🌿 Science'
    else if (angle >= -Math.PI && angle < -Math.PI / 2) currentBiome = '🌀 Logic'
    else currentBiome = '📚 Words'
  }
  const nearWater = dist >= 23 && dist <= 32

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <div
        style={{
          position: 'relative',
          width: MINIMAP_SIZE,
          height: MINIMAP_SIZE,
          borderRadius: '12px',
          overflow: 'hidden',
          border: '2px solid rgba(255,255,255,0.2)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
        }}
      >
        <canvas ref={canvasRef} width={MINIMAP_SIZE} height={MINIMAP_SIZE} style={{ display: 'block' }} />
        <div
          style={{
            position: 'absolute',
            left: `${Math.max(2, Math.min(MINIMAP_SIZE - 6, dotX))}px`,
            top: `${Math.max(2, Math.min(MINIMAP_SIZE - 6, dotY))}px`,
            width: '8px',
            height: '8px',
            background: '#fff',
            borderRadius: '50%',
            border: '2px solid #000',
            boxShadow: '0 0 6px #fff',
            transform: 'translate(-50%, -50%)',
          }}
        />
        <span style={{ position: 'absolute', top: 4, left: '50%', transform: 'translateX(-50%)', fontSize: '8px', color: '#fff', fontWeight: 700, textShadow: '0 1px 2px #000' }}>🏔️ Math</span>
        <span style={{ position: 'absolute', bottom: 4, left: '50%', transform: 'translateX(-50%)', fontSize: '8px', color: '#fff', fontWeight: 700, textShadow: '0 1px 2px #000' }}>📚 Words</span>
        <span style={{ position: 'absolute', left: 4, top: '50%', transform: 'translateY(-50%)', fontSize: '8px', color: '#fff', fontWeight: 700, textShadow: '0 1px 2px #000' }}>🌿 Sci</span>
        <span style={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', fontSize: '8px', color: '#fff', fontWeight: 700, textShadow: '0 1px 2px #000' }}>🌀 Logic</span>
        <span style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', fontSize: '8px', color: '#fff', fontWeight: 700, textShadow: '0 1px 2px #000' }}>🏠</span>
        <span style={{ position: 'absolute', top: '28%', left: '28%', fontSize: '9px', color: '#7dd3fc', fontWeight: 700, textShadow: '0 1px 3px #000' }}>💧</span>
        <span style={{ position: 'absolute', bottom: '28%', right: '28%', fontSize: '9px', color: '#7dd3fc', fontWeight: 700, textShadow: '0 1px 3px #000' }}>💧</span>
      </div>
      <div
        style={{
          background: 'rgba(0,0,0,0.55)',
          borderRadius: '8px',
          padding: '4px 8px',
          fontSize: '10px',
          color: '#fff',
          textAlign: 'center',
          lineHeight: 1.5,
        }}
      >
        <div style={{ fontWeight: 700 }}>{currentBiome}</div>
        <div style={{ opacity: 0.7 }}>X:{Math.round(playerPos[0])} Z:{Math.round(playerPos[1])}</div>
        {nearWater && <div style={{ color: '#7dd3fc' }}>💧 Water nearby!</div>}
      </div>
    </div>
  )
}

function SidebarButton({
  icon,
  label,
  onClick,
  accent,
}: {
  icon: string
  label: string
  onClick: () => void
  accent?: string
}) {
  return (
    <button
      onMouseDown={(e) => { e.stopPropagation(); onClick() }}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        borderRadius: '14px',
        border: `1px solid ${accent ?? 'rgba(255,255,255,0.12)'}`,
        background: accent ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.05)',
        color: '#fff',
        padding: '12px 14px',
        fontSize: '14px',
        fontWeight: 700,
        cursor: 'pointer',
        textAlign: 'left',
      }}
    >
      <span style={{ fontSize: '18px', width: '22px', textAlign: 'center' }}>{icon}</span>
      <span>{label}</span>
    </button>
  )
}

export function HUD({ onParentDash, onSettings }: HUDProps) {
  const { player, ttsEnabled, toggleTTS, saveGame } = useGameStore()
  const xpProgress = (player.xp % 500) / 500
  const [dayIcon, setDayIcon] = useState('☀️')
  const [dayPhase, setDayPhase] = useState('Day')
  const [menuOpen, setMenuOpen] = useState(false)
  const [showQuests, setShowQuests] = useState(false)
  const [showAchievements, setShowAchievements] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const sidebarRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const interval = setInterval(async () => {
      const { getDayInfo } = await import('../engine/initEngine')
      const info = getDayInfo()
      setDayIcon(info.icon)
      setDayPhase(info.phase)
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!menuOpen || !sidebarRef.current) return
    sidebarRef.current.animate(
      [
        { transform: 'translateX(-100%)', opacity: 0.2 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 180, easing: 'ease-out' },
    )
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKey, true)
    return () => window.removeEventListener('keydown', handleKey, true)
  }, [menuOpen])

  useEffect(() => {
    if (saveState !== 'saved') return
    const timeout = setTimeout(() => setSaveState('idle'), 1500)
    return () => clearTimeout(timeout)
  }, [saveState])

  useEffect(() => {
    const overlayOpen = menuOpen || showAchievements || showHelp
    ;(window as any).__mindcraftOverlayOpen = overlayOpen

    if (overlayOpen) {
      document.exitPointerLock?.()
    }

    return () => {
      ;(window as any).__mindcraftOverlayOpen = false
    }
  }, [menuOpen, showAchievements, showHelp])

  const healthColor = player.health > 50 ? '#ef4444' : player.health > 25 ? '#eab308' : '#ef4444'
  const masteryStars = player.currentBiome === 'hub' ? 0 : getBiomeMasteryStars(player.currentBiome)
  const hasLockedBiomes = Object.entries(BIOME_UNLOCK_LEVELS).some(([biome, level]) => biome !== 'hub' && player.level < level)
  const questLog: Quest[] = player.questLog
  const biomeRows = (['hub', 'math', 'science', 'logic', 'language'] as const).map((biome) => {
    const requiredLevel = BIOME_UNLOCK_LEVELS[biome] ?? 1
    const unlocked = player.level >= requiredLevel
    const answers = player.biomeProgress[biome] ?? 0
    return {
      biome,
      requiredLevel,
      unlocked,
      answers,
      stars: biome === 'hub' ? 0 : getBiomeMasteryStars(biome),
    }
  })

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 50 }}>
      <div style={{ position: 'absolute', top: '12px', left: '12px', pointerEvents: 'auto' }}>
        <button
          onMouseDown={() => setMenuOpen(true)}
          style={{
            ...pill,
            width: '42px',
            height: '42px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            cursor: 'pointer',
            fontWeight: 800,
          }}
          title="Open menu"
        >
          ☰
        </button>
      </div>

      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }}>
        <div
          style={{
            width: '28px',
            height: '28px',
            border: `3px solid ${player.selectedBlock ? 'rgba(74,222,128,0.9)' : 'rgba(255,255,255,0.8)'}`,
            borderRadius: '50%',
            boxShadow: player.selectedBlock ? '0 0 12px rgba(74,222,128,0.6)' : '0 0 6px rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '4px',
              height: '4px',
              backgroundColor: player.selectedBlock ? '#4ade80' : '#fff',
              borderRadius: '50%',
            }}
          />
        </div>
      </div>

      <div style={{ position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
        <div style={{ ...pill, padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ color: '#fbbf24', fontWeight: 800, fontSize: '15px' }}>⭐ Lv.{player.level}</span>
          <div style={{ width: '140px', height: '8px', background: 'rgba(255,255,255,0.12)', borderRadius: '4px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                borderRadius: '4px',
                transition: 'width 0.5s',
                width: `${xpProgress * 100}%`,
                background: 'linear-gradient(90deg, #fbbf24, #f97316)',
              }}
            />
          </div>
          <span style={{ fontSize: '12px', fontWeight: 600, opacity: 0.7 }}>{player.xp % 500}/500 XP</span>
        </div>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
          <div
            style={{
              background: biomeColorMap[player.currentBiome] || '#f59e0b',
              color: '#000',
              fontWeight: 700,
              padding: '4px 14px',
              borderRadius: '20px',
              fontSize: '13px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span>{biomeNames[player.currentBiome]}</span>
            {hasLockedBiomes && <span title="More biomes unlock with levels">🔒</span>}
            {masteryStars > 0 && <span title="Biome mastery">{'⭐'.repeat(masteryStars)}</span>}
          </div>
          <div style={{ ...pill, padding: '4px 12px', fontSize: '13px', fontWeight: 600 }}>
            {dayIcon} {dayPhase}
          </div>
          {dayPhase === 'Night' && (
            <div style={{
              background: 'rgba(239,68,68,0.2)',
              border: '1px solid rgba(239,68,68,0.4)',
              borderRadius: '12px',
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 700,
              color: '#fca5a5',
              animation: 'pulse 2s infinite',
            }}>
              👻 Monsters are lurking!
            </div>
          )}
        </div>
      </div>

      <div style={{ position: 'absolute', top: '12px', right: '12px', display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
        {player.streak > 0 && (
          <div
            style={{
              ...pill,
              padding: '8px 14px',
              fontWeight: 800,
              fontSize: '14px',
              background: 'rgba(249,115,22,0.8)',
              border: '1px solid rgba(251,146,60,0.5)',
            }}
          >
            🔥 {player.streak} streak!
          </div>
        )}
        <div style={{ ...pill, padding: '6px 12px', fontWeight: 700, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <span>🏆 Best streak: {player.bestStreak}</span>
          {player.monstersDefeated > 0 && (
            <span title="Monsters defeated">⚔️ {player.monstersDefeated}</span>
          )}
        </div>
      </div>

      <div style={{ position: 'absolute', top: '90px', right: '12px', display: 'flex', flexDirection: 'column', gap: '4px', pointerEvents: 'auto' }}>
        <SurvivalBar icon="❤️" value={player.health} color={healthColor} />
        <SurvivalBar icon="🍖" value={player.hunger} color="#f59e0b" />
        <SurvivalBar icon="💧" value={player.thirst ?? 100} color="#38bdf8" />
        <SurvivalBar icon="🔥" value={player.warmth} color="#fb923c" />

        {player.hunger < 80 && Object.keys(player.inventory).some((key) =>
          ['cooked_chicken', 'cooked_beef', 'cooked_pork', 'salad', 'berries', 'mushroom_stew'].includes(key) && player.inventory[key] > 0,
        ) && (
          <button
            onClick={() => {
              void import('../services/survival').then(({ eatFood }) => {
                const foods = ['mushroom_stew', 'cooked_beef', 'cooked_pork', 'cooked_chicken', 'salad', 'berries']
                for (const food of foods) {
                  if ((player.inventory[food] || 0) > 0) {
                    eatFood(food)
                    break
                  }
                }
              })
            }}
            style={{
              ...pill,
              padding: '6px 12px',
              fontWeight: 700,
              fontSize: '12px',
              background: 'rgba(34,197,94,0.7)',
              border: '1px solid rgba(74,222,128,0.4)',
              cursor: 'pointer',
              textAlign: 'center',
            }}
          >
            🍽️ Eat Food
          </button>
        )}
      </div>

      <div style={{ position: 'absolute', bottom: '12px', left: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <Minimap />
      </div>

      {menuOpen && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }} onMouseDown={() => setMenuOpen(false)}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }} />
          <div
            ref={sidebarRef}
            onMouseDown={(event) => event.stopPropagation()}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '320px',
              height: '100%',
              background: 'linear-gradient(180deg, #111827, #1f2937)',
              borderRight: '1px solid rgba(255,255,255,0.08)',
              boxShadow: '20px 0 50px rgba(0,0,0,0.35)',
              display: 'flex',
              flexDirection: 'column',
              color: '#fff',
            }}
          >
            <div style={{ padding: '18px 18px 12px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '24px', fontWeight: 900 }}>☰ Menu</div>
                <div style={{ fontSize: '12px', opacity: 0.72 }}>{player.profile?.name || 'Explorer'} • Level {player.level}</div>
              </div>
              <button
                onMouseDown={(e) => { e.stopPropagation(); setMenuOpen(false) }}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.12)',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ✕
              </button>
            </div>

            <div className="hide-scrollbar" style={{ flex: 1, overflowY: 'auto', scrollbarWidth: 'none', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={sidebarSection}>
                <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.7, marginBottom: '6px' }}>Current biome</div>
                <div style={{ fontSize: '18px', fontWeight: 800 }}>{biomeNames[player.currentBiome]}</div>
                <div style={{ marginTop: '6px', fontSize: '13px', color: '#cbd5e1' }}>
                  {dayIcon} {dayPhase} • {player.xp % 500}/500 XP to next level
                </div>
              </div>

              <SidebarButton icon="📖" label="Help & Guide" onClick={() => { setMenuOpen(false); setShowHelp(true) }} accent="rgba(96,165,250,0.45)" />
              <SidebarButton icon="👤" label="Switch Player" onClick={() => {
                if (confirm('Switch player? This will go back to the player select screen.')) {
                  useGameStore.getState().newSession()
                  window.location.reload()
                }
              }} />
              <SidebarButton icon={ttsEnabled ? '🔊' : '🔇'} label={ttsEnabled ? 'Voice On' : 'Voice Off'} onClick={toggleTTS} />
              <SidebarButton icon={saveState === 'saved' ? '✅' : '💾'} label={saveState === 'saved' ? 'Game Saved!' : saveState === 'saving' ? 'Saving Game...' : 'Save Game'} onClick={async () => {
                if (saveState === 'saving') return
                setSaveState('saving')
                const saved = await saveGame()
                setSaveState(saved ? 'saved' : 'idle')
              }} />
              <SidebarButton icon="🏆" label="Achievements" onClick={() => { setMenuOpen(false); setShowAchievements(true) }} />

              <div style={sidebarSection}>
                <button
                  onClick={() => setShowQuests((value) => !value)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'transparent',
                    border: 'none',
                    color: '#fff',
                    cursor: 'pointer',
                    padding: 0,
                    fontWeight: 800,
                    fontSize: '14px',
                  }}
                >
                  <span>📅 Daily Quests</span>
                  <span>{showQuests ? '▾' : '▸'}</span>
                </button>
                {showQuests && (
                  <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {questLog.length > 0 ? questLog.map((quest) => {
                      const progress = Math.min(quest.target ?? 1, quest.progress ?? 0)
                      const target = quest.target ?? 1
                      return (
                        <div
                          key={quest.id}
                          style={{
                            padding: '10px',
                            borderRadius: '14px',
                            background: quest.completed ? 'rgba(74,222,128,0.16)' : 'rgba(255,255,255,0.05)',
                            border: `1px solid ${quest.completed ? 'rgba(74,222,128,0.35)' : 'rgba(255,255,255,0.08)'}`,
                          }}
                        >
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '16px', lineHeight: 1 }}>{quest.completed ? '✅' : '⬜'}</span>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '12px', fontWeight: 700 }}>{quest.title}</div>
                              <div style={{ fontSize: '11px', opacity: 0.76, lineHeight: 1.4 }}>{quest.description}</div>
                              <div style={{ marginTop: '4px', fontSize: '11px', color: quest.completed ? '#86efac' : '#fcd34d' }}>{progress}/{target}</div>
                            </div>
                          </div>
                        </div>
                      )
                    }) : (
                      <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: 1.5 }}>No quests yet. Answer a few questions to start your daily quest log.</div>
                    )}
                  </div>
                )}
              </div>

              <div style={sidebarSection}>
                <div style={{ fontWeight: 800, fontSize: '14px', marginBottom: '10px' }}>🔒 Biome Progress</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {biomeRows.map(({ biome, unlocked, requiredLevel, answers, stars }) => (
                    <div
                      key={biome}
                      style={{
                        borderRadius: '14px',
                        padding: '10px',
                        background: unlocked ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.65)',
                        border: `1px solid ${unlocked ? 'rgba(255,255,255,0.08)' : 'rgba(148,163,184,0.15)'}`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700 }}>{biomeNames[biome]}</div>
                        <div style={{ fontSize: '11px', color: unlocked ? '#86efac' : '#fca5a5' }}>{unlocked ? 'Unlocked' : `Lv ${requiredLevel}`}</div>
                      </div>
                      <div style={{ marginTop: '4px', fontSize: '11px', color: '#cbd5e1' }}>
                        {answers} correct answers {stars > 0 ? `• ${'⭐'.repeat(stars)}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <SidebarButton icon="🎯" label="Reset View" onClick={() => { void import('../engine/initEngine').then(({ resetView }) => resetView()) }} />
              {onSettings && <SidebarButton icon="⚙️" label="Settings" onClick={() => { setMenuOpen(false); onSettings() }} />}
              {onParentDash && <SidebarButton icon="🔒" label="Parent Dashboard" onClick={() => { setMenuOpen(false); onParentDash() }} />}
            </div>
          </div>
        </div>
      )}

      {showAchievements && <AchievementScreen onClose={() => setShowAchievements(false)} />}
      {showHelp && <HelpGuide onClose={() => setShowHelp(false)} />}
    </div>
  )
}
