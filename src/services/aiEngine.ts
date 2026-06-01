/**
 * AI Question Engine — Uses Azure OpenAI to generate age-appropriate questions
 * Falls back to static question bank when API unavailable
 */

import { getAIPromptContext } from '../learning/Curriculum'
import { useGameStore, type QuestionData } from '../store/gameStore'
import { getStaticQuestion } from './questionBank'

const AZURE_KEY = import.meta.env.VITE_AZURE_OPENAI_KEY as string
const AZURE_ENDPOINT = import.meta.env.VITE_AZURE_OPENAI_ENDPOINT as string
const AZURE_DEPLOYMENT = import.meta.env.VITE_AZURE_OPENAI_DEPLOYMENT as string
const API_VERSION = '2024-02-01'

// Use Vite dev-server proxy to avoid CORS; fall back to direct URL in production
const API_URL = AZURE_ENDPOINT && AZURE_DEPLOYMENT
  ? (import.meta.env.DEV
      ? `/api/openai/openai/deployments/${AZURE_DEPLOYMENT}/chat/completions?api-version=${API_VERSION}`
      : `${AZURE_ENDPOINT}/openai/deployments/${AZURE_DEPLOYMENT}/chat/completions?api-version=${API_VERSION}`)
  : ''

interface GenerateOptions {
  age: number
  subject: 'math' | 'science' | 'logic' | 'language'
  topic?: string
  difficulty?: 'easy' | 'medium' | 'hard'
  weakAreas?: string[]
  strongTopics?: string[]
  weakTopics?: string[]
  streak?: number
  level?: number
  correctAnswers?: number
  bestStreak?: number
}

// Pre-fetch queue to avoid lag
let questionQueue: QuestionData[] = []
let isFetching = false

export function getAdaptiveDifficulty(subject: string): { difficulty: 'easy' | 'medium' | 'hard'; strongTopics: string[]; weakTopics: string[] } {
  const state = useGameStore.getState()
  const stats = state.player.subjectStats
  const streak = state.player.streak
  const level = state.player.level

  const strongTopics: string[] = []
  const weakTopics: string[] = []
  let totalCorrect = 0
  let totalQuestions = 0

  for (const [key, stat] of Object.entries(stats)) {
    if (!key.startsWith(subject + '/')) continue
    const topic = key.split('/')[1]
    totalCorrect += stat.correct
    totalQuestions += stat.total
    const accuracy = stat.total >= 3 ? stat.correct / stat.total : 0.5
    if (accuracy >= 0.8 && stat.total >= 3) strongTopics.push(topic)
    if (accuracy < 0.4 && stat.total >= 3) weakTopics.push(topic)
  }

  const overallAccuracy = totalQuestions >= 5 ? totalCorrect / totalQuestions : 0.5

  // Factor in streak and level alongside accuracy
  let difficulty: 'easy' | 'medium' | 'hard' = 'easy'
  if (streak >= 5 || (overallAccuracy >= 0.8 && level >= 3)) {
    difficulty = 'hard'
  } else if (streak >= 3 || overallAccuracy >= 0.6 || level >= 2) {
    difficulty = 'medium'
  } else {
    difficulty = 'easy'
  }

  // If on a losing streak (0 streak after answering wrong), drop difficulty
  if (streak === 0 && totalQuestions > 3 && overallAccuracy < 0.4) {
    difficulty = 'easy'
  }

  return { difficulty, strongTopics, weakTopics }
}

export async function generateQuestion(options: GenerateOptions): Promise<QuestionData> {
  // Try from pre-fetched queue first
  const requestedDifficulty = options.difficulty || 'medium'
  const queued = questionQueue.find(q => q.subject === options.subject && q.difficulty === requestedDifficulty)
  if (queued) {
    questionQueue = questionQueue.filter(q => q !== queued)
    prefetchQuestions(options) // refill queue in background
    return queued
  }

  // Try AI generation (with one retry)
  if (AZURE_KEY && API_URL) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const question = await fetchFromAI(options)
        if (question) return question
      } catch (err) {
        console.warn(`AI question generation attempt ${attempt + 1} failed:`, err)
      }
    }
  }

  // Last resort fallback to static bank
  console.warn('[AI] All LLM attempts failed, using static question bank')
  return getStaticQuestion(options.subject, options.difficulty || 'medium', options.age)
}

