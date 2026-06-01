import { useState, useEffect, useCallback } from 'react'
import { getCurriculumForAge } from '../learning/Curriculum'
import { PopupWrapper, PopupHeader, PopupBody } from './PopupWrapper'

interface SpellingChallengeProps {
  age: number
  onComplete: (correct: boolean) => void
}

// Word lists by age range
const wordsByAge: Record<string, string[]> = {
  '5-6': ['cat', 'dog', 'sun', 'hat', 'run', 'big', 'red', 'cup', 'box', 'pen'],
  '7-8': ['because', 'friend', 'school', 'would', 'people', 'through', 'thought', 'beautiful', 'different', 'together'],
  '9-10': ['necessary', 'separate', 'definitely', 'occurrence', 'environment', 'rhythm', 'conscience', 'privilege', 'restaurant', 'accommodate'],
  '11-12': ['entrepreneur', 'surveillance', 'questionnaire', 'consciousness', 'acknowledgement', 'pharmaceutical', 'miscellaneous', 'unprecedented', 'correspondence', 'unequivocally'],
}

function getWordsForAge(age: number): string[] {
  if (age <= 6) return wordsByAge['5-6']
  if (age <= 8) return wordsByAge['7-8']
  if (age <= 10) return wordsByAge['9-10']
  return wordsByAge['11-12']
}

export function SpellingChallenge({ age, onComplete }: SpellingChallengeProps) {
  const words = getWordsForAge(age)
  const [targetWord] = useState(() => words[Math.floor(Math.random() * words.length)])
  const [input, setInput] = useState('')
  const [showResult, setShowResult] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [hint, setHint] = useState('')
  const [attempts, setAttempts] = useState(0)

  // Generate a hint (show first letter, length, some letters)
  useEffect(() => {
    const masked = targetWord.split('').map((c, i) => {
      if (i === 0 || i === targetWord.length - 1) return c
      if (Math.random() < 0.3) return c
      return '_'
    }).join(' ')
    setHint(masked)
  }, [targetWord])

  const handleSubmit = useCallback(() => {
    const correct = input.toLowerCase().trim() === targetWord.toLowerCase()
    setIsCorrect(correct)
    setShowResult(true)

    if (!correct && attempts < 2) {
      // Allow retry
      setTimeout(() => {
        setShowResult(false)
        setInput('')
        setAttempts(a => a + 1)
        // Show more letters as hint
        const moreHint = targetWord.split('').map((c, i) => {
          if (i < attempts + 2 || i === targetWord.length - 1) return c
          if (Math.random() < 0.4 + attempts * 0.1) return c
          return '_'
        }).join(' ')
        setHint(moreHint)
      }, 2000)
    }
  }, [input, targetWord, attempts])

  const handleDone = () => {
    onComplete(isCorrect)
  }

  const headerGradient = showResult
    ? isCorrect ? '#4ade80' : '#fb923c'
    : 'linear-gradient(135deg, #facc15, #f97316)'

  return (
    <PopupWrapper maxWidth="440px" zIndex={100}>
      <PopupHeader
        title={showResult
          ? isCorrect ? '🎉 Perfect Spelling!' : '💪 Try Again!'
          : '✨ Spell the Magic Word!'}
        subtitle="Word Kingdom"
        gradient={headerGradient}
      />
      <PopupBody>
          {/* Word to spell */}
          <div className="text-center mb-6">
            <p className="text-gray-500 mb-2">🤖 Byte says: "Spell this word to cast a spell!"</p>
            <div className="bg-indigo-50 rounded-2xl px-6 py-4 border-2 border-indigo-200">
              <p className="text-2xl font-mono tracking-widest text-indigo-700">{hint}</p>
              <p className="text-sm text-indigo-400 mt-2">({targetWord.length} letters)</p>
            </div>
          </div>

          {/* Audio hint - say the word */}
          <button
            onClick={() => {
              const utterance = new SpeechSynthesisUtterance(targetWord)
              utterance.rate = 0.7
              speechSynthesis.speak(utterance)
            }}
            className="w-full mb-4 bg-blue-50 border-2 border-blue-200 text-blue-600 font-bold py-3 rounded-2xl hover:bg-blue-100 transition-all"
          >
            🔊 Hear the word
          </button>

          {/* Input */}
          {!showResult && (
            <div className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && input.trim() && handleSubmit()}
                placeholder="Type the word..."
                className="flex-1 text-xl font-bold border-b-4 border-indigo-300 focus:border-indigo-500 outline-none py-3 px-4 text-gray-800 text-center"
                autoFocus
                autoComplete="off"
                spellCheck={false}
              />
              <button
                onClick={handleSubmit}
                disabled={!input.trim()}
                className="bg-indigo-500 text-white font-bold px-6 py-3 rounded-2xl disabled:opacity-40 hover:bg-indigo-600 active:scale-95"
              >
                ✓
              </button>
            </div>
          )}

          {/* Result */}
          {showResult && (
            <div className={`rounded-xl p-4 ${isCorrect ? 'bg-green-50 border border-green-200' : 'bg-orange-50 border border-orange-200'}`}>
              {isCorrect ? (
                <div className="text-center">
                  <p className="text-green-700 font-bold text-lg">🌟 "{targetWord}" — You nailed it!</p>
                  <p className="text-green-600 text-sm mt-1">+15 XP! Your spell is cast! ✨</p>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-orange-700 font-bold">The correct spelling is: <span className="text-lg">{targetWord}</span></p>
                  {attempts < 2 && <p className="text-orange-500 text-sm mt-1">Try once more with an extra hint!</p>}
                </div>
              )}
            </div>
          )}

          {/* Done button (show after final result) */}
          {showResult && (isCorrect || attempts >= 2) && (
            <button
              onClick={handleDone}
              className="w-full mt-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold py-4 rounded-2xl text-lg hover:shadow-lg transition-all active:scale-95"
            >
              {isCorrect ? '🚀 Keep Exploring!' : '💪 Let\'s Go!'}
            </button>
          )}
        </PopupBody>
    </PopupWrapper>
  )
}
