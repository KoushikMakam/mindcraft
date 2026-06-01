import { useState, useEffect, useCallback } from 'react'
import { useGameStore } from '../store/gameStore'
import { playCorrectAnswer, playWrongAnswer } from '../services/audio'

function speak(text: string) {
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text.replace(/[🔴🟡🧩🐱🐶🍎🍕⏰🌟🧸🔢🎲🧮📐📊📈🌈☀️🌱🧲💧⚡🪐🦁🔬⚗️🤖🧠🗺️💻🔤🎵📝📖🔀✍️📚🧑‍🚀🧙‍♂️🦸‍♀️🐕🐈🐟🐇🔵🟢]/g, ''))
  utterance.rate = 0.85
  utterance.pitch = 1.1
  const voices = window.speechSynthesis.getVoices()
  const preferred = voices.find(v => v.lang.startsWith('en') && v.name.includes('Female')) 
    || voices.find(v => v.lang.startsWith('en'))
  if (preferred) utterance.voice = preferred
  window.speechSynthesis.speak(utterance)
}

interface QuestionOverlayProps {
  onAnswered?: (isCorrect: boolean, userAnswer: string) => void
}

export function QuestionOverlay({ onAnswered }: QuestionOverlayProps) {
  const { showQuestion, currentQuestion, hideQuestionOverlay, addXP, incrementStreak, resetStreak, ttsEnabled } = useGameStore()
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [showHint, setShowHint] = useState(false)
  // Local voice toggle — inherits from global default, resets each popup
  const [voiceOn, setVoiceOn] = useState(ttsEnabled)

  // Reset local voice state to match global when a new question appears
  useEffect(() => {
    if (showQuestion) setVoiceOn(ttsEnabled)
  }, [showQuestion, ttsEnabled])

  // Force release pointer lock and block game fire when overlay shows
  useEffect(() => {
    if (showQuestion) {
      document.exitPointerLock()
      ;(window as any).__mindcraftOverlayOpen = true
    } else {
      ;(window as any).__mindcraftOverlayOpen = false
    }
    return () => { ;(window as any).__mindcraftOverlayOpen = false }
  }, [showQuestion])

  // Auto-read question aloud for young kids (if voice on for this popup)
  useEffect(() => {
    if (showQuestion && currentQuestion && voiceOn) {
      const fullText = `${currentQuestion.question}. The options are: ${currentQuestion.options.map((o, i) => `${String.fromCharCode(65 + i)}, ${o}`).join('. ')}`
      speak(fullText)
    }
    return () => window.speechSynthesis.cancel()
  }, [showQuestion, currentQuestion, voiceOn])

  const readAloud = useCallback((text: string) => speak(text), [])

  if (!showQuestion || !currentQuestion) return null

  const handleAnswer = (index: number) => {
    setSelectedAnswer(index)
    setShowResult(true)

    const isCorrect = index === currentQuestion.correctIndex
    // Read result aloud
    if (voiceOn) {
      if (isCorrect) {
        speak("Amazing! That's correct! Plus 10 XP!")
      } else {
        speak(`Almost! ${currentQuestion.explanation}`)
      }
    }
    if (isCorrect) {
      playCorrectAnswer()
      addXP(10)
      incrementStreak()
    } else {
      playWrongAnswer()
      resetStreak()
    }

    // Report to pattern engine
    onAnswered?.(isCorrect, currentQuestion.options[index])
  }

  const handleClose = () => {
    setSelectedAnswer(null)
    setShowResult(false)
    setShowHint(false)
    hideQuestionOverlay()
  }

  const isCorrect = selectedAnswer === currentQuestion.correctIndex

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-auto"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', cursor: 'default', padding: '24px' }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: '24px',
          maxWidth: '440px',
          width: '100%',
          overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(0,0,0,0.3), 0 0 0 1px rgba(0,0,0,0.05)',
          cursor: 'default',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 28px',
            background: showResult
              ? isCorrect ? '#4ade80' : '#fb923c'
              : 'linear-gradient(135deg, #6366f1, #a855f7)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: '#fff', fontWeight: 800, fontSize: '20px' }}>
              {showResult
                ? isCorrect ? '🎉 Amazing!' : '💪 Almost!'
                : '🤔 Challenge Time!'}
            </span>
            <span style={{
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '20px',
              padding: '4px 12px',
              color: '#fff',
              fontSize: '12px',
              fontWeight: 600,
            }}>
              {currentQuestion.subject} • {currentQuestion.topic}
            </span>
          </div>
        </div>

        {/* Question body */}
        <div style={{ padding: '24px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '20px' }}>
            <p style={{ fontSize: '17px', fontWeight: 600, color: '#1f2937', lineHeight: 1.5, flex: 1 }}>
              {currentQuestion.question}
            </p>
            <button
              onClick={() => {
                if (voiceOn) {
                  window.speechSynthesis.cancel()
                  setVoiceOn(false)
                } else {
                  setVoiceOn(true)
                  readAloud(currentQuestion.question + '. The options are: ' + currentQuestion.options.map((o, i) => `${String.fromCharCode(65 + i)}, ${o}`).join('. '))
                }
              }}
              style={{
                background: voiceOn ? '#eef2ff' : '#fef2f2',
                border: `2px solid ${voiceOn ? '#c7d2fe' : '#fca5a5'}`,
                borderRadius: '12px',
                padding: '8px 10px', cursor: 'pointer', fontSize: '20px', flexShrink: 0,
              }}
              title={voiceOn ? 'Voice on — click to mute' : 'Voice off — click to hear'}
            >
              {voiceOn ? '🔊' : '🔇'}
            </button>
          </div>

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {currentQuestion.options.map((option, index) => {
              let bg = '#fff'
              let border = '2px solid #e5e7eb'
              if (showResult) {
                if (index === currentQuestion.correctIndex) {
                  bg = '#f0fdf4'; border = '2px solid #4ade80'
                } else if (index === selectedAnswer && !isCorrect) {
                  bg = '#fff7ed'; border = '2px solid #fb923c'
                } else {
                  bg = '#fafafa'; border = '2px solid #f3f4f6'
                }
              }

              return (
                <button
                  key={index}
                  onClick={() => !showResult && handleAnswer(index)}
                  disabled={showResult}
                  style={{
                    width: '100%',
                    textAlign: 'left' as const,
                    padding: '14px 18px',
                    borderRadius: '14px',
                    fontWeight: 500,
                    fontSize: '15px',
                    background: bg,
                    border,
                    cursor: showResult ? 'default' : 'pointer',
                    transition: 'all 0.15s',
                    opacity: showResult && index !== currentQuestion.correctIndex && index !== selectedAnswer ? 0.5 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!showResult) {
                      e.currentTarget.style.borderColor = '#818cf8'
                      e.currentTarget.style.background = '#eef2ff'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!showResult) {
                      e.currentTarget.style.borderColor = '#e5e7eb'
                      e.currentTarget.style.background = '#fff'
                    }
                  }}
                >
                  <span style={{ marginRight: '8px', color: '#818cf8', fontWeight: 700 }}>
                    {String.fromCharCode(65 + index)}.
                  </span>
                  {option}
                </button>
              )
            })}
          </div>

          {/* Hint */}
          {!showResult && (
            <button
              onClick={() => setShowHint(true)}
              style={{
                marginTop: '16px',
                color: '#6366f1',
                fontWeight: 500,
                fontSize: '14px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              🤖 Ask Robot Buddy for a hint
            </button>
          )}
          {showHint && !showResult && (
            <div style={{
              marginTop: '12px',
              background: '#eef2ff',
              borderRadius: '12px',
              padding: '14px',
              border: '1px solid #c7d2fe',
            }}>
              <p style={{ color: '#4338ca', fontSize: '14px' }}>
                <span style={{ fontWeight: 700 }}>🤖 Robot says:</span> {currentQuestion.hint}
              </p>
            </div>
          )}

          {/* Result feedback */}
          {showResult && (
            <div style={{
              marginTop: '16px',
              borderRadius: '12px',
              padding: '14px',
              background: isCorrect ? '#f0fdf4' : '#fff7ed',
              border: `1px solid ${isCorrect ? '#bbf7d0' : '#fed7aa'}`,
            }}>
              <p style={{ color: isCorrect ? '#15803d' : '#c2410c', fontWeight: 500, fontSize: '14px' }}>
                {isCorrect
                  ? '🤖 Robot says: "You\'re brilliant! +10 XP! Keep exploring!"'
                  : `🤖 Robot says: "${currentQuestion.explanation} Let's try another one soon!"`}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        {showResult && (
          <div style={{ padding: '0 28px 24px' }}>
            <button
              onClick={handleClose}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                color: '#fff',
                fontWeight: 700,
                padding: '14px',
                borderRadius: '14px',
                fontSize: '16px',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 8px 25px rgba(99,102,241,0.4)' }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none' }}
            >
              {isCorrect ? '🚀 Keep Exploring!' : '💪 Let\'s Go!'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
