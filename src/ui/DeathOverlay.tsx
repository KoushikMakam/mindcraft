import { PopupWrapper } from './PopupWrapper'

interface DeathOverlayProps {
  onRespawn: () => void
  xpLost: number
}

export function DeathOverlay({ onRespawn, xpLost }: DeathOverlayProps) {
  return (
    <PopupWrapper maxWidth="400px" zIndex={600}>
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '64px', marginBottom: '16px' }}>😵</div>
        <h2 style={{ fontSize: '24px', fontWeight: 900, color: '#1f2937', marginBottom: '8px' }}>
          Oh no! You need rest!
        </h2>
        <p style={{ color: '#6b7280', fontSize: '16px', marginBottom: '8px' }}>
          Remember to eat food 🍖 and stay warm 🔥
        </p>
        <p style={{ color: '#ef4444', fontWeight: 700, fontSize: '14px', marginBottom: '24px' }}>
          -{xpLost} XP lost
        </p>

        <div style={{
          background: '#f3f4f6', borderRadius: '16px', padding: '16px', marginBottom: '24px',
          textAlign: 'left', fontSize: '13px', color: '#4b5563',
        }}>
          <p style={{ fontWeight: 700, marginBottom: '8px' }}>💡 Survival Tips:</p>
          <p>• Hunt animals with a 🗡️ sword for meat</p>
          <p>• Cook meat with wood using the 🔨 crafting table</p>
          <p>• Place 🔥 campfires to stay warm at night</p>
          <p>• Eat 🥗 salad (2 leaves) for a quick snack</p>
          <p>• Place 🔦 torches to scare away night monsters</p>
          <p>• Fight monsters with 🗡️ swords for bonus XP</p>
        </div>

        <button
          onClick={onRespawn}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            color: '#fff', fontWeight: 800, fontSize: '18px',
            padding: '16px', borderRadius: '16px', border: 'none',
            cursor: 'pointer',
          }}
        >
          🏠 Back to Home Base
        </button>
      </div>
    </PopupWrapper>
  )
}
