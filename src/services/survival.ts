/**
 * Survival system — manages hunger, warmth, health, and animals.
 * 
 * - Hunger drains slowly over time (1/10s)
 * - Warmth drains at night if no campfire/torch nearby
 * - Health drains when hunger=0 or warmth=0
 * - Eating food restores hunger
 * - Placing campfire/torch keeps warmth up at night
 * - Animals spawn and can be hunted with sword
 */

import { useGameStore, TOOLS } from '../store/gameStore'
import { getDayInfo, getEngine, isNearPlacedLight } from '../engine/initEngine'
import { FOOD_VALUES, RAW_FOODS } from './crafting'
import { playDrink, playEat } from './audio'
import { getNearestMonster, damageMonster } from './monsters'

let survivalInterval: ReturnType<typeof setInterval> | null = null
let deathShown = false
let drinkSoundReady = true
let nightTeachingShown = false

function getAgeDifficultyMultiplier(age?: number): number {
  if (!age || age <= 8) return 1       // Ages 6-8: easy
  if (age <= 11) return 1.5            // Ages 9-11: medium
  return 2                             // Ages 12-15: hard
}

/** Start the survival tick (call once when engine is ready) */
export function startSurvival(): void {
  if (survivalInterval) return

  survivalInterval = setInterval(() => {
    const state = useGameStore.getState()
    const player = state.player
    if (!player.profile) return // not playing yet

    let { health, hunger, warmth, thirst } = player
    const dayInfo = getDayInfo()
    const isNight = dayInfo.phase === 'Night'
    const difficultyMultiplier = getAgeDifficultyMultiplier(player.profile?.age)

    // Hunger drains slowly (~12 min from full to empty), but faster at night
    hunger = Math.max(0, hunger - (0.15 * difficultyMultiplier * (isNight ? 1.5 : 1)))

    // Thirst drains a bit faster (~10 min from full to empty)
    thirst = Math.max(0, thirst - (0.17 * difficultyMultiplier))

    // Check if near water (WATER block = id 7 in noa)
    const noa = getEngine()
    if (noa) {
      const pos = noa.ents.getPosition(noa.playerEntity)
      // Check blocks around player for water (range 4 so you can drink from edge)
      let nearWater = false
      for (let dx = -4; dx <= 4; dx++) {
        for (let dz = -4; dz <= 4; dz++) {
          for (let dy = -2; dy <= 1; dy++) {
            const blockId = noa.getBlock(Math.floor(pos[0]) + dx, Math.floor(pos[1]) + dy, Math.floor(pos[2]) + dz)
            if (blockId === 7) { nearWater = true; break }
          }
          if (nearWater) break
        }
        if (nearWater) break
      }
      if (nearWater) {
        const refilledThirst = Math.min(100, thirst + 5)
        if (refilledThirst > thirst && drinkSoundReady) {
          playDrink()
          state.addAchievement('survivor-hydrated')
          drinkSoundReady = false
        }
        thirst = refilledThirst
      } else {
        drinkSoundReady = true
      }
    }

    if (isNight && !nightTeachingShown) {
      window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
        detail: { message: '🌙 Night has fallen! Stay near your campfire to keep warm. Hunger drains faster at night, but questions give bonus XP!' }
      }))
      nightTeachingShown = true
    }
    if (!isNight) {
      nightTeachingShown = false
    }

    // Warmth at night
    if (isNight) {
      // Check if player is near a placed torch/campfire in the world
      const nearFire = isNearPlacedLight()
      if (nearFire) {
        warmth = Math.min(100, warmth + 1) // Near fire: warm up!
      } else {
        warmth = Math.max(0, warmth - 1.5) // No fire: freeze!
      }
    } else {
      // Daytime: warmth recovers
      warmth = Math.min(100, warmth + 2)
    }

    // Health effects
    if (hunger <= 0) {
      health = Math.max(0, health - (0.3 * difficultyMultiplier)) // starving (slow drain)
    } else if (hunger > 50) {
      health = Math.min(100, health + 0.2) // well-fed heals slowly
    }

    if (warmth <= 0) {
      health = Math.max(0, health - (0.5 * difficultyMultiplier)) // freezing
    }

    if (thirst <= 0) {
      health = Math.max(0, health - (0.4 * difficultyMultiplier)) // dehydration
    }

    state.updateSurvival(health, hunger, warmth, thirst)

    // Death check
    if (health <= 0 && !deathShown) {
      deathShown = true
      window.dispatchEvent(new CustomEvent('mindcraft:player-died'))
    }
  }, 3000) // tick every 3 seconds
}

