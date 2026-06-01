import { useGameStore } from '../store/gameStore'
import { getDayInfo, getEngine } from '../engine/initEngine'

interface MonsterType {
  id: string
  name: string
  emoji: string
  health: number
  damage: number
  speed: number
  drops: string
  minAge: number
  color: [number, number, number]
}

interface MonsterState {
  type: MonsterType
  entityId: number
  currentHealth: number
  lastAttackTime: number
  wanderInterval: ReturnType<typeof setInterval> | null
}

const MONSTER_TYPES: MonsterType[] = [
  {
    id: 'gloopy',
    name: 'Gloopy',
    emoji: '🟢',
    health: 2,
    damage: 5,
    speed: 0.75,
    drops: 'slime_ball',
    minAge: 5,
    color: [0.3, 0.95, 0.4],
  },
  {
    id: 'bone-buddy',
    name: 'Bone Buddy',
    emoji: '💀',
    health: 3,
    damage: 8,
    speed: 1,
    drops: 'bone',
    minAge: 7,
    color: [0.96, 0.96, 1],
  },
  {
    id: 'shadow-puff',
    name: 'Shadow Puff',
    emoji: '👻',
    health: 4,
    damage: 10,
    speed: 1.35,
    drops: 'shadow_dust',
    minAge: 9,
    color: [0.72, 0.35, 0.98],
  },
]

const activeMonsters: Map<number, MonsterState> = new Map()
let monsterTickInterval: ReturnType<typeof setInterval> | null = null
let spawnInterval: ReturnType<typeof setInterval> | null = null

const MAX_MONSTERS = 5
const TORCH_BLOCK_ID = 16
const CAMPFIRE_BLOCK_ID = 23

function getMonsterTypesForAge(age: number): MonsterType[] {
  if (age <= 8) {
    return MONSTER_TYPES.filter((type) => type.id === 'gloopy')
  }
  return MONSTER_TYPES.filter((type) => age >= type.minAge)
}

function getDamageMultiplierForAge(age: number): number {
  if (age <= 8) return 0.5
  if (age <= 10) return 1
  return 1.25
}

function isMonsterNearLight(monsterPos: number[], radius = 14): boolean {
  const noa = getEngine()
  if (!noa) return false

  const baseX = Math.floor(monsterPos[0])
  const baseY = Math.floor(monsterPos[1])
  const baseZ = Math.floor(monsterPos[2])

  for (let dx = -radius; dx <= radius; dx++) {
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dy = -2; dy <= 3; dy++) {
        const blockId = noa.getBlock(baseX + dx, baseY + dy, baseZ + dz)
        if (blockId !== TORCH_BLOCK_ID && blockId !== CAMPFIRE_BLOCK_ID) continue

        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (dist <= radius) return true
      }
    }
  }

  return false
}

function removeMonsterEntity(entityId: number): void {
  const monster = activeMonsters.get(entityId)
  if (!monster) return

  if (monster.wanderInterval) {
    clearInterval(monster.wanderInterval)
    monster.wanderInterval = null
  }

  const noa = getEngine()
  if (noa) {
    try {
      if (noa.ents.hasPosition(entityId)) {
        const entityManager = noa.ents as unknown as { deleteEntity?: (id: number) => void }
        entityManager.deleteEntity?.(entityId)
      }
    } catch (error) {
      console.warn('[MONSTER] Failed to delete entity', entityId, error)
    }
  }

  activeMonsters.delete(entityId)
}

export function startMonsterSystem(): void {
  if (monsterTickInterval || spawnInterval) return

  console.log('[MONSTER] Starting monster system')

  // Spawn quickly so monsters appear early in the short night
  spawnInterval = setInterval(() => {
    if (getDayInfo().phase !== 'Night') return

    const roomLeft = MAX_MONSTERS - activeMonsters.size
    if (roomLeft <= 0) return

    void spawnMonsters(Math.min(3, roomLeft))
  }, 6000)

  monsterTickInterval = setInterval(() => {
    monsterTick()
  }, 500)
}

export function stopMonsterSystem(): void {
  console.log('[MONSTER] Stopping monster system')
  despawnAllMonsters()
}

