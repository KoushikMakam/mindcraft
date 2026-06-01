import { useState } from 'react'
import { PopupWrapper } from './PopupWrapper'

interface TutorialOverlayProps {
  onDismiss: () => void
}

const steps = [
  {
    emoji: '🎮',
    title: 'Move Around',
    desc: 'Use W A S D keys to walk around the world!',
    keys: ['W', 'A', 'S', 'D'],
  },
  {
    emoji: '👀',
    title: 'Look Around',
    desc: 'Move your mouse to look in any direction!',
    keys: ['🖱️'],
  },
  {
    emoji: '🦘',
    title: 'Jump!',
    desc: 'Press SPACE to jump over things!',
    keys: ['Space'],
  },
  {
    emoji: '✨',
    title: 'Learn by Clicking!',
    desc: 'See glowing blocks? Click them to start a challenge and earn XP!',
    keys: ['Click'],
  },
  {
    emoji: '🌍',
    title: 'Explore Biomes!',
    desc: 'Walk in different directions to discover Math Mountain, Science Jungle, Logic Labyrinth, and Word Kingdom!',
    keys: [],
  },
]

export function TutorialOverlay({ onDismiss }: TutorialOverlayProps) {
  const [step, setStep] = useState(0)

  const current = steps[step]
  const isLast = step === steps.length - 1

  return (
    <PopupWrapper maxWidth="440px" zIndex={500}>
      <div style={{ padding: '32px', textAlign: 'center' }}>
        {/* Progress dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '24px' }}>
          {steps.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === step ? '24px' : '8px',
                height: '8px',
                borderRadius: '4px',
                background: i === step ? '#6366f1' : i < step ? '#a5b4fc' : '#d1d5db',
                transition: 'all 0.3s',
              }}
            />
          ))}
        </div>

        <div style={{ fontSize: '64px', marginBottom: '16px' }}>{current.emoji}</div>
        <h2 style={{ fontSize: '24px', fontWeight: 900, color: '#1f2937', marginBottom: '8px' }}>{current.title}</h2>
        <p style={{ color: '#6b7280', fontSize: '18px', marginBottom: '24px' }}>{current.desc}</p>

        {/* Key indicators */}
        {current.keys.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '24px' }}>
            {current.keys.map((key) => (
              <div
                key={key}
                style={{
                  background: '#f3f4f6', border: '2px solid #d1d5db', borderRadius: '12px',
                  padding: '8px 16px', fontFamily: 'monospace', fontWeight: 700, color: '#374151',
                }}
              >
                {key}
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px' }}>
          {step > 0 && (
            <button
              onClick={() => setStep(step - 1)}
              style={{
                flex: 1, border: '2px solid #e5e7eb', color: '#4b5563', fontWeight: 700,
                padding: '16px', borderRadius: '16px', background: '#fff', cursor: 'pointer',
                fontSize: '16px',
              }}
            >
              ← Back
            </button>
          )}
          <button
            onClick={() => isLast ? onDismiss() : setStep(step + 1)}
            style={{
              flex: 1, background: 'linear-gradient(135deg, #6366f1, #a855f7)', color: '#fff',
              fontWeight: 700, padding: '16px', borderRadius: '16px', border: 'none',
              cursor: 'pointer', fontSize: '16px',
            }}
          >
            {isLast ? '🚀 Let\'s Explore!' : 'Next →'}
          </button>
        </div>

        <button
          onClick={onDismiss}
          style={{
            marginTop: '16px', color: '#9ca3af', background: 'none', border: 'none',
            cursor: 'pointer', fontSize: '14px',
          }}
        >
          Skip tutorial
        </button>
      </div>
    </PopupWrapper>
  )
}