/** Stop survival ticks */
export function stopSurvival(): void {
  if (survivalInterval) {
    clearInterval(survivalInterval)
    survivalInterval = null
    nightTeachingShown = false
  }
}

/** Eat a food item — returns true if eaten */
/** Eat a food item — returns true if eaten */
export function eatFood(itemName: string): boolean {
  const state = useGameStore.getState()
  const amount = (state.player.inventory[itemName] || 0)
  if (amount <= 0) return false

  // Teaching moment: can't eat raw meat!
  if (RAW_FOODS.includes(itemName)) {
    window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
      detail: { message: "⚠️ Raw meat can make you sick! Cook it on a campfire first! 🔥" }
    }))
    return false
  }

  const hungerRestore = FOOD_VALUES[itemName]
  if (!hungerRestore) {
    window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
      detail: { message: "🤔 That's not food! Try cooking meat or picking berries." }
    }))
    return false
  }

  state.removeFromInventory(itemName, 1)
  const newHunger = Math.min(100, state.player.hunger + hungerRestore)
  const newHealth = Math.min(100, state.player.health + (hungerRestore * 0.2))
  playEat()
  state.addAchievement('survivor-fed')
  state.updateSurvival(newHealth, newHunger, state.player.warmth, state.player.thirst)
  return true
}

/** Handle respawn after death */
export function handleRespawn(): void {
  const state = useGameStore.getState()
  state.respawn()
  deathShown = false

  // Teleport player to spawn
  import('../engine/initEngine').then(({ getEngine }) => {
    const noa = getEngine()
    if (noa) {
      const pos = noa.ents.getPosition(noa.playerEntity)
      noa.ents.setPosition(noa.playerEntity, [0, 20, 0])
    }
  })
}

// ─── Animal System ─────────────────────────────────────────────────
// Animals are simple noa entities that roam around

interface AnimalData {
  type: 'chicken' | 'cow' | 'pig'
  entityId: number
  emoji: string
  drop: string
}

const ANIMAL_TYPES = [
  { type: 'chicken' as const, emoji: '🐔', drop: 'raw_chicken', color: [0.95, 0.95, 0.9] },
  { type: 'cow' as const, emoji: '🐄', drop: 'raw_beef', color: [0.45, 0.3, 0.2] },
  { type: 'pig' as const, emoji: '🐷', drop: 'raw_pork', color: [0.95, 0.7, 0.7] },
]

const activeAnimals: AnimalData[] = []
let animalSpawnInterval: ReturnType<typeof setInterval> | null = null

/** Start spawning animals */
export function startAnimalSystem(): void {
  if (animalSpawnInterval) return

  // Spawn initial batch
  setTimeout(() => spawnAnimals(5), 3000)

  // Respawn animals periodically
  animalSpawnInterval = setInterval(() => {
    if (activeAnimals.length < 8) {
      spawnAnimals(3)
    }
  }, 30000) // check every 30s
}

