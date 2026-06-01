import { useEffect, type ReactNode } from 'react'

interface PopupWrapperProps {
  children: ReactNode
  maxWidth?: string
  zIndex?: number
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'rgba(0,0,0,0.55)',
  backdropFilter: 'blur(4px)',
  padding: '24px',
  cursor: 'default',
}

const cardStyle = (maxWidth: string): React.CSSProperties => ({
  background: '#ffffff',
  borderRadius: '24px',
  maxWidth,
  width: '100%',
  overflow: 'hidden',
  boxShadow: '0 25px 60px rgba(0,0,0,0.3), 0 0 0 1px rgba(0,0,0,0.05)',
  maxHeight: '85vh',
  display: 'flex',
  flexDirection: 'column',
})

export function PopupWrapper({ children, maxWidth = '440px', zIndex = 400 }: PopupWrapperProps) {
  useEffect(() => {
    document.exitPointerLock?.()
    ;(window as any).__mindcraftOverlayOpen = true
    return () => { ;(window as any).__mindcraftOverlayOpen = false }
  }, [])

  return (
    <div style={{ ...overlayStyle, zIndex }} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <div style={cardStyle(maxWidth)}>
        {children}
      </div>
    </div>
  )
}

// Reusable header bar
export function PopupHeader({ title, subtitle, onClose, gradient = 'linear-gradient(135deg, #6366f1, #a855f7)' }: {
  title: string
  subtitle?: string
  onClose?: () => void
  gradient?: string
}) {
  return (
    <div style={{
      padding: '20px 28px',
      background: gradient,
      flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ color: '#fff', fontWeight: 800, fontSize: '20px', margin: 0 }}>{title}</h2>
          {subtitle && <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px', margin: '4px 0 0' }}>{subtitle}</p>}
        </div>
        {onClose && (
          <button
            onMouseDown={onClose}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: '#fff',
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '18px',
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
}

// Scrollable body section
export function PopupBody({ children }: { children: ReactNode }) {
  return (
    <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1 }}>
      {children}
    </div>
  )
}