async function spawnMonsters(count: number): Promise<void> {
  if (count <= 0 || getDayInfo().phase !== 'Night') return

  const noa = getEngine()
  const scene = noa?.rendering.getScene()
  const state = useGameStore.getState()
  const age = state.player.profile?.age

  if (!noa || !scene || !age) {
    console.warn('[MONSTER] Missing engine, scene, or player profile - skipping spawn')
    return
  }

  const eligibleTypes = getMonsterTypesForAge(age)
  if (eligibleTypes.length === 0) {
    console.warn('[MONSTER] No eligible monster types for age', age)
    return
  }

  const playerPos = noa.ents.getPosition(noa.playerEntity)
  const damageMultiplier = getDamageMultiplierForAge(age)
  const spawnCount = Math.min(count, MAX_MONSTERS - activeMonsters.size)

  let bab: typeof import('@babylonjs/core')
  try {
    bab = await import('@babylonjs/core')
  } catch (error) {
    console.warn('[MONSTER] Could not import @babylonjs/core', error)
    return
  }

  for (let i = 0; i < spawnCount; i++) {
    const baseType = eligibleTypes[Math.floor(Math.random() * eligibleTypes.length)]
    const monsterType: MonsterType = {
      ...baseType,
      damage: Number((baseType.damage * damageMultiplier).toFixed(1)),
    }

    const angle = Math.random() * Math.PI * 2
    const distance = 4 + Math.random() * 4
    const x = playerPos[0] + Math.cos(angle) * distance
    const z = playerPos[2] + Math.sin(angle) * distance
    const y = playerPos[1] + 2 // Spawn near player height, gravity will settle them

    try {
      const uid = `${monsterType.id}_${Date.now()}_${i}`
      const bodyMesh = bab.MeshBuilder.CreateBox(`monster_body_${uid}`, { width: 1.4, height: 1.6, depth: 1.4 }, scene)
      const bodyMaterial = new bab.StandardMaterial(`monster_mat_${uid}`, scene)
      const [r, g, b] = monsterType.color
      bodyMaterial.diffuseColor = new bab.Color3(r, g, b)
      bodyMaterial.specularColor = new bab.Color3(0.2, 0.2, 0.2)
      bodyMaterial.emissiveColor = new bab.Color3(r * 0.55, g * 0.55, b * 0.55)
      bodyMesh.material = bodyMaterial

      const faceMesh = bab.MeshBuilder.CreateSphere(`monster_face_${uid}`, { diameter: 0.6 }, scene)
      faceMesh.parent = bodyMesh
      faceMesh.position.y = 0.3
      faceMesh.position.z = 0.65
      faceMesh.scaling.y = 0.7
      faceMesh.material = bodyMaterial

      // Add glowing eyes so monsters are visible at night
      const eyeMat = new bab.StandardMaterial(`monster_eyes_${uid}`, scene)
      eyeMat.emissiveColor = new bab.Color3(1.0, 0.2, 0.2)
      eyeMat.diffuseColor = new bab.Color3(1.0, 0.1, 0.1)
      const leftEye = bab.MeshBuilder.CreateSphere(`eye_l_${uid}`, { diameter: 0.18 }, scene)
      leftEye.parent = faceMesh
      leftEye.position.set(-0.12, 0.08, 0.18)
      leftEye.material = eyeMat
      const rightEye = bab.MeshBuilder.CreateSphere(`eye_r_${uid}`, { diameter: 0.18 }, scene)
      rightEye.parent = faceMesh
      rightEye.position.set(0.12, 0.08, 0.18)
      rightEye.material = eyeMat

      const entityId = noa.entities.add(
        [x, y, z],
        1.4,
        1.8,
        bodyMesh,
        [0, 0, 0],
        true,
        false,
      )

      const body = noa.ents.getPhysicsBody(entityId)
      if (body) {
        body.gravityMultiplier = 1
      }

      // Chase AI — constantly move toward player
      const wanderInterval = setInterval(() => {
        const currentNoa = getEngine()
        if (!currentNoa || !currentNoa.ents.hasPosition(entityId)) {
          clearInterval(wanderInterval)
          return
        }

        try {
          const currentBody = currentNoa.ents.getPhysicsBody(entityId)
          if (!currentBody) return

          const pPos = currentNoa.ents.getPosition(currentNoa.playerEntity)
          const mPos = currentNoa.ents.getPosition(entityId)
          const cdx = pPos[0] - mPos[0]
          const cdz = pPos[2] - mPos[2]
          const cDist = Math.sqrt(cdx * cdx + cdz * cdz)
          if (cDist < 0.5) return

          // Light makes monsters hold back slightly, not flee
          const nearLight = isMonsterNearLight(mPos, 14)
          const LIGHT_BUFFER = 2
          const spd = monsterType.speed * 2.8

          if (nearLight && cDist < LIGHT_BUFFER) {
            // Back off slightly
            currentBody.velocity[0] = (-cdx / cDist) * spd * 0.5
            currentBody.velocity[2] = (-cdz / cDist) * spd * 0.5
          } else if (nearLight && cDist < LIGHT_BUFFER + 2) {
            // Circle at edge
            currentBody.velocity[0] = (-cdz / cDist) * spd * 0.4
            currentBody.velocity[2] = (cdx / cDist) * spd * 0.4
          } else {
            // Full chase
            currentBody.velocity[0] = (cdx / cDist) * spd
            currentBody.velocity[2] = (cdz / cDist) * spd
          }

          // Jump if blocked (simple obstacle avoidance)
          if (Math.abs(currentBody.velocity[0]) < 0.1 && Math.abs(currentBody.velocity[2]) < 0.1) {
            currentBody.velocity[1] = 6
          }
        } catch (error) {
          console.warn('[MONSTER] Chase update failed for', entityId, error)
        }
      }, 400 + Math.random() * 200)

      activeMonsters.set(entityId, {
        type: monsterType,
        entityId,
        currentHealth: monsterType.health,
        lastAttackTime: 0,
        wanderInterval,
      })

      console.log('[MONSTER] Spawned', monsterType.name, monsterType.emoji, 'entity', entityId, 'at', x.toFixed(1), y, z.toFixed(1))
    } catch (error) {
      console.warn('[MONSTER] Failed to spawn monster', monsterType.name, error)
    }
  }
}