async function spawnAnimals(count: number): Promise<void> {
  const noa = getEngine()
  if (!noa) { console.warn('[SPAWN] No engine'); return }

  const playerPos = noa.ents.getPosition(noa.playerEntity)
  const scene = noa.rendering.getScene()
  if (!scene) { console.warn('[SPAWN] No scene'); return }

  console.log('[SPAWN] Spawning', count, 'animals near player at', playerPos[0].toFixed(1), playerPos[2].toFixed(1))

  // Import Babylon from same package noa uses
  let bab: any
  try {
    bab = await import('@babylonjs/core')
  } catch (e) {
    console.warn('[SPAWN] Could not import @babylonjs/core:', e)
    bab = null
  }

  const isNight = getDayInfo().phase === 'Night'
  const minSpawnDistance = isNight ? 4 : 6
  const maxSpawnDistance = isNight ? 10 : 16

  for (let i = 0; i < count; i++) {
    const animalType = ANIMAL_TYPES[Math.floor(Math.random() * ANIMAL_TYPES.length)]
    const angle = Math.random() * Math.PI * 2
    const dist = minSpawnDistance + Math.random() * (maxSpawnDistance - minSpawnDistance)
    const x = playerPos[0] + Math.cos(angle) * dist
    const z = playerPos[2] + Math.sin(angle) * dist
    const y = 25

    try {
      const uid = `${animalType.type}_${Date.now()}_${i}`
      const bodyW = animalType.type === 'chicken' ? 0.35 : 0.6
      const bodyH = animalType.type === 'chicken' ? 0.4 : 0.6
      const bodyD = animalType.type === 'chicken' ? 0.35 : 0.8

      let bodyMesh: any = null

      if (bab && bab.MeshBuilder) {
        bodyMesh = bab.MeshBuilder.CreateBox(`abody_${uid}`, { width: bodyW, height: bodyH, depth: bodyD }, scene)

        const [r, g, b] = animalType.color
        const mat = new bab.StandardMaterial(`amat_${uid}`, scene)
        mat.diffuseColor = new bab.Color3(r, g, b)
        mat.specularColor = new bab.Color3(0.1, 0.1, 0.1)
        mat.emissiveColor = new bab.Color3(r * 0.15, g * 0.15, b * 0.15)
        bodyMesh.material = mat

        // Head
        const headSize = animalType.type === 'chicken' ? 0.22 : 0.35
        const headMesh = bab.MeshBuilder.CreateBox(`ahead_${uid}`, { size: headSize }, scene)
        headMesh.parent = bodyMesh
        headMesh.position.y = bodyH / 2 + headSize / 2
        headMesh.position.z = bodyD / 2
        headMesh.material = mat
      }

      const entW = animalType.type === 'chicken' ? 0.5 : 0.8
      const entH = animalType.type === 'chicken' ? 0.6 : 1.0

      const eid = noa.entities.add(
        [x, y, z],
        entW, entH,
        bodyMesh,
        [0, 0, 0],
        true,
        false,
      )

      // Simple AI: wander randomly
      const body = noa.ents.getPhysicsBody(eid)
      if (body) {
        body.gravityMultiplier = 1
        const wanderInterval = setInterval(() => {
          if (!noa.ents.hasPosition(eid)) {
            clearInterval(wanderInterval)
            return
          }
          const speed = 1.5
          body.velocity[0] = (Math.random() - 0.5) * speed
          body.velocity[2] = (Math.random() - 0.5) * speed
        }, 2000 + Math.random() * 3000)
      }

      activeAnimals.push({
        type: animalType.type,
        entityId: eid,
        emoji: animalType.emoji,
        drop: animalType.drop,
      })
      console.log('[SPAWN] Created', animalType.type, 'entity', eid, 'at', x.toFixed(1), y, z.toFixed(1), '| Total:', activeAnimals.length)
    } catch (e) {
      console.warn('Failed to spawn animal:', e)
    }
  }
}

