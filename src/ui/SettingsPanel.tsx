import { useState } from 'react'
import { PopupWrapper, PopupHeader, PopupBody } from './PopupWrapper'

interface SettingsPanelProps {
  onClose: () => void
}

interface QualitySettings {
  renderDistance: number  // 2-6 chunks
  ambientOcclusion: boolean
  particles: boolean
}

const STORAGE_KEY = 'mindcraft-quality-settings'

function loadSettings(): QualitySettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) return JSON.parse(stored)
  } catch {}
  return { renderDistance: 3, ambientOcclusion: true, particles: true }
}

function saveSettings(settings: QualitySettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

export function getQualitySettings(): QualitySettings {
  return loadSettings()
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const [settings, setSettings] = useState<QualitySettings>(loadSettings)

  const update = (partial: Partial<QualitySettings>) => {
    const next = { ...settings, ...partial }
    setSettings(next)
    saveSettings(next)
  }

  return (
    <PopupWrapper maxWidth="380px">
      <PopupHeader title="⚙️ Settings" onClose={onClose} gradient="linear-gradient(135deg, #374151, #111827)" />
      <PopupBody>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Render Distance */}
          <div>
            <label className="flex items-center justify-between mb-2">
              <span className="font-bold text-gray-700">🌍 View Distance</span>
              <span className="text-sm text-gray-500">{settings.renderDistance} chunks</span>
            </label>
            <input
              type="range"
              min={2}
              max={6}
              value={settings.renderDistance}
              onChange={(e) => update({ renderDistance: parseInt(e.target.value) })}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Fast</span>
              <span>Far</span>
            </div>
          </div>

          {/* Ambient Occlusion */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-gray-700">🎨 Soft Shadows</p>
              <p className="text-xs text-gray-400">Makes blocks look 3D (slower)</p>
            </div>
            <button
              onClick={() => update({ ambientOcclusion: !settings.ambientOcclusion })}
              className={`w-12 h-7 rounded-full transition-colors ${settings.ambientOcclusion ? 'bg-indigo-500' : 'bg-gray-300'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform mx-1 ${settings.ambientOcclusion ? 'translate-x-5' : ''}`} />
            </button>
          </div>

          {/* Particles */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-gray-700">✨ Particles</p>
              <p className="text-xs text-gray-400">Sparkles and effects</p>
            </div>
            <button
              onClick={() => update({ particles: !settings.particles })}
              className={`w-12 h-7 rounded-full transition-colors ${settings.particles ? 'bg-indigo-500' : 'bg-gray-300'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform mx-1 ${settings.particles ? 'translate-x-5' : ''}`} />
            </button>
          </div>

          {/* Note about restart */}
          <p className="text-xs text-gray-400 text-center bg-gray-50 rounded-xl px-4 py-2">
            💡 Some changes take effect after restarting the game
          </p>

          {/* Done button */}
          <button
            onClick={onClose}
            className="w-full bg-indigo-500 text-white font-bold py-3 rounded-2xl hover:bg-indigo-600 active:scale-95 transition-all"
          >
            Done
          </button>
        </div>
      </PopupBody>
    </PopupWrapper>
  )
}