function monsterTick(): void {
  const noa = getEngine()
  if (!noa) return

  if (getDayInfo().phase !== 'Night') {
    if (activeMonsters.size > 0) {
      console.log('[MONSTER] Daytime reached - despawning monsters')
      despawnAllMonsters(false)
    }
    return
  }

  const state = useGameStore.getState()
  const playerPos = noa.ents.getPosition(noa.playerEntity)
  const hunger = state.player.hunger
  const warmth = state.player.warmth
  const thirst = state.player.thirst
  let currentHealth = state.player.health

  for (const [entityId, monster] of Array.from(activeMonsters.entries())) {
    try {
      if (!noa.ents.hasPosition(entityId)) {
        console.warn('[MONSTER] Missing entity position, cleaning up', entityId)
        removeMonsterEntity(entityId)
        continue
      }

      const monsterPos = noa.ents.getPosition(entityId)
      const body = noa.ents.getPhysicsBody(entityId)
      if (!body) continue

      const dx = playerPos[0] - monsterPos[0]
      const dy = playerPos[1] - monsterPos[1]
      const dz = playerPos[2] - monsterPos[2]
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)
      const planarDistance = Math.sqrt(dx * dx + dz * dz)

      // If monster is too far, teleport it closer to the player
      if (distance > 25) {
        const angle = Math.random() * Math.PI * 2
        const respawnDist = 5 + Math.random() * 3
        const nx = playerPos[0] + Math.cos(angle) * respawnDist
        const nz = playerPos[2] + Math.sin(angle) * respawnDist
        const ny = playerPos[1] + 2
        noa.ents.setPosition(entityId, [nx, ny, nz])
        console.log('[MONSTER]', monster.type.name, 'teleported closer to player')
        continue
      }

      // Light makes monsters keep slight distance, not flee entirely
      const nearLight = isMonsterNearLight(monsterPos, 14)
      const LIGHT_BUFFER = 2 // monsters back off just slightly from light

      if (planarDistance > 0.5) {
        const speed = monster.type.speed * 2.5
        if (nearLight && planarDistance < LIGHT_BUFFER) {
          // Too close to light zone — back off slightly
          body.velocity[0] = (-dx / planarDistance) * speed * 0.6
          body.velocity[2] = (-dz / planarDistance) * speed * 0.6
        } else if (nearLight && planarDistance < LIGHT_BUFFER + 2) {
          // At edge of buffer — pace sideways (circle the player)
          body.velocity[0] = (-dz / planarDistance) * speed * 0.5
          body.velocity[2] = (dx / planarDistance) * speed * 0.5
        } else {
          // Chase the player aggressively
          body.velocity[0] = (dx / planarDistance) * speed
          body.velocity[2] = (dz / planarDistance) * speed
        }
      }

      // Can only attack if not held back by light
      const canAttack = !nearLight || planarDistance > LIGHT_BUFFER
      if (!canAttack) continue
      if (distance <= 3 && Date.now() - monster.lastAttackTime >= 1500) {
        currentHealth = Math.max(0, currentHealth - monster.type.damage)
        state.updateSurvival(currentHealth, hunger, warmth, thirst)
        monster.lastAttackTime = Date.now()

        window.dispatchEvent(new CustomEvent('mindcraft:monster-attack', {
          detail: {
            monsterName: monster.type.name,
            damage: monster.type.damage,
          },
        }))

        console.log('[MONSTER] Attack from', monster.type.name, 'for', monster.type.damage, 'damage')
      }
    } catch (error) {
      console.warn('[MONSTER] Monster tick failed for entity', entityId, error)
      removeMonsterEntity(entityId)
    }
  }
}