/** Try to hunt an animal near the player. Returns true if hunted. */
export function tryHuntAnimal(): boolean {
  const noa = getEngine()
  if (!noa) {
    console.warn('[HUNT] No engine')
    return false
  }

  const state = useGameStore.getState()
  const activeTool = state.player.activeTool

  // Can't hunt bare-handed
  if (activeTool === 'hand') {
    window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
      detail: { message: '🗡️ You need a tool to hunt! Equip a sword for best results, or use a pickaxe in a pinch.' }
    }))
    return false
  }

  const isWeapon = ['wooden-sword', 'iron-sword', 'gold-sword', 'copper-sword', 'diamond-sword', 'bow'].includes(activeTool)
  const isPickaxe = activeTool.includes('pickaxe')

  // Pickaxes work but show a hint about swords being better
  if (!isWeapon && !isPickaxe) {
    window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
      detail: { message: '🗡️ Craft a sword for better hunting! Use the crafting table: planks + planks = Wooden Sword 🪵🗡️' }
    }))
    return false
  }

  // Swords have longer range; pickaxes are close-range only
  const huntRange = activeTool === 'bow' ? 14 : isWeapon ? 10 : 5

  if (activeAnimals.length === 0) {
    console.warn('[HUNT] No active animals in array')
    return false
  }

  const playerPos = noa.ents.getPosition(noa.playerEntity)
  console.log('[HUNT] Player at', playerPos[0].toFixed(1), playerPos[1].toFixed(1), playerPos[2].toFixed(1), '| Animals:', activeAnimals.length)

  for (let i = activeAnimals.length - 1; i >= 0; i--) {
    const animal = activeAnimals[i]
    try {
      if (!noa.ents.hasPosition(animal.entityId)) {
        console.warn('[HUNT] Animal', animal.type, 'has no position, removing')
        activeAnimals.splice(i, 1)
        continue
      }

      const animalPos = noa.ents.getPosition(animal.entityId)
      const dx = playerPos[0] - animalPos[0]
      const dy = playerPos[1] - animalPos[1]
      const dz = playerPos[2] - animalPos[2]
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
      console.log('[HUNT] Animal', animal.type, 'at dist', dist.toFixed(1), '| pos', animalPos[0].toFixed(1), animalPos[1].toFixed(1), animalPos[2].toFixed(1))

      if (dist < huntRange) {
        // Hunt this animal!
        noa.ents.deleteEntity(animal.entityId)
        activeAnimals.splice(i, 1)

        // Add drop to inventory
        state.addToInventory(animal.drop, 1)
        state.addAchievement('survivor-hunter')

        // Reduce tool durability — forces crafting more tools (= more questions)
        const toolBroke = !state.useTool()

        // Hint about swords when hunting with a pickaxe
        if (isPickaxe && !toolBroke) {
          window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
            detail: { message: '💡 Nice hunt! Craft a 🗡️ sword for longer range and better durability. Planks + Planks = Wooden Sword!' }
          }))
        }

        // Dispatch event for UI (Byte robot notification)
        const brokeMsg = toolBroke ? ' Your tool broke! Craft a new one.' : ''
        window.dispatchEvent(new CustomEvent('mindcraft:animal-hunted', {
          detail: { type: animal.type, drop: animal.drop, emoji: animal.emoji, toolBroke }
        }))
        if (toolBroke) {
          window.dispatchEvent(new CustomEvent('mindcraft:teaching-moment', {
            detail: { message: `⚠️ Your tool broke!${brokeMsg} Answer questions to get resources and craft more!` }
          }))
        }

        console.log('[HUNT] SUCCESS! Killed', animal.type, '→', animal.drop)
        return true
      }
    } catch (e) {
      console.warn('[HUNT] Error with animal', animal.type, e)
      activeAnimals.splice(i, 1)
    }
  }
  console.log('[HUNT] No animal in range')
  return false
}

/** Try to attack the nearest monster. Returns true if hit. */
export function tryAttackMonster(): boolean {
  const noa = getEngine()
  if (!noa) return false

  const state = useGameStore.getState()
  const activeTool = state.player.activeTool

  // Can't fight bare-handed
  if (activeTool === 'hand') return false

  const nearest = getNearestMonster()
  if (!nearest) return false

  // Weapons do more damage; pickaxes do less
  const isWeapon = ['wooden-sword', 'iron-sword', 'gold-sword', 'copper-sword', 'diamond-sword', 'bow'].includes(activeTool)
  const tool = TOOLS.find(t => t.id === activeTool)
  const baseDamage = tool?.power ?? 1
  const damage = isWeapon ? baseDamage + 1 : Math.max(1, baseDamage)

  const killed = damageMonster(nearest.entityId, damage)

  // Reduce tool durability
  state.useTool()

  // Play appropriate sound
  if (killed) {
    import('./audio').then(({ playMonsterDefeat }) => playMonsterDefeat())
  } else {
    import('./audio').then(({ playMonsterHit }) => playMonsterHit())
  }

  return true
}