async function fetchFromAI(options: GenerateOptions): Promise<QuestionData | null> {
  const context = getAIPromptContext(options.age, options.subject, options.topic)

  const weakAreaHint = options.weakAreas?.length
    ? `\nFocus on these weak areas the student struggles with: ${options.weakAreas.join(', ')}`
    : ''
  const strongTopicHint = options.strongTopics?.length
    ? `\nStudent is strong in: ${options.strongTopics.join(', ')} — give them harder variants or related advanced topics.`
    : ''
  const weakTopicHint = options.weakTopics?.length
    ? `\nStudent is weak in: ${options.weakTopics.join(', ')} — give simpler versions with more context clues.`
    : ''

  const playerContext = `
Student profile:
- Age: ${options.age} years old
- Level: ${options.level ?? 1}
- Current streak: ${options.streak ?? 0} correct answers in a row
- Best streak: ${options.bestStreak ?? 0}
- Total correct answers: ${options.correctAnswers ?? 0}
- Difficulty: ${options.difficulty || 'medium'}

Adapt the question based on these stats:
- High streak (5+): Make it challenging — multi-step problems, tricky distractors
- Medium streak (3-4): Moderate challenge — introduce new concepts
- Low/no streak: Keep it encouraging — give confidence-building questions
- Higher levels mean the student has more experience — avoid overly simple questions for level 3+
- Always match the question complexity to the student's age`

  const systemPrompt = `You are a fun, encouraging educational question generator for kids.
Generate a single multiple-choice question with exactly 4 options.
${context}
${playerContext}
${weakAreaHint}
${strongTopicHint}
${weakTopicHint}

IMPORTANT: 
- Make it fun and engaging (use emojis, relatable scenarios)
- No scary or stressful language
- Give a helpful hint that doesn't give away the answer
- The explanation should teach, not just state the answer
- CRITICAL: "correctIndex" MUST point to the actually correct answer in the "options" array (0-based index). Double-check your math before responding. The option at correctIndex must be the right answer.
- Always place the correct answer randomly among the 4 options (not always first)
- Make distractors plausible but clearly wrong if you understand the concept

Respond ONLY with valid JSON in this exact format:
{
  "question": "the question text",
  "options": ["option A", "option B", "option C", "option D"],
  "correctIndex": 0,
  "hint": "a helpful hint",
  "explanation": "why the answer is correct - teach the concept",
  "topic": "specific topic name"
}`

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': AZURE_KEY,
    },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Generate a ${options.difficulty || 'medium'} ${options.subject} question.` },
      ],
      temperature: 0.9,
      max_tokens: 400,
    }),
  })

  if (!response.ok) return null

  const data = await response.json()
  const content = data.choices?.[0]?.message?.content

  if (!content) return null

  try {
    const parsed = JSON.parse(content)
    let correctIndex = parsed.correctIndex

    // Validate correctIndex is in range
    if (typeof correctIndex !== 'number' || correctIndex < 0 || correctIndex >= parsed.options.length) {
      correctIndex = 0
    }

    // Auto-fix: if explanation mentions a number that matches a different option, fix the index
    if (parsed.explanation && parsed.options) {
      const explanation = parsed.explanation.toLowerCase()
      // Extract numbers from explanation that look like final answers
      const answerMatch = explanation.match(/(?:the answer is|total is|equals|result is|gives you|you have|left with|that'?s)\s+(\d+)/i)
      if (answerMatch) {
        const expectedAnswer = answerMatch[1]
        const matchingIdx = parsed.options.findIndex((opt: string) =>
          String(opt).trim() === expectedAnswer
        )
        if (matchingIdx !== -1 && matchingIdx !== correctIndex) {
          console.warn('[AI] Fixed correctIndex:', correctIndex, '→', matchingIdx, 'based on explanation')
          correctIndex = matchingIdx
        }
      }
    }

    return {
      id: `ai_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      question: parsed.question,
      options: parsed.options,
      correctIndex,
      hint: parsed.hint,
      explanation: parsed.explanation,
      subject: options.subject,
      topic: parsed.topic || options.topic || options.subject,
      difficulty: options.difficulty || 'medium',
    }
  } catch {
    return null
  }
}

/**
 * Pre-fetch questions in background so they're ready instantly.
 * Uses _fetchSingle internally to avoid consuming existing queue items.
 */
export async function prefetchQuestions(options: GenerateOptions): Promise<void> {
  if (isFetching) return
  isFetching = true

  try {
    const subjects: Array<'math' | 'science' | 'logic' | 'language'> = ['math', 'science', 'logic', 'language']
    const promises = subjects.map(subject =>
      _fetchSingle({ ...options, subject }).catch(() => null)
    )
    const results = await Promise.allSettled(promises)
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        // Only add if we don't already have one for this subject+difficulty
        const q = result.value
        const exists = questionQueue.some(
          existing => existing.subject === q.subject && existing.difficulty === q.difficulty
        )
        if (!exists) {
          questionQueue.push(q)
        }
      }
    }
  } finally {
    isFetching = false
  }
}

/**
 * Internal: generate a single question (AI → static fallback) without touching the queue.
 */
async function _fetchSingle(options: GenerateOptions): Promise<QuestionData> {
  if (AZURE_KEY && API_URL) {
    try {
      const question = await fetchFromAI(options)
      if (question) return question
    } catch (err) {
      console.warn('AI question generation failed, using fallback:', err)
    }
  }
  return getStaticQuestion(options.subject, options.difficulty || 'medium', options.age)
}

/**
 * Warm up the question cache when game starts — cache all difficulty levels
 */
export function warmUpQuestionCache(age: number): void {
  const subjects: Array<'math' | 'science' | 'logic' | 'language'> = ['math', 'science', 'logic', 'language']
  const difficulties: Array<'easy' | 'medium' | 'hard'> = ['easy', 'medium', 'hard']
  for (const subject of subjects) {
    const difficulty = difficulties[Math.floor(Math.random() * difficulties.length)]
    _fetchSingle({ age, subject, difficulty })
      .then(q => {
        const exists = questionQueue.some(
          existing => existing.subject === q.subject && existing.difficulty === q.difficulty
        )
        if (!exists) questionQueue.push(q)
      })
      .catch(() => {})
  }
}
