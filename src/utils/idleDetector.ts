import { useEffect, useRef, useState } from 'react'

interface IdleDetectorProps {
  /** Seconds of inactivity before triggering */
  timeoutSeconds?: number
  onIdle: () => void
}

/**
 * Detects when the player has been idle (no mouse/keyboard) and triggers re-engagement.
 * Used by the robot buddy to say encouraging things when the kid seems disengaged.
 */
export function useIdleDetector(timeoutSeconds = 60): boolean {
  const [isIdle, setIsIdle] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const resetTimer = () => {
      setIsIdle(false)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setIsIdle(true), timeoutSeconds * 1000)
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach(e => window.addEventListener(e, resetTimer))
    resetTimer()

    return () => {
      events.forEach(e => window.removeEventListener(e, resetTimer))
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [timeoutSeconds])

  return isIdle
}

const idleMessages = [
  "Hey explorer! 🌟 There are glowing blocks nearby — try clicking one!",
  "Psst! Walk towards the mountains for a math adventure! 🏔️",
  "I found something cool in the jungle! Follow me! 🌿",
  "Did you know you can jump with SPACE? Try reaching high places! 🦘",
  "The Word Kingdom has a spelling challenge waiting for you! 📚",
  "You're doing great! Every block you click earns XP! ⭐",
  "Want to level up? Explore a new biome! 🌍",
  "I bet you can get a 5-streak! Let's try! 🔥",
]

export function getIdleMessage(): string {
  return idleMessages[Math.floor(Math.random() * idleMessages.length)]
}