export function damageMonster(entityId: number, damage: number): boolean {
  const monster = activeMonsters.get(entityId)
  if (!monster) return false

  monster.currentHealth -= damage
  console.log('[MONSTER] Damaged', monster.type.name, 'entity', entityId, 'for', damage, '| HP left:', monster.currentHealth)

  if (monster.currentHealth > 0) return false

  removeMonsterEntity(entityId)
  const state = useGameStore.getState()
  state.addToInventory(monster.type.drops, 1)

  window.dispatchEvent(new CustomEvent('mindcraft:monster-defeated', {
    detail: {
      monsterName: monster.type.name,
      emoji: monster.type.emoji,
      drop: monster.type.drops,
    },
  }))

  console.log('[MONSTER] Defeated', monster.type.name, 'and dropped', monster.type.drops)
  return true
}

export function despawnAllMonsters(stopSystem = true): void {
  if (stopSystem) {
    if (monsterTickInterval) {
      clearInterval(monsterTickInterval)
      monsterTickInterval = null
    }
    if (spawnInterval) {
      clearInterval(spawnInterval)
      spawnInterval = null
    }
  }

  for (const entityId of Array.from(activeMonsters.keys())) {
    removeMonsterEntity(entityId)
  }

  window.dispatchEvent(new CustomEvent('mindcraft:monsters-despawned'))
}

export function getActiveMonsterCount(): number {
  return activeMonsters.size
}

export function getNearestMonster(): { entityId: number; distance: number } | null {
  const noa = getEngine()
  if (!noa || activeMonsters.size === 0) return null

  const activeTool = useGameStore.getState().player.activeTool
  const maxRange = activeTool === 'bow' ? 14 : activeTool.includes('sword') ? 10 : 5
  const playerPos = noa.ents.getPosition(noa.playerEntity)

  let nearest: { entityId: number; distance: number } | null = null

  for (const [entityId] of activeMonsters) {
    try {
      if (!noa.ents.hasPosition(entityId)) {
        removeMonsterEntity(entityId)
        continue
      }

      const monsterPos = noa.ents.getPosition(entityId)
      const dx = playerPos[0] - monsterPos[0]
      const dy = playerPos[1] - monsterPos[1]
      const dz = playerPos[2] - monsterPos[2]
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)

      if (distance > maxRange) continue
      if (!nearest || distance < nearest.distance) {
        nearest = { entityId, distance }
      }
    } catch (error) {
      console.warn('[MONSTER] Failed to find nearest monster for entity', entityId, error)
      removeMonsterEntity(entityId)
    }
  }

  return nearest
}
