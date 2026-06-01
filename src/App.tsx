import { useCallback, useEffect, useRef, useState } from 'react'
import { useGameStore, TOOLS } from './store/gameStore'
import { Onboarding, type PlayerSetupData } from './ui/Onboarding'
import { StartScreen } from './ui/StartScreen'
import { HUD } from './ui/HUD'
import { QuestionOverlay } from './ui/QuestionOverlay'
import { RobotChat } from './ui/RobotChat'

import { ParentDashboard } from './ui/ParentDashboard'
import { TutorialOverlay } from './ui/TutorialOverlay'
import { SpellingChallenge } from './ui/SpellingChallenge'
import { SettingsPanel } from './ui/SettingsPanel'
import { Toolbar } from './ui/Toolbar'
import { CraftingTable } from './ui/CraftingTable'
import { DeathOverlay } from './ui/DeathOverlay'
import { generateQuestion, warmUpQuestionCache } from './services/aiEngine'
import { recordAnswer, getWeakAreas } from './services/patternEngine'
import { tryAttackMonster } from './services/survival'
import { startSession, endSession, setupAutoEndSession } from './services/sessionTracker'
import { BIOME_UNLOCK_LEVELS, generateDailyQuests, isBiomeUnlocked } from './services/progression'
import { playBlockBreak, playBlockPlace, playHunt, playLevelUp, playXP } from './services/audio'

type MindcraftWindow = Window & {
  __gameStore?: typeof useGameStore
  __tryHunt?: (typeof import('./services/survival'))['tryHuntAnimal']
  __tryAttackMonster?: (typeof import('./services/survival'))['tryAttackMonster']
}

