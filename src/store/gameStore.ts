import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface PlayerProfile {
  name: string
  age: number
  grade: string
  languages: string[]
  avatar: string
}

export interface PlayerState {
  profile: PlayerProfile | null
  xp: number
  level: number
  badges: string[]
  achievements: string[]
  currentBiome: 'hub' | 'math' | 'science' | 'logic' | 'language'
  questLog: Quest[]
  streak: number
  bestStreak: number
  correctAnswers: number
  blocksMined: number
  monstersDefeated: number
  activeTool: string
  selectedBlock: string | null
  inventory: Record<string, number>
  toolDurability: Record<string, number>
  biomeProgress: Record<string, number>
  lastQuestDate: string | null
  // Survival stats (0-100)
  health: number
  hunger: number
  warmth: number
  thirst: number
  subjectStats: Record<string, { correct: number; total: number; avgTimeMs: number }>
}

export interface Quest {
  id: string
  title: string
  biome: string
  description: string
  completed: boolean
  kind?: 'biome-answers' | 'streak' | 'blocks-mined' | 'questions-total' | 'monsters-defeated'
  target?: number
  progress?: number
}

export interface Tool {
  id: string
  name: string
  emoji: string
  power: number // what blocks it can break (higher = stronger)
  unlockedAt: number // correct answers needed
  durability: number // max uses before breaking (0 = infinite)
}

export const TOOLS: Tool[] = [
  { id: 'hand', name: 'Hand', emoji: '✋', power: 0, unlockedAt: 0, durability: 0 },
  { id: 'wooden-pickaxe', name: 'Wooden Pickaxe', emoji: '🪓', power: 1, unlockedAt: 3, durability: 20 },
  { id: 'iron-pickaxe', name: 'Iron Pickaxe', emoji: '⛏️', power: 2, unlockedAt: 7, durability: 40 },
  { id: 'gold-pickaxe', name: 'Gold Pickaxe', emoji: '🔨', power: 3, unlockedAt: 12, durability: 60 },
  { id: 'diamond-pickaxe', name: 'Diamond Pickaxe', emoji: '💎', power: 4, unlockedAt: 20, durability: 100 },
  // Weapons — craft-only, never auto-unlock (unlockedAt: 999)
  { id: 'wooden-sword', name: 'Wooden Sword', emoji: '🪵🗡️', power: 1, unlockedAt: 999, durability: 15 },
  { id: 'iron-sword', name: 'Iron Sword', emoji: '🗡️', power: 2, unlockedAt: 999, durability: 30 },
  { id: 'gold-sword', name: 'Gold Sword', emoji: '⚔️', power: 3, unlockedAt: 999, durability: 25 },
  { id: 'bow', name: 'Bow', emoji: '🏹', power: 2, unlockedAt: 999, durability: 20 },
  { id: 'copper-pickaxe', name: 'Copper Pickaxe', emoji: '⛏️', power: 1, unlockedAt: 999, durability: 25 },
  { id: 'copper-sword', name: 'Copper Sword', emoji: '🗡️', power: 1, unlockedAt: 999, durability: 20 },
  { id: 'diamond-sword', name: 'Diamond Sword', emoji: '💎🗡️', power: 4, unlockedAt: 999, durability: 50 },
]

interface GameState {
  player: PlayerState
  isPlaying: boolean
  hasOnboarded: boolean
  showHUD: boolean
  showMenu: boolean
  showQuestion: boolean
  currentQuestion: QuestionData | null
  ttsEnabled: boolean
  pendingSavedPosition: [number, number, number] | null

  // Actions
  setProfile: (profile: PlayerProfile) => void
  startGame: () => void
  addXP: (amount: number) => void
  addBadge: (badge: string) => void
  addAchievement: (achievementId: string) => void
  setBiome: (biome: PlayerState['currentBiome']) => void
  toggleMenu: () => void
  showQuestionOverlay: (question: QuestionData) => void
  hideQuestionOverlay: () => void
  incrementStreak: () => void
  resetStreak: () => void
  incrementCorrectAnswers: () => void
  incrementBlocksMined: () => void
  incrementMonstersDefeated: () => void
  incrementBiomeProgress: (biome: string) => void
  setQuests: (quests: Quest[]) => void
  completeQuest: (questId: string) => void
  addToInventory: (blockType: string, amount: number) => void
  setActiveTool: (toolId: string) => void
  setSelectedBlock: (block: string | null) => void
  removeFromInventory: (blockType: string, amount: number) => void
  useTool: () => boolean // returns false if tool broke
  grantTool: (toolId: string) => void
  // Survival
  updateSurvival: (health: number, hunger: number, warmth: number, thirst: number) => void
  respawn: () => void
  recordQuestionResult: (subject: string, topic: string, correct: boolean, timeMs: number) => void
  saveGame: () => Promise<boolean>
  loadSavedGame: (playerName: string) => Promise<boolean>
  clearPendingSavedPosition: () => void
  newSession: () => void
  toggleTTS: () => void
}

