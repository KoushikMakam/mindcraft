import { useState } from 'react'
import { deleteSave, loadGame, type SavedGameData } from '../services/saveGame'
import { useGameStore } from '../store/gameStore'

interface OnboardingProps {
  onComplete: (profile: PlayerSetupData) => void
}

export interface PlayerSetupData {
  name: string
  age: number
  grade: string
  languages: string[]
  avatar: string
}

const avatars = ['🧑‍🚀', '🧙‍♂️', '🦸‍♀️', '🧑‍🔬', '🧑‍🎨', '🦊', '🐱', '🐼']

const gradesByAge: Record<number, string> = {
  6: 'Grade 1',
  7: 'Grade 2',
  8: 'Grade 3',
  9: 'Grade 4',
  10: 'Grade 5',
  11: 'Grade 6',
  12: 'Grade 7',
  13: 'Grade 8',
  14: 'Grade 9',
  15: 'Grade 10',
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [age, setAge] = useState(8)
  const [languages, setLanguages] = useState<string[]>(['english'])
  const [avatar, setAvatar] = useState('🧑‍🚀')
  const [existingSave, setExistingSave] = useState<SavedGameData | null>(null)
  const [isCheckingSave, setIsCheckingSave] = useState(false)
  const [isLoadingSave, setIsLoadingSave] = useState(false)
  const loadSavedGame = useGameStore((state) => state.loadSavedGame)

  const handleFinish = () => {
    onComplete({
      name: name.trim(),
      age,
      grade: gradesByAge[age] || 'Grade 3',
      languages,
      avatar,
    })
  }

  const handleNameContinue = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) return

    setName(trimmedName)
    setIsCheckingSave(true)
    const savedGame = await loadGame(trimmedName)
    setIsCheckingSave(false)

    if (savedGame) {
      setExistingSave(savedGame)
      return
    }

    setExistingSave(null)
    setStep(1)
  }

  const handleContinueSave = async () => {
    if (!existingSave) return

    setIsLoadingSave(true)
    const loaded = await loadSavedGame(existingSave.playerName)
    setIsLoadingSave(false)

    if (!loaded) {
      setExistingSave(null)
      setStep(1)
    }
  }

  const handleStartFresh = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) return

    await deleteSave(trimmedName)
    setExistingSave(null)
    setStep(1)
  }

  const toggleLanguage = (lang: string) => {
    setLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    )
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 300,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #06b6d4, #2563eb, #4f46e5)',
    }}>
      <div style={{
        background: '#fff', borderRadius: '24px', maxWidth: '440px', width: '100%',
        margin: '0 16px', padding: '32px',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)',
        overflow: 'hidden',
      }}>
        
        {/* Step 1: Name */}
        {step === 0 && (
          <div className="text-center">
            <div className="text-5xl mb-4">🤖</div>
            <h2 className="text-2xl font-black text-gray-800 mb-2">
              Hi there, Explorer!
            </h2>
            <p className="text-gray-500 mb-6">What should I call you?</p>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (existingSave) setExistingSave(null)
              }}
              placeholder="Your name..."
              className="w-full text-center text-2xl font-bold border-b-4 border-indigo-300 focus:border-indigo-500 outline-none py-3 text-gray-800 placeholder-gray-300"
              autoFocus
            />

            {existingSave ? (
              <div className="mt-6 rounded-2xl border-2 border-indigo-100 bg-indigo-50 p-5 text-left">
                <p className="text-lg font-black text-indigo-700">Welcome back! Continue from last save?</p>
                <p className="mt-2 text-sm text-indigo-600">
                  Last saved {new Date(existingSave.savedAt).toLocaleString()}
                </p>
                <div className="mt-4 flex gap-3">
                  <button
                    onClick={handleStartFresh}
                    className="flex-1 border-2 border-gray-200 text-gray-600 font-bold py-3 rounded-2xl hover:bg-white"
                  >
                    No, start fresh
                  </button>
                  <button
                    onClick={handleContinueSave}
                    disabled={isLoadingSave}
                    className="flex-1 bg-indigo-500 text-white font-bold py-3 rounded-2xl disabled:opacity-40 hover:bg-indigo-600 active:scale-95"
                  >
                    {isLoadingSave ? 'Loading...' : 'Yes, continue'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={handleNameContinue}
                disabled={!name.trim() || isCheckingSave}
                className="mt-8 w-full bg-indigo-500 text-white font-bold py-4 rounded-2xl text-lg disabled:opacity-40 hover:bg-indigo-600 transition-all active:scale-95"
              >
                {isCheckingSave ? 'Checking save...' : "That's me! →"}
              </button>
            )}
          </div>
        )}

        {/* Step 2: Age */}
        {step === 1 && (
          <div className="text-center">
            <div className="text-5xl mb-4">🎂</div>
            <h2 className="text-2xl font-black text-gray-800 mb-2">
              How old are you, {name}?
            </h2>
            <p className="text-gray-500 mb-6">This helps me pick the right adventures!</p>
            
            <div className="flex items-center justify-center gap-6 mb-4">
              <button
                onClick={() => setAge(Math.max(6, age - 1))}
                className="w-12 h-12 bg-gray-100 rounded-full text-2xl font-bold hover:bg-gray-200 active:scale-90"
              >
                -
              </button>
              <div className="text-center">
                <span className="text-6xl font-black text-indigo-600">{age}</span>
                <p className="text-sm text-gray-400 mt-1">{gradesByAge[age]}</p>
              </div>
              <button
                onClick={() => setAge(Math.min(15, age + 1))}
                className="w-12 h-12 bg-gray-100 rounded-full text-2xl font-bold hover:bg-gray-200 active:scale-90"
              >
                +
              </button>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setStep(0)}
                className="flex-1 border-2 border-gray-200 text-gray-600 font-bold py-4 rounded-2xl hover:bg-gray-50"
              >
                ← Back
              </button>
              <button
                onClick={() => setStep(2)}
                className="flex-1 bg-indigo-500 text-white font-bold py-4 rounded-2xl hover:bg-indigo-600 active:scale-95"
              >
                Next →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Languages */}
        {step === 2 && (
          <div className="text-center">
            <div className="text-5xl mb-4">🌍</div>
            <h2 className="text-2xl font-black text-gray-800 mb-2">
              Which languages?
            </h2>
            <p className="text-gray-500 mb-6">Pick languages you want to learn in!</p>
            
            <div className="grid grid-cols-1 gap-3">
              {[
                { id: 'english', label: 'English', emoji: '🇬🇧' },
                { id: 'hindi', label: 'हिंदी (Hindi)', emoji: '🇮🇳' },
                { id: 'kannada', label: 'ಕನ್ನಡ (Kannada)', emoji: '🏛️' },
              ].map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => toggleLanguage(lang.id)}
                  className={`flex items-center gap-3 px-5 py-4 rounded-2xl border-2 text-left transition-all ${
                    languages.includes(lang.id)
                      ? 'border-indigo-400 bg-indigo-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <span className="text-2xl">{lang.emoji}</span>
                  <span className="font-bold text-gray-700">{lang.label}</span>
                  {languages.includes(lang.id) && (
                    <span className="ml-auto text-indigo-500 font-bold">✓</span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setStep(1)}
                className="flex-1 border-2 border-gray-200 text-gray-600 font-bold py-4 rounded-2xl hover:bg-gray-50"
              >
                ← Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={languages.length === 0}
                className="flex-1 bg-indigo-500 text-white font-bold py-4 rounded-2xl disabled:opacity-40 hover:bg-indigo-600 active:scale-95"
              >
                Next →
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Avatar */}
        {step === 3 && (
          <div className="text-center">
            <div className="text-5xl mb-4">{avatar}</div>
            <h2 className="text-2xl font-black text-gray-800 mb-2">
              Pick your explorer!
            </h2>
            <p className="text-gray-500 mb-6">This is you in MindCraft!</p>
            
            <div className="grid grid-cols-4 gap-3">
              {avatars.map((av) => (
                <button
                  key={av}
                  onClick={() => setAvatar(av)}
                  className={`text-4xl p-3 rounded-2xl transition-all ${
                    avatar === av
                      ? 'bg-indigo-100 border-2 border-indigo-400 scale-110'
                      : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setStep(2)}
                className="flex-1 border-2 border-gray-200 text-gray-600 font-bold py-4 rounded-2xl hover:bg-gray-50"
              >
                ← Back
              </button>
              <button
                onClick={handleFinish}
                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold py-4 rounded-2xl hover:shadow-lg active:scale-95"
              >
                🚀 Let's Go!
              </button>
            </div>
          </div>
        )}

        {/* Step indicator */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px' }}>
          {[0, 1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                width: s === step ? '24px' : '8px',
                height: '8px',
                borderRadius: '4px',
                background: s === step ? '#6366f1' : '#d1d5db',
                transition: 'all 0.3s',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