function App() {
  const {
    hasOnboarded, isPlaying, player, showQuestion, pendingSavedPosition,
    setProfile, showQuestionOverlay,
    addXP, incrementStreak, resetStreak, setBiome, addBadge,
    addAchievement, incrementCorrectAnswers, incrementBlocksMined, incrementBiomeProgress,
    addToInventory, removeFromInventory, grantTool, setQuests, completeQuest,
    clearPendingSavedPosition,
  } = useGameStore()
  const canvasRef = useRef<HTMLDivElement>(null)
  const [engineReady, setEngineReady] = useState(false)
  const [showParentDash, setShowParentDash] = useState(false)
  const [showTutorial, setShowTutorial] = useState(false)
  const [showSpelling, setShowSpelling] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showCrafting, setShowCrafting] = useState(false)
  const [showDeath, setShowDeath] = useState(false)
  const [sessionId, setSessionId] = useState<number | null>(null)
  const [questionStartTime, setQuestionStartTime] = useState<number>(0)
  const interactedBlockPos = useRef<[number, number, number] | null>(null)
  const biomeCheckRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const sessionIdRef = useRef<number | null>(null)
  const generatingQuestion = useRef(false)
  const hasShownTutorial = useRef(false)
  const prevLevelRef = useRef(player.level)
  const lockedBiomeRef = useRef<string | null>(null)

  const notifyByte = useCallback((message: string) => {
    window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
      detail: { message },
    }))
  }, [])

  const unlockAchievement = useCallback((achievementId: string, message?: string) => {
    const state = useGameStore.getState()
    if (state.player.achievements.includes(achievementId)) return
    addAchievement(achievementId)
    if (message) notifyByte(`🏆 ${message}`)
  }, [addAchievement, notifyByte])

  const syncQuestProgress = useCallback((updater: (quests: typeof player.questLog, state: ReturnType<typeof useGameStore.getState>) => typeof player.questLog) => {
    const state = useGameStore.getState()
    const previousQuests = state.player.questLog
    if (previousQuests.length === 0) return

    const updatedQuests = updater(previousQuests, state).map((quest) => {
      const target = quest.target ?? 1
      const progress = Math.min(target, quest.progress ?? 0)
      return {
        ...quest,
        target,
        progress,
        completed: quest.completed || progress >= target,
      }
    })

    setQuests(updatedQuests)
    updatedQuests.forEach((quest) => {
      const previousQuest = previousQuests.find((item) => item.id === quest.id)
      if (quest.completed && !previousQuest?.completed) {
        completeQuest(quest.id)
        notifyByte(`✅ Daily quest complete: ${quest.title}!`)
      }
    })
  }, [completeQuest, notifyByte, setQuests, player.questLog])

  const handleAchievementChecks = useCallback((details?: { visitedBiome?: string; streak?: number; correctAnswers?: number; blocksMined?: number }) => {
    const state = useGameStore.getState().player
    const streak = details?.streak ?? state.streak
    const correctAnswers = details?.correctAnswers ?? state.correctAnswers
    const blocksMined = details?.blocksMined ?? state.blocksMined

    if (details?.visitedBiome && details.visitedBiome !== 'hub') {
      const biomeTitles: Record<string, string> = {
        math: 'Math Mountain',
        science: 'Science Jungle',
        logic: 'Logic Labyrinth',
        language: 'Word Kingdom',
      }
      const biomeTitle = biomeTitles[details.visitedBiome] ?? 'Mystery Biome'
      unlockAchievement(`explorer-${details.visitedBiome}`, `${biomeTitle} explorer unlocked!`)
    }

    if (correctAnswers >= 5) unlockAchievement('scholar-5', 'Quick Learner unlocked!')
    if (correctAnswers >= 15) unlockAchievement('scholar-15', 'Knowledge Keeper unlocked!')
    if (correctAnswers >= 30) unlockAchievement('scholar-30', 'Master Scholar unlocked!')
    if (blocksMined >= 10) unlockAchievement('builder-10', 'Block Starter unlocked!')
    if (blocksMined >= 25) unlockAchievement('builder-25', 'Master Builder unlocked!')
    if (streak >= 3) unlockAchievement('streak-3', 'On a Roll unlocked!')
    if (streak >= 5) unlockAchievement('streak-5', 'Hot Streak unlocked!')
    if (streak >= 10) unlockAchievement('streak-10', 'Legendary Mind unlocked!')
  }, [unlockAchievement])

  const handleStreakRewards = useCallback((streak: number) => {
    if (streak === 3) {
      addXP(5)
      notifyByte('🔥 3 streak reward: +5 bonus XP!')
      return
    }

    if (streak === 5) {
      const rewardTools = TOOLS.filter((tool) => tool.id !== 'hand')
      const rewardTool = rewardTools[Math.floor(Math.random() * rewardTools.length)]
      grantTool(rewardTool.id)
      notifyByte(`🛠️ 5 streak reward: Byte gifted you a ${rewardTool.emoji} ${rewardTool.name}!`)
      return
    }

    if (streak === 7) {
      addXP(20)
      notifyByte('🌟 7 streak reward: +20 bonus XP!')
      return
    }

    if (streak === 10) {
      addBadge('🏆')
      notifyByte('🏆 10 streak reward: you earned a special champion badge!')
    }
  }, [addBadge, addXP, grantTool, notifyByte])

  const handleOnboardingComplete = useCallback((data: PlayerSetupData) => {
    setProfile({
      name: data.name,
      age: data.age,
      grade: data.grade,
      languages: data.languages,
      avatar: data.avatar,
    })
  }, [setProfile])

  // Initialize voxel engine when game starts
  useEffect(() => {
    if (!isPlaying || !canvasRef.current) return

    const mindcraftWindow = window as MindcraftWindow

    // Expose store on window so the engine can read player state (e.g. selectedBlock)
    mindcraftWindow.__gameStore = useGameStore

    import('./engine/initEngine').then(({ initEngine, startDayNight }) => {
      initEngine(canvasRef.current!)
      startDayNight()
      // Start survival system + expose hunt function for engine
      import('./services/survival').then(({ startSurvival, startAnimalSystem, tryHuntAnimal }) => {
        startSurvival()
        startAnimalSystem()
        import('./services/monsters').then(({ startMonsterSystem }) => {
          startMonsterSystem()
        })
        mindcraftWindow.__tryHunt = tryHuntAnimal
        mindcraftWindow.__tryAttackMonster = tryAttackMonster
      })
      setEngineReady(true)
    }).catch((err) => {
      console.error('Failed to initialize voxel engine:', err)
      setEngineReady(true)
    })
  }, [isPlaying])

  useEffect(() => {
    if (!engineReady || !pendingSavedPosition) return

    import('./engine/initEngine').then(({ getEngine }) => {
      const noa = getEngine()
      if (!noa) return
      noa.ents.setPosition(noa.playerEntity, pendingSavedPosition)
      clearPendingSavedPosition()
    })
  }, [clearPendingSavedPosition, engineReady, pendingSavedPosition])

  // Start session and prefetch questions when game begins
  useEffect(() => {
    if (!isPlaying || !player.profile) return

    const age = player.profile.age
    warmUpQuestionCache(age)
    setQuests(generateDailyQuests())
    startSession(player.currentBiome).then(id => {
      sessionIdRef.current = id
      setSessionId(id)
    })
    setupAutoEndSession()

    // Show tutorial for first time
    if (!hasShownTutorial.current && !localStorage.getItem('mindcraft-tutorial-done')) {
      setShowTutorial(true)
      hasShownTutorial.current = true
    }

    return () => {
      if (sessionIdRef.current) {
        endSession(useGameStore.getState().player.xp, 0)
      }
    }
  }, [isPlaying, player.profile, setQuests])

  useEffect(() => {
    if (player.level > prevLevelRef.current) {
      playLevelUp()
      notifyByte(`⭐ Level up! You're now Level ${player.level}!`)
    }
    prevLevelRef.current = player.level
  }, [player.level, notifyByte])

  // Disable game inputs when any overlay is active
  const overlayActive = showQuestion || showSpelling || showTutorial || showParentDash || showSettings || showCrafting || showDeath
  useEffect(() => {
    if (!engineReady) return

    ;(async () => {
      const { getEngine } = await import('./engine/initEngine')
      const noa = getEngine()
      if (!noa) return
      // Enable/disable based on overlay state
      noa.inputs.disabled = overlayActive
    })()
  }, [overlayActive, engineReady])

  // Biome detection from player position
  useEffect(() => {
    if (!engineReady) return

    biomeCheckRef.current = setInterval(async () => {
      const { getEngine } = await import('./engine/initEngine')
      const noa = getEngine()
      if (!noa) return
      try {
        const entityApi = noa.entities ?? noa.ents
        const pos = entityApi.getPosition(noa.playerEntity)
        if (!pos) return
        const [x, , z] = pos
        const dist = Math.sqrt(x * x + z * z)
        let biome: 'hub' | 'math' | 'science' | 'logic' | 'language' = 'hub'
        if (dist >= 30) {
          const angle = Math.atan2(z, x)
          if (angle >= 0 && angle < Math.PI / 2) biome = 'math'
          else if (angle >= Math.PI / 2 && angle < Math.PI) biome = 'science'
          else if (angle >= -Math.PI && angle < -Math.PI / 2) biome = 'logic'
          else biome = 'language'
        }

        if (biome !== 'hub' && !isBiomeUnlocked(biome)) {
          const requiredLevel = BIOME_UNLOCK_LEVELS[biome] ?? 1
          // Push player back to hub center (not the edge where water is)
          entityApi.setPosition(noa.playerEntity, [0, 20, 0])
          setBiome('hub')
          if (lockedBiomeRef.current !== biome) {
            const biomeNames: Record<string, string> = {
              math: '⛰️ Math Mountain',
              science: '🌿 Science Jungle',
              logic: '🧩 Logic Labyrinth',
              language: '📖 Word Kingdom',
            }
            const biomeName = biomeNames[biome] || biome
            const currentLevel = useGameStore.getState().player.level
            const xpNeeded = requiredLevel * 500 - useGameStore.getState().player.xp
            notifyByte(
              `🔒 ${biomeName} needs Level ${requiredLevel}! You're Level ${currentLevel}. ` +
              `Answer questions on interactive blocks (🟦 cyan) to earn XP! Need ~${Math.max(0, xpNeeded)} more XP.`
            )
            lockedBiomeRef.current = biome
          }
          return
        }

        lockedBiomeRef.current = null
        const currentBiome = useGameStore.getState().player.currentBiome
        if (biome !== currentBiome) {
          setBiome(biome)
          handleAchievementChecks({ visitedBiome: biome })
        }
      } catch { /* noa not ready yet */ }
    }, 1000)

    return () => {
      if (biomeCheckRef.current) clearInterval(biomeCheckRef.current)
    }
  }, [engineReady, handleAchievementChecks, notifyByte, setBiome])

  // Listen for block interaction events → trigger questions
  useEffect(() => {
    if (!engineReady || !player.profile) return

    const handleBlockInteract = async (e: Event) => {
      // Use store directly to avoid stale closure
      if (useGameStore.getState().showQuestion) return
      // Prevent concurrent question generation
      if (generatingQuestion.current) return
      generatingQuestion.current = true

      try {
        // Save block position so we can remove it after answering
        const detail = (e as CustomEvent).detail
        if (detail?.position) {
          interactedBlockPos.current = detail.position as [number, number, number]
        }

        // In language biome, 30% chance of spelling challenge instead
        if (player.currentBiome === 'language' && Math.random() < 0.3) {
          setShowSpelling(true)
          document.exitPointerLock()
          return
        }

        // Hybrid subject selection:
        // - Hub: random subject from all 4
        // - Biomes: 80% primary subject, 20% surprise from another
        const allSubjects: Array<'math' | 'science' | 'logic' | 'language'> = ['math', 'science', 'logic', 'language']
        let subject: 'math' | 'science' | 'logic' | 'language'

        if (player.currentBiome === 'hub') {
          // Hub = mixed daily quests from all subjects
          subject = allSubjects[Math.floor(Math.random() * allSubjects.length)]
        } else {
          // 80% biome subject, 20% surprise from another
          if (Math.random() < 0.8) {
            subject = player.currentBiome as 'math' | 'science' | 'logic' | 'language'
          } else {
            const others = allSubjects.filter(s => s !== player.currentBiome)
            subject = others[Math.floor(Math.random() * others.length)]
          }
        }

        const weakAreas = await getWeakAreas()
        const { getAdaptiveDifficulty } = await import('./services/aiEngine')
        const adaptive = getAdaptiveDifficulty(subject)
        const currentState = useGameStore.getState()
        const question = await generateQuestion({
          age: player.profile!.age,
          subject,
          difficulty: adaptive.difficulty,
          strongTopics: adaptive.strongTopics,
          weakTopics: adaptive.weakTopics,
          weakAreas,
          streak: currentState.player.streak,
          level: currentState.player.level,
          correctAnswers: currentState.player.correctAnswers,
          bestStreak: currentState.player.bestStreak,
        })

        // Double-check no question was shown while we were generating
        if (useGameStore.getState().showQuestion) return

        setQuestionStartTime(Date.now())
        showQuestionOverlay(question)

        // Release pointer lock so kid can click answers
        document.exitPointerLock()
      } finally {
        generatingQuestion.current = false
      }
    }

    window.addEventListener('mindcraft:block-interact', handleBlockInteract)
    return () => window.removeEventListener('mindcraft:block-interact', handleBlockInteract)
  }, [engineReady, player.profile, player.currentBiome, player.streak])

  // Listen for monster events
  useEffect(() => {
    if (!engineReady) return

    const handleMonsterDefeated = (e: Event) => {
      const detail = (e as CustomEvent).detail
      const { incrementMonstersDefeated, addXP } = useGameStore.getState()
      incrementMonstersDefeated()
      addXP(15)
      playXP()
      notifyByte(`${detail.emoji} Defeated ${detail.monsterName}! +15 XP`)

      const state = useGameStore.getState()
      if (state.player.monstersDefeated === 1) {
        state.addAchievement('first-monster-defeated')
        state.addBadge('🗡️')
        notifyByte('🏆 Achievement: First Monster Defeated!')
      }
      if (state.player.monstersDefeated === 10) {
        state.addAchievement('night-warrior')
        state.addBadge('⚔️')
        notifyByte('🏆 Achievement: Night Warrior!')
      }

      syncQuestProgress((quests) => quests.map(quest => {
        if (quest.completed) return quest
        if (quest.kind === 'monsters-defeated') {
          return { ...quest, progress: (quest.progress ?? 0) + 1 }
        }
        return quest
      }))
    }

    const handleMonsterAttack = (e: Event) => {
      const detail = (e as CustomEvent).detail
      notifyByte(`${detail.monsterName} hit you! ❤️ -${detail.damage} HP. Fight back or find a torch! 🔦`)
    }

    window.addEventListener('mindcraft:monster-defeated', handleMonsterDefeated)
    window.addEventListener('mindcraft:monster-attack', handleMonsterAttack)
    return () => {
      window.removeEventListener('mindcraft:monster-defeated', handleMonsterDefeated)
      window.removeEventListener('mindcraft:monster-attack', handleMonsterAttack)
    }
  }, [engineReady, notifyByte, syncQuestProgress])

  // Handle question answered — record to pattern engine
  const handleQuestionAnswered = useCallback(async (isCorrect: boolean, userAnswer: string) => {
    const question = useGameStore.getState().currentQuestion

    if (question && sessionId) {
      const timeSpent = Date.now() - questionStartTime
      await recordAnswer(
        sessionId,
        question.subject,
        question.topic,
        question.question,
        userAnswer,
        question.options[question.correctIndex],
        isCorrect,
        timeSpent,
      )
    }

    if (interactedBlockPos.current) {
      import('./engine/initEngine').then(({ removeBlock }) => {
        removeBlock(interactedBlockPos.current!)
        interactedBlockPos.current = null
      })
    }

    syncQuestProgress((quests, state) => quests.map((quest) => {
      if (quest.completed) return quest
      const currentProgress = quest.progress ?? 0
      if (quest.kind === 'questions-total') {
        return { ...quest, progress: currentProgress + 1 }
      }
      if (quest.kind === 'biome-answers' && question && (quest.biome === question.subject || quest.biome === state.player.currentBiome)) {
        return { ...quest, progress: currentProgress + 1 }
      }
      if (quest.kind === 'streak') {
        return { ...quest, progress: Math.max(currentProgress, state.player.streak) }
      }
      return quest
    }))

    if (isCorrect) {
      playXP()
      incrementCorrectAnswers()
      if (question) {
        incrementBiomeProgress(question.subject)
      }

      const { getDayInfo } = await import('./engine/initEngine')
      if (getDayInfo().phase === 'Night') {
        addXP(5)
        notifyByte('🌙 Night bonus! +5 XP')
      }

      const updatedPlayer = useGameStore.getState().player
      const newCorrect = updatedPlayer.correctAnswers
      const streak = updatedPlayer.streak

      if (streak === 5) addBadge('🔥')
      if (streak === 10) addBadge('⚡')

      const newTool = TOOLS.find((tool) => tool.unlockedAt === newCorrect)
      if (newTool) {
        grantTool(newTool.id)
        addBadge(newTool.emoji)
        notifyByte(`🧰 Tool unlocked: ${newTool.emoji} ${newTool.name}!`)
      }

      handleStreakRewards(streak)
      handleAchievementChecks({ correctAnswers: newCorrect, streak })
    }

    if (question) {
      const { recordQuestionResult } = useGameStore.getState()
      recordQuestionResult(
        question.subject || 'math',
        question.topic || 'general',
        isCorrect,
        Date.now() - questionStartTime
      )
    }
  }, [addBadge, grantTool, handleAchievementChecks, handleStreakRewards, incrementBiomeProgress, incrementCorrectAnswers, notifyByte, questionStartTime, sessionId, syncQuestProgress])

  // Handle block breaking — check if tool is powerful enough
  useEffect(() => {
    if (!engineReady) return

    const handleBreakBlock = async (e: Event) => {
      const detail = (e as CustomEvent).detail
      const { blockName, position, hardness } = detail

      // Get current tool power
      const state = useGameStore.getState()
      const currentTool = TOOLS.find(t => t.id === state.player.activeTool)
      const toolPower = currentTool?.power ?? 0
      console.log('[BREAK] tool:', state.player.activeTool, 'power:', toolPower, 'hardness:', hardness)

      if (toolPower < hardness) {
        // Tool not strong enough — show message
        window.dispatchEvent(new CustomEvent('mindcraft:tool-weak', {
          detail: { needed: hardness, have: toolPower }
        }))
        return
      }

      // Use durability (may break the tool)
      const { useTool } = useGameStore.getState()
      useTool()

      // Break the block
      const { removeBlock } = await import('./engine/initEngine')
      removeBlock(position)
      playBlockBreak()

      // Add to inventory
      addToInventory(blockName, 1)
      incrementBlocksMined()
      const minedTotal = useGameStore.getState().player.blocksMined
      handleAchievementChecks({ blocksMined: minedTotal })
      syncQuestProgress((quests) => quests.map((quest) =>
        quest.kind === 'blocks-mined' && !quest.completed
          ? { ...quest, progress: (quest.progress ?? 0) + 1 }
          : quest
      ))

      // Bonus: breaking leaves has 30% chance to drop berries
      if (blockName === 'leaves' && Math.random() < 0.3) {
        addToInventory('berries', 1)
        window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
          detail: { message: "🫐 You found berries in the leaves! You can eat these!" }
        }))
      }
    }

    window.addEventListener('mindcraft:break-block', handleBreakBlock)
    return () => window.removeEventListener('mindcraft:break-block', handleBreakBlock)
  }, [addToInventory, engineReady, handleAchievementChecks, incrementBlocksMined, syncQuestProgress])

  // Handle block placement — right-click to place from inventory
  useEffect(() => {
    if (!engineReady) return

    const handlePlaceBlock = async (e: Event) => {
      const detail = (e as CustomEvent).detail
      const { position } = detail

      const state = useGameStore.getState()
      const blockToPlace = state.player.selectedBlock
      if (!blockToPlace || !state.player.inventory[blockToPlace]) return

      // Map block name back to block ID
      const blockNameToId: Record<string, number> = {
        grass: 1, dirt: 2, stone: 3, wood: 4, leaves: 5,
        sand: 6, gold_ore: 8, iron_ore: 9, bookshelf: 10,
        planks: 13, brick: 14, glass: 15, torch: 16,
        iron_ingot: 17, gold_ingot: 18, fence: 19, ladder: 20,
        gold_block: 21, iron_block: 22, campfire: 23,
        diamond_ore: 24, copper_ore: 25, crystal: 26, clay: 27, mushroom: 28, ice: 29,
      }
      const blockId = blockNameToId[blockToPlace]
      if (!blockId) return

      const { placeBlock } = await import('./engine/initEngine')
      placeBlock(blockId, position)
      removeFromInventory(blockToPlace, 1)
      playBlockPlace()
    }

    window.addEventListener('mindcraft:place-block', handlePlaceBlock)
    return () => window.removeEventListener('mindcraft:place-block', handlePlaceBlock)
  }, [engineReady, removeFromInventory])

  // Death event listener
  useEffect(() => {
    const handleDeath = () => setShowDeath(true)
    window.addEventListener('mindcraft:player-died', handleDeath)
    return () => window.removeEventListener('mindcraft:player-died', handleDeath)
  }, [])

  // Hunt animals when clicking near them
  useEffect(() => {
    if (!engineReady) return
    const handleHunt = async () => {
      const { tryHuntAnimal } = await import('./services/survival')
      tryHuntAnimal()
    }
    const handleAnimalHunted = () => {
      playHunt()
    }
    window.addEventListener('mindcraft:try-hunt', handleHunt)
    window.addEventListener('mindcraft:animal-hunted', handleAnimalHunted)
    return () => {
      window.removeEventListener('mindcraft:try-hunt', handleHunt)
      window.removeEventListener('mindcraft:animal-hunted', handleAnimalHunted)
    }
  }, [engineReady])

  // Show onboarding if first time
  if (!hasOnboarded) {
    return <Onboarding onComplete={handleOnboardingComplete} />
  }

  // Show start screen before game
  if (!isPlaying) {
    return <StartScreen onStart={() => {}} onParentDash={() => setShowParentDash(true)} />
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-black relative">
      {/* 3D Engine Container */}
      <div
        ref={canvasRef}
        id="noa-container"
        className="w-full h-full"
        style={{ cursor: 'crosshair' }}
      />

      {/* UI Overlays */}
      {engineReady && (
        <>
          <HUD onParentDash={() => setShowParentDash(true)} onSettings={() => setShowSettings(true)} />
          <Toolbar onCraft={() => setShowCrafting(true)} />
          <RobotChat />
          <QuestionOverlay onAnswered={handleQuestionAnswered} />
        </>
      )}

      {/* Tutorial */}
      {showTutorial && (
        <TutorialOverlay onDismiss={() => {
          setShowTutorial(false)
          localStorage.setItem('mindcraft-tutorial-done', 'true')
        }} />
      )}

      {/* Spelling Challenge */}
      {showSpelling && player.profile && (
        <SpellingChallenge
          age={player.profile.age}
          onComplete={(correct) => {
            setShowSpelling(false)
            if (correct) { addXP(15); incrementStreak() }
            else resetStreak()
          }}
        />
      )}

      {/* Parent Dashboard */}
      {showParentDash && (
        <ParentDashboard
          onClose={() => setShowParentDash(false)}
          playerName={player.profile?.name || 'Explorer'}
        />
      )}

      {/* Settings */}
      {showSettings && (
        <SettingsPanel onClose={() => setShowSettings(false)} />
      )}

      {/* Crafting Table */}
      {showCrafting && (
        <CraftingTable onClose={() => setShowCrafting(false)} />
      )}

      {/* Death / Respawn */}
      {showDeath && (
        <DeathOverlay
          xpLost={50}
          onRespawn={() => {
            import('./services/survival').then(({ handleRespawn }) => {
              handleRespawn()
              setShowDeath(false)
            })
          }}
        />
      )}

      {/* Loading state */}
      {!engineReady && isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-900 to-purple-900">
          <div className="text-center">
            <div className="text-6xl mb-4 animate-bounce">🧊</div>
            <h2 className="text-white text-2xl font-bold">Building your world...</h2>
            <p className="text-white/60 mt-2">Get ready to explore!</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
