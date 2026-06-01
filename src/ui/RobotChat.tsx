import { useEffect, useState, useRef, CSSProperties } from 'react'
import { useGameStore } from '../store/gameStore'
import { getPendingRecommendations } from '../services/patternEngine'

export function RobotChat() {
  const { player } = useGameStore()
  const [message, setMessage] = useState<string | null>(null)
  const [visible, setVisible] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastBiome = useRef(player.currentBiome)

  // Show a message with auto-hide
  const showMsg = (msg: string, duration = 6000) => {
    setMessage(msg)
    setVisible(true)
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setVisible(false), duration)
  }

  // Tool events
  useEffect(() => {
    const handleToolBroke = (e: Event) => {
      const { toolName, toolEmoji } = (e as CustomEvent).detail
      showMsg(`Oh no! Your ${toolEmoji} ${toolName} broke! Answer questions to forge a new one! 🔨`, 8000)
    }
    const handleToolWeak = () => {
      showMsg("You need a stronger tool! Answer questions to unlock better pickaxes! 💪", 6000)
    }
    const handleHunt = (e: Event) => {
      const { drop } = (e as CustomEvent).detail || {}
      if (drop) showMsg(`Nice catch! You got ${drop}! Cook it on a campfire 🔥`, 5000)
    }
    const handleTeaching = (e: Event) => {
      const { message } = (e as CustomEvent).detail || {}
      if (message) showMsg(message, 6000)
    }
    window.addEventListener('mindcraft:tool-broke', handleToolBroke)
    window.addEventListener('mindcraft:tool-weak', handleToolWeak)
    window.addEventListener('mindcraft:animal-hunted', handleHunt)
    window.addEventListener('mindcraft:teaching-moment', handleTeaching)
    return () => {
      window.removeEventListener('mindcraft:tool-broke', handleToolBroke)
      window.removeEventListener('mindcraft:tool-weak', handleToolWeak)
      window.removeEventListener('mindcraft:animal-hunted', handleHunt)
      window.removeEventListener('mindcraft:teaching-moment', handleTeaching)
    }
  }, [])

  // Biome change greeting
  useEffect(() => {
    if (player.currentBiome !== lastBiome.current) {
      lastBiome.current = player.currentBiome
      const msgs: Record<string, string> = {
        hub: "Welcome home! Pick a direction to explore! 🌟",
        math: "Math Mountain! Mine ores by solving problems! ⛏️",
        science: "Science Jungle — full of discoveries! 🔬",
        logic: "Logic Labyrinth — test your brain power! 🧩",
        language: "Words have magic power here! ✨",
      }
      showMsg(msgs[player.currentBiome] || "Let's explore! Click glowing blocks! 🤖")
    }
  }, [player.currentBiome])

  // Streak celebration
  useEffect(() => {
    if (player.streak === 3) showMsg("⚡ 3 in a row! Keep going!", 4000)
    if (player.streak === 5) showMsg("🔥 You're on FIRE! 5 streak!", 4000)
    if (player.streak === 10) showMsg("🏆 LEGENDARY! 10 in a row!", 5000)
  }, [player.streak])

  // Adaptive recommendations every 45s
  useEffect(() => {
    const check = async () => {
      try {
        const recs = await getPendingRecommendations()
        if (recs.length > 0) {
          const top = recs[0]
          showMsg(`Hey! The ${top.topic} challenge wants a rematch! 🎯`, 7000)
        }
      } catch { /* db not ready */ }
    }
    const t = setTimeout(check, 15000)
    const interval = setInterval(check, 45000)
    return () => { clearTimeout(t); clearInterval(interval) }
  }, [])

  // Welcome on first load
  useEffect(() => {
    setTimeout(() => showMsg("Hi! I'm Byte 🤖 your buddy! Let's explore!", 8000), 2000)
  }, [])

  // Survival warnings
  useEffect(() => {
    if (player.hunger !== undefined && player.hunger <= 15 && player.hunger > 0) {
      showMsg("You're getting hungry! Hunt animals and cook meat on a campfire! 🍖", 5000)
    }
    if (player.warmth !== undefined && player.warmth <= 15 && player.warmth > 0) {
      showMsg("Brrr! You're cold! Place a campfire to warm up! 🔥", 5000)
    }
    if ((player as any).thirst !== undefined && (player as any).thirst <= 20 && (player as any).thirst > 0) {
      showMsg("You're thirsty! Find a river or lake to drink water! 💧", 5000)
    }
  }, [player.hunger, player.warmth, (player as any).thirst])

  if (!visible || !message) return null

  const containerStyle: CSSProperties = {
    position: 'fixed',
    top: 72,
    left: 16,
    zIndex: 50,
    pointerEvents: 'none',
    animation: 'fadeSlideIn 0.4s ease-out',
  }

  const bubbleStyle: CSSProperties = {
    background: 'rgba(255,255,255,0.92)',
    backdropFilter: 'blur(12px)',
    borderRadius: 16,
    padding: '10px 16px',
    maxWidth: 280,
    boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
    border: '2px solid rgba(99,102,241,0.3)',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  }

  const robotStyle: CSSProperties = {
    fontSize: 28,
    flexShrink: 0,
  }

  const nameStyle: CSSProperties = {
    fontWeight: 700,
    color: '#6366f1',
    fontSize: 11,
    margin: 0,
    letterSpacing: 0.5,
  }

  const msgStyle: CSSProperties = {
    color: '#374151',
    fontSize: 13,
    lineHeight: 1.4,
    margin: 0,
  }

  return (
    <>
      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateX(-20px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
      <div style={containerStyle}>
        <div style={bubbleStyle}>
          <span style={robotStyle}>🤖</span>
          <div>
            <p style={nameStyle}>Byte</p>
            <p style={msgStyle}>{message}</p>
          </div>
        </div>
      </div>
    </>
  )
}