export interface QuestionData {
  id: string
  question: string
  options: string[]
  correctIndex: number
  hint: string
  explanation: string
  subject: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
}

export const useGameStore = create<GameState>()(
  persist(
    (set) => ({
      player: {
        profile: null,
        xp: 0,
        level: 1,
        badges: [],
        achievements: [],
        currentBiome: 'hub',
        questLog: [],
        streak: 0,
        bestStreak: 0,
        correctAnswers: 0,
        blocksMined: 0,
        monstersDefeated: 0,
        activeTool: 'hand',
        selectedBlock: null,
        inventory: {},
        toolDurability: {},
        biomeProgress: {},
        lastQuestDate: null,
        health: 100,
        hunger: 100,
        warmth: 100,
        thirst: 100,
        subjectStats: {},
      },
      isPlaying: false,
      hasOnboarded: false,
      showHUD: true,
      showMenu: false,
      showQuestion: false,
      currentQuestion: null,
      ttsEnabled: true,
      pendingSavedPosition: null,

      setProfile: (profile) =>
        set((state) => ({
          player: { ...state.player, profile },
          hasOnboarded: true,
        })),

      startGame: () => set({ isPlaying: true }),

      addXP: (amount) =>
        set((state) => {
          const newXP = state.player.xp + amount
          const newLevel = Math.floor(newXP / 500) + 1
          return {
            player: { ...state.player, xp: newXP, level: newLevel },
          }
        }),

      addBadge: (badge) =>
        set((state) => ({
          player: {
            ...state.player,
            badges: [...state.player.badges, badge],
          },
        })),

      addAchievement: (achievementId) =>
        set((state) => ({
          player: {
            ...state.player,
            achievements: state.player.achievements.includes(achievementId)
              ? state.player.achievements
              : [...state.player.achievements, achievementId],
          },
        })),

      setBiome: (biome) =>
        set((state) => ({
          player: { ...state.player, currentBiome: biome },
        })),

      toggleMenu: () => set((state) => ({ showMenu: !state.showMenu })),

      showQuestionOverlay: (question) =>
        set({ showQuestion: true, currentQuestion: question }),

      hideQuestionOverlay: () =>
        set({ showQuestion: false, currentQuestion: null }),

      incrementStreak: () =>
        set((state) => {
          const streak = state.player.streak + 1
          return {
            player: {
              ...state.player,
              streak,
              bestStreak: Math.max(state.player.bestStreak, streak),
            },
          }
        }),

      resetStreak: () =>
        set((state) => ({
          player: { ...state.player, streak: 0 },
        })),

      incrementCorrectAnswers: () =>
        set((state) => ({
          player: { ...state.player, correctAnswers: state.player.correctAnswers + 1 },
        })),

      incrementBlocksMined: () =>
        set((state) => ({
          player: { ...state.player, blocksMined: state.player.blocksMined + 1 },
        })),

      incrementMonstersDefeated: () =>
        set((state) => ({
          player: { ...state.player, monstersDefeated: state.player.monstersDefeated + 1 },
        })),

      incrementBiomeProgress: (biome) =>
        set((state) => ({
          player: {
            ...state.player,
            biomeProgress: {
              ...state.player.biomeProgress,
              [biome]: (state.player.biomeProgress[biome] || 0) + 1,
            },
          },
        })),

      setQuests: (quests) =>
        set((state) => ({
          player: {
            ...state.player,
            questLog: quests.map((quest) => ({
              ...quest,
              progress: quest.progress ?? 0,
              target: quest.target ?? 1,
            })),
            lastQuestDate: new Date().toDateString(),
          },
        })),

      completeQuest: (questId) =>
        set((state) => ({
          player: {
            ...state.player,
            questLog: state.player.questLog.map((quest) =>
              quest.id === questId
                ? { ...quest, completed: true, progress: quest.target ?? quest.progress ?? 1 }
                : quest
            ),
          },
        })),

      addToInventory: (blockType, amount) =>
        set((state) => ({
          player: {
            ...state.player,
            inventory: {
              ...state.player.inventory,
              [blockType]: (state.player.inventory[blockType] || 0) + amount,
            },
          },
        })),

      setActiveTool: (toolId) =>
        set((state) => ({
          player: { ...state.player, activeTool: toolId, selectedBlock: null },
        })),

      setSelectedBlock: (block) =>
        set((state) => ({
          player: { ...state.player, selectedBlock: block },
        })),

      removeFromInventory: (blockType, amount) =>
        set((state) => {
          const current = state.player.inventory[blockType] || 0
          const newAmount = Math.max(0, current - amount)
          const newInventory = { ...state.player.inventory }
          if (newAmount === 0) {
            delete newInventory[blockType]
          } else {
            newInventory[blockType] = newAmount
          }
          return {
            player: {
              ...state.player,
              inventory: newInventory,
              selectedBlock: newAmount === 0 && state.player.selectedBlock === blockType ? null : state.player.selectedBlock,
            },
          }
        }),

      useTool: () => {
        const state = useGameStore.getState()
        const toolId = state.player.activeTool
        const tool = TOOLS.find(t => t.id === toolId)

        // Hand never breaks
        if (!tool || tool.durability === 0) return true

        const currentDurability = state.player.toolDurability[toolId] ?? tool.durability
        const newDurability = currentDurability - 1

        if (newDurability <= 0) {
          // Tool broke! Switch back to hand and remove from inventory
          set((s) => {
            const newDur = { ...s.player.toolDurability }
            delete newDur[toolId]
            // Remove the broken weapon/tool from inventory (underscore version)
            const invKey = toolId.replace(/-/g, '_')
            const newInventory = { ...s.player.inventory }
            const count = newInventory[invKey] || 0
            if (count <= 1) {
              delete newInventory[invKey]
            } else {
              newInventory[invKey] = count - 1
            }
            return {
              player: { ...s.player, activeTool: 'hand', toolDurability: newDur, inventory: newInventory },
            }
          })
          // Notify UI that tool broke
          window.dispatchEvent(new CustomEvent('mindcraft:tool-broke', {
            detail: { toolId, toolName: tool.name, toolEmoji: tool.emoji }
          }))
          return false
        }

        // Reduce durability
        set((s) => ({
          player: {
            ...s.player,
            toolDurability: { ...s.player.toolDurability, [toolId]: newDurability },
          },
        }))
        return true
      },

      grantTool: (toolId) => {
        const tool = TOOLS.find(t => t.id === toolId)
        if (!tool) return
        // Age-based durability: younger kids get more uses, older kids fewer (forces more questions)
        const age = useGameStore.getState().player.profile?.age ?? 10
        const ageMultiplier = age <= 8 ? 2 : age <= 11 ? 1.5 : 1
        const scaledDurability = Math.round(tool.durability * ageMultiplier)
        set((state) => ({
          player: {
            ...state.player,
            activeTool: toolId,
            toolDurability: { ...state.player.toolDurability, [toolId]: scaledDurability },
          },
        }))
      },

      updateSurvival: (health, hunger, warmth, thirst) =>
        set((state) => ({
          player: {
            ...state.player,
            health: Math.max(0, Math.min(100, health)),
            hunger: Math.max(0, Math.min(100, hunger)),
            warmth: Math.max(0, Math.min(100, warmth)),
            thirst: Math.max(0, Math.min(100, thirst)),
          },
        })),

      respawn: () =>
        set((state) => ({
          player: {
            ...state.player,
            health: 100,
            hunger: 80,
            warmth: 100,
            thirst: 80,
            xp: Math.max(0, state.player.xp - 50),
          },
        })),

      recordQuestionResult: (subject, topic, correct, timeMs) =>
        set((state) => {
          const key = `${subject}/${topic}`
          const prev = state.player.subjectStats[key] || { correct: 0, total: 0, avgTimeMs: 5000 }
          const newTotal = prev.total + 1
          const newCorrect = prev.correct + (correct ? 1 : 0)
          const newAvg = Math.round((prev.avgTimeMs * prev.total + timeMs) / newTotal)

          return {
            player: {
              ...state.player,
              subjectStats: {
                ...state.player.subjectStats,
                [key]: { correct: newCorrect, total: newTotal, avgTimeMs: newAvg },
              },
            },
          }
        }),

      saveGame: async () => {
        const { saveGame } = await import('../services/saveGame')
        return saveGame()
      },

      loadSavedGame: async (playerName) => {
        const [{ loadGame }, { getEngine }] = await Promise.all([
          import('../services/saveGame'),
          import('../engine/initEngine'),
        ])
        const savedGame = await loadGame(playerName)
        if (!savedGame) return false

        const noa = getEngine()
        if (noa && savedGame.position) {
          noa.ents.setPosition(noa.playerEntity, savedGame.position)
        }

        set(() => ({
          player: {
            ...savedGame.player,
            subjectStats: savedGame.player.subjectStats ?? {},
          },
          hasOnboarded: true,
          isPlaying: true,
          showHUD: true,
          showMenu: false,
          showQuestion: false,
          currentQuestion: null,
          pendingSavedPosition: noa ? null : savedGame.position,
        }))

        return true
      },

      clearPendingSavedPosition: () => set({ pendingSavedPosition: null }),

      newSession: () =>
        set(() => ({
          player: {
            profile: null,
            xp: 0,
            level: 1,
            badges: [],
            achievements: [],
            currentBiome: 'hub' as const,
            questLog: [],
            streak: 0,
            bestStreak: 0,
            correctAnswers: 0,
            blocksMined: 0,
            monstersDefeated: 0,
            activeTool: 'hand',
            selectedBlock: null,
            inventory: {},
            toolDurability: {},
            biomeProgress: {},
            lastQuestDate: null,
            health: 100,
            hunger: 100,
            warmth: 100,
            thirst: 100,
            subjectStats: {},
          },
          isPlaying: false,
          hasOnboarded: false,
          showHUD: true,
          showMenu: false,
          showQuestion: false,
          currentQuestion: null,
          pendingSavedPosition: null,
        })),

      toggleTTS: () => set((state) => ({ ttsEnabled: !state.ttsEnabled })),
    }),
    {
      name: 'mindcraft-game-state',
      version: 7,
      partialize: (state) => ({
        player: state.player,
        hasOnboarded: state.hasOnboarded,
        isPlaying: state.isPlaying,
        ttsEnabled: state.ttsEnabled,
        // Exclude transient UI state: showQuestion, currentQuestion, showHUD, showMenu
      }),
      migrate: (persistedState: any, version: number) => {
        if (version < 2) {
          const state = persistedState as any
          if (state.player) {
            state.player.correctAnswers = state.player.correctAnswers ?? 0
            state.player.activeTool = state.player.activeTool ?? 'hand'
            state.player.selectedBlock = state.player.selectedBlock ?? null
            state.player.inventory = state.player.inventory ?? {}
            state.player.toolDurability = state.player.toolDurability ?? {}
          }
        }
        if (version < 3) {
          const state = persistedState as any
          if (state.player) {
            state.player.biomeProgress = state.player.biomeProgress ?? {}
            state.player.lastQuestDate = state.player.lastQuestDate ?? null
          }
          // Remove any persisted transient UI state
          delete state.showQuestion
          delete state.currentQuestion
          delete state.showHUD
          delete state.showMenu
        }
        if (version < 4) {
          const state = persistedState as any
          if (state.player) {
            state.player.health = state.player.health ?? 100
            state.player.hunger = state.player.hunger ?? 100
            state.player.warmth = state.player.warmth ?? 100
            state.player.thirst = state.player.thirst ?? 100
          }
        }
        if (version < 5) {
          const state = persistedState as any
          if (state.player) {
            state.player.achievements = state.player.achievements ?? []
            state.player.bestStreak = state.player.bestStreak ?? state.player.streak ?? 0
            state.player.blocksMined = state.player.blocksMined ?? 0
            state.player.questLog = (state.player.questLog ?? []).map((quest: Quest) => ({
              ...quest,
              progress: quest.progress ?? 0,
              target: quest.target ?? 1,
            }))
          }
        }
        if (version < 6) {
          const state = persistedState as any
          if (state.player) {
            state.player.subjectStats = state.player.subjectStats ?? {}
          }
        }
        if (version < 7) {
          const state = persistedState as any
          if (state.player) {
            state.player.monstersDefeated = state.player.monstersDefeated ?? 0
          }
        }
        return persistedState
      },
    }
  )
)
