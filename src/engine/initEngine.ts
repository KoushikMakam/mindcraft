import { Engine } from 'noa-engine'
import { BLOCKS, BLOCK_COLORS } from './VoxelEngine'
import { setupWorldGeneration } from './WorldGen'

let noaInstance: Engine | null = null

// Block hardness — higher number = harder to break, needs better tool
const BLOCK_HARDNESS: Record<number, number> = {
  [BLOCKS.GRASS]: 0,
  [BLOCKS.DIRT]: 0,
  [BLOCKS.SAND]: 0,
  [BLOCKS.LEAVES]: 0,
  [BLOCKS.WOOD]: 1,
  [BLOCKS.STONE]: 1,
  [BLOCKS.ORE_IRON]: 2,
  [BLOCKS.ORE_GOLD]: 3,
  [BLOCKS.BOOKSHELF]: 1,
  [BLOCKS.PORTAL]: 4,
  [BLOCKS.INTERACTIVE]: -1,
  // Crafted blocks
  [BLOCKS.PLANKS]: 0,
  [BLOCKS.BRICK]: 1,
  [BLOCKS.GLASS]: 0,
  [BLOCKS.TORCH]: 0,
  [BLOCKS.IRON_INGOT]: 2,
  [BLOCKS.GOLD_INGOT]: 2,
  [BLOCKS.FENCE]: 0,
  [BLOCKS.LADDER]: 0,
  [BLOCKS.GOLD_BLOCK]: 3,
  [BLOCKS.IRON_BLOCK]: 2,
  [BLOCKS.CAMPFIRE]: 0,
  [BLOCKS.ORE_DIAMOND]: 3,
  [BLOCKS.ORE_COPPER]: 1,
  [BLOCKS.CRYSTAL]: 2,
  [BLOCKS.CLAY]: 0,
  [BLOCKS.MUSHROOM]: 0,
  [BLOCKS.ICE]: 0,
}

const BLOCK_NAMES: Record<number, string> = {
  [BLOCKS.GRASS]: 'grass',
  [BLOCKS.DIRT]: 'dirt',
  [BLOCKS.STONE]: 'stone',
  [BLOCKS.WOOD]: 'wood',
  [BLOCKS.LEAVES]: 'leaves',
  [BLOCKS.SAND]: 'sand',
  [BLOCKS.ORE_GOLD]: 'gold_ore',
  [BLOCKS.ORE_IRON]: 'iron_ore',
  [BLOCKS.BOOKSHELF]: 'bookshelf',
  [BLOCKS.PLANKS]: 'planks',
  [BLOCKS.BRICK]: 'brick',
  [BLOCKS.GLASS]: 'glass',
  [BLOCKS.TORCH]: 'torch',
  [BLOCKS.IRON_INGOT]: 'iron_ingot',
  [BLOCKS.GOLD_INGOT]: 'gold_ingot',
  [BLOCKS.FENCE]: 'fence',
  [BLOCKS.LADDER]: 'ladder',
  [BLOCKS.GOLD_BLOCK]: 'gold_block',
  [BLOCKS.IRON_BLOCK]: 'iron_block',
  [BLOCKS.CAMPFIRE]: 'campfire',
  [BLOCKS.ORE_DIAMOND]: 'diamond_ore',
  [BLOCKS.ORE_COPPER]: 'copper_ore',
  [BLOCKS.CRYSTAL]: 'crystal',
  [BLOCKS.CLAY]: 'clay',
  [BLOCKS.MUSHROOM]: 'mushroom',
  [BLOCKS.ICE]: 'ice',
}

export function initEngine(container: HTMLElement): Engine {
  if (noaInstance) return noaInstance

  const noa = new Engine({
    domElement: container,
    showFPS: false,
    inverseY: false,
    inverseX: false,
    sensitivityX: 8,
    sensitivityY: 8,
    stickyPointerLock: false,
    dragCameraOutsidePointerLock: false,
    playerHeight: 1.8,
    playerWidth: 0.6,
    playerStart: [0, 20, 0],
    chunkSize: 16,
    chunkAddDistance: [3, 3],
    chunkRemoveDistance: [4, 4],
    blockTestDistance: 8,
    texturePath: '',
    playerAutoStep: true,
    useAO: true,
    AOmultipliers: [0.93, 0.8, 0.5],
    reverseAOmultiplier: 1.0,
    gravity: [0, -14, 0],
  })

  // Register materials (one per block color)
  const entries = Object.entries(BLOCK_COLORS)
  for (const [idStr, color] of entries) {
    const id = parseInt(idStr)
    const matName = `mat_${id}`
    const useAlpha = id === BLOCKS.FENCE || id === BLOCKS.LADDER || id === BLOCKS.GLASS || id === BLOCKS.TORCH
    noa.registry.registerMaterial(matName, { color, alpha: useAlpha ? 0.6 : 1 })
    
    const isSolid = id !== BLOCKS.LADDER // torch is solid so it can be targeted & collected
    const isOpaque = id !== BLOCKS.WATER && id !== BLOCKS.LEAVES && id !== BLOCKS.FENCE && id !== BLOCKS.LADDER && id !== BLOCKS.GLASS && id !== BLOCKS.TORCH
    const isFluid = false

    noa.registry.registerBlock(id, {
      solid: isSolid,
      opaque: isOpaque,
      fluid: isFluid,
      material: matName,
      fluidDensity: 0,
      viscosity: 0,
    })
  }

  // Setup world generation
  setupWorldGeneration(noa)

  // Prevent noa from requesting pointer lock when UI overlays are open
  const origRequestPointerLock = Element.prototype.requestPointerLock
  Element.prototype.requestPointerLock = function (this: Element, ...args: any[]) {
    if ((window as any).__mindcraftOverlayOpen) return
    return origRequestPointerLock.apply(this, args)
  } as any

  // --- Use noa's built-in targeting (crosshair at screen center) ---
  // Fire handler — shared between noa input and direct click
  const handleFire = () => {
    // Try attacking monsters first, then hunting animals
    const monsterResult = (window as any).__tryAttackMonster?.()
    if (monsterResult) return

    const huntResult = (window as any).__tryHunt?.()
    if (huntResult) return

    const tgt = noa.targetedBlock
    if (!tgt) return

    // Check if player has a block selected for placement
    const state = (window as any).__gameStore?.getState?.()
    const selectedBlock = state?.player?.selectedBlock
    if (selectedBlock && state?.player?.inventory?.[selectedBlock] > 0) {
      const adj = tgt.adjacent
      if (!adj) return
      const playerPos = noa.ents.getPosition(noa.playerEntity)
      const px = Math.floor(playerPos[0])
      const py = Math.floor(playerPos[1])
      const pz = Math.floor(playerPos[2])
      const isPlayerPos = adj[0] === px && adj[2] === pz && (adj[1] === py || adj[1] === py + 1)
      if (isPlayerPos) return
      window.dispatchEvent(new CustomEvent('mindcraft:place-block', {
        detail: { position: [...adj] }
      }))
      return
    }

    // Interactive blocks trigger questions
    if (tgt.blockID === BLOCKS.INTERACTIVE) {
      window.dispatchEvent(new CustomEvent('mindcraft:block-interact', {
        detail: {
          blockId: tgt.blockID,
          position: [...tgt.position],
        }
      }))
      return
    }

    // Break blocks with tool
    const hardness = BLOCK_HARDNESS[tgt.blockID]
    if (hardness === undefined || hardness < 0) return
    window.dispatchEvent(new CustomEvent('mindcraft:break-block', {
      detail: {
        blockId: tgt.blockID,
        blockName: BLOCK_NAMES[tgt.blockID] || 'unknown',
        position: [...tgt.position],
        hardness,
      }
    }))
  }

  // noa fire input (works with pointer lock)
  noa.inputs.down.on('fire', () => {
    if ((window as any).__mindcraftOverlayOpen) return
    handleFire()
  })

  // Direct canvas click fallback (works without pointer lock)
  // Use capture phase to ensure we get the event before noa's pointer lock request
  container.addEventListener('mousedown', (e: MouseEvent) => {
    if ((window as any).__mindcraftOverlayOpen) return
    if (e.button === 0) {
      // Small delay to avoid double-fire with noa's 'fire' input
      if (document.pointerLockElement) return // noa's fire handler will handle it
      handleFire()
    }
  })

  // Right-click drag for camera look-around
  // Track position delta manually (movementX/Y can be unreliable without pointer lock)
  let isRightDragging = false
  let lastMouseX = 0
  let lastMouseY = 0

  window.addEventListener('mousedown', (e: MouseEvent) => {
    if ((window as any).__mindcraftOverlayOpen) return
    if (e.button === 2) {
      isRightDragging = true
      lastMouseX = e.clientX
      lastMouseY = e.clientY
      noa.camera.sensitivityMultOutsidePointerlock = 1
      e.preventDefault()
    }
  })

  window.addEventListener('mouseup', (e: MouseEvent) => {
    if (e.button === 2) {
      isRightDragging = false
      noa.camera.sensitivityMultOutsidePointerlock = 0
    }
  })

  window.addEventListener('mousemove', (e: MouseEvent) => {
    if (!isRightDragging) return
    const dx = e.clientX - lastMouseX
    const dy = e.clientY - lastMouseY
    lastMouseX = e.clientX
    lastMouseY = e.clientY
    // Inject mouse movement into noa's pointer state
    const pState = (noa.inputs as any).pointerState
    if (pState) {
      pState.dx += dx
      pState.dy += dy
    }
  })

  // Disable right-click context menu everywhere
  window.addEventListener('contextmenu', (e: Event) => {
    e.preventDefault()
  })

  noaInstance = noa
  
  // Bind R key to reset camera view
  noa.inputs.bind('resetView', 'KeyR')
  noa.inputs.down.on('resetView', () => {
    resetView()
  })

  return noa
}

export function getEngine(): Engine | null {
  return noaInstance
}

/**
 * Reset camera to look straight ahead (helpful for kids who get lost)
 */
export function resetView(): void {
  if (!noaInstance) return
  // Reset camera pitch to 0 (looking straight ahead)
  noaInstance.camera.heading = 0
  noaInstance.camera.pitch = 0
}

/**
 * Remove a block at position and return its type
 */
export function removeBlock(position: [number, number, number]): void {
  if (!noaInstance) return
  noaInstance.setBlock(BLOCKS.AIR, ...position)

  // Remove any light at this position
  const key = `${position[0]},${position[1]},${position[2]}`
  const light = placedLights.get(key)
  if (light) {
    light.dispose()
    placedLights.delete(key)
  }
}

/** Check if player is near a placed torch or campfire */
export function isNearPlacedLight(): boolean {
  if (!noaInstance || placedLights.size === 0) return false
  const playerPos = noaInstance.ents.getPosition(noaInstance.playerEntity)
  for (const [key] of placedLights) {
    const [x, y, z] = key.split(',').map(Number)
    const dx = playerPos[0] - x
    const dy = playerPos[1] - y
    const dz = playerPos[2] - z
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (dist < 14) return true
  }
  return false
}

/** Check if a position is near any placed light source */
export function isPositionNearLight(pos: [number, number, number], radius = 8): boolean {
  if (placedLights.size === 0) return false
  for (const [key] of placedLights) {
    const [x, y, z] = key.split(',').map(Number)
    const dx = pos[0] - x
    const dy = pos[1] - y
    const dz = pos[2] - z
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (dist < radius) return true
  }
  return false
}

/**
 * Place a block at position
 */
// Track placed light sources so we can clean up
const placedLights: Map<string, any> = new Map()

export function placeBlock(blockId: number, position: [number, number, number]): void {
  if (!noaInstance) return
  noaInstance.setBlock(blockId, ...position)

  // Add point light for torch (16) and campfire (23)
  if (blockId === 16 || blockId === 23) {
    addBlockLight(position, blockId)
  }
}

async function addBlockLight(position: [number, number, number], blockId: number): Promise<void> {
  if (!noaInstance) return
  const scene = noaInstance.rendering.getScene()
  if (!scene) return

  try {
    const bab = await import('@babylonjs/core')

    const key = `${position[0]},${position[1]},${position[2]}`
    const lightName = `blocklight_${key}`

    // Don't add duplicate
    if (placedLights.has(key)) return

    const light = new bab.PointLight(lightName, new bab.Vector3(position[0] + 0.5, position[1] + 0.8, position[2] + 0.5), scene)

    if (blockId === 23) {
      // Campfire: warm orange, stronger & wider safe zone
      light.diffuse = new bab.Color3(1.0, 0.6, 0.2)
      light.intensity = 3.5
      light.range = 20
    } else {
      // Torch: yellow, moderate safe zone
      light.diffuse = new bab.Color3(1.0, 0.85, 0.4)
      light.intensity = 2.5
      light.range = 16
    }

    light.specular = new bab.Color3(0.3, 0.2, 0.05)
    placedLights.set(key, light)
    console.log('[LIGHT] Added', blockId === 23 ? 'campfire' : 'torch', 'light at', key)
  } catch (e) {
    console.warn('[LIGHT] Failed to add block light:', e)
  }
}

// ─── Day/Night Cycle ───────────────────────────────────────────────
// Full cycle = 5 minutes (300s). Day=70%, Sunset=10%, Night=10%, Sunrise=10%
const CYCLE_DURATION = 300 // seconds for full day
let cycleTime = 0 // 0..1 progress through the day
let dayNightStarted = false

interface DayPhase {
  name: string
  skyColor: [number, number, number]
  lightIntensity: number
  ambientIntensity: number
  fogDensity: number
}

function getPhase(t: number): DayPhase {
  // t: 0..1
  // 0.0-0.45 = Day, 0.45-0.55 = Sunset, 0.55-0.75 = Night, 0.75-0.85 = Sunrise, 0.85-1.0 = Day
  if (t < 0.45 || t >= 0.85) {
    return { name: 'Day', skyColor: [0.53, 0.81, 0.98], lightIntensity: 1.0, ambientIntensity: 0.6, fogDensity: 0 }
  } else if (t < 0.55) {
    const p = (t - 0.45) / 0.1 // 0..1 through sunset
    return {
      name: 'Sunset',
      skyColor: lerp3([0.53, 0.81, 0.98], [0.95, 0.4, 0.2], p),
      lightIntensity: 1.0 - p * 0.7,
      ambientIntensity: 0.6 - p * 0.4,
      fogDensity: p * 0.02,
    }
  } else if (t < 0.75) {
    return { name: 'Night', skyColor: [0.05, 0.05, 0.15], lightIntensity: 0.15, ambientIntensity: 0.1, fogDensity: 0.03 }
  } else {
    const p = (t - 0.75) / 0.1 // 0..1 through sunrise
    return {
      name: 'Sunrise',
      skyColor: lerp3([0.05, 0.05, 0.15], [0.95, 0.6, 0.3], p),
      lightIntensity: 0.15 + p * 0.85,
      ambientIntensity: 0.1 + p * 0.5,
      fogDensity: 0.03 - p * 0.03,
    }
  }
}

function lerp3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

/** Start the day/night cycle — call after engine init */
export function startDayNight(): void {
  if (!noaInstance || dayNightStarted) return
  dayNightStarted = true

  const noa = noaInstance
  const scene = noa.rendering.getScene()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const BABYLON = (noa.rendering as any)._scene?.constructor || (window as any).BABYLON

  // Create a directional "sun" light
  let sunLight: any = null
  let ambientLight: any = null
  if (scene) {
    // Find or create sun light
    sunLight = scene.getLightByName('sun')
    if (!sunLight) {
      const BV3 = scene.getEngine().constructor
      // Use scene methods to create lights
      for (const light of scene.lights) {
        if (light.name === '__noa_light') {
          sunLight = light
          break
        }
      }
    }
  }

  let lastTime = performance.now()

  // Update every frame via noa's render hook
  noa.on('beforeRender', () => {
    const now = performance.now()
    const dt = (now - lastTime) / 1000
    lastTime = now

    cycleTime = (cycleTime + dt / CYCLE_DURATION) % 1.0
    const phase = getPhase(cycleTime)

    // Update scene background (sky color)
    if (scene) {
      scene.clearColor.r = phase.skyColor[0]
      scene.clearColor.g = phase.skyColor[1]
      scene.clearColor.b = phase.skyColor[2]
      scene.clearColor.a = 1

      // Update ambient light
      scene.ambientColor.r = phase.ambientIntensity
      scene.ambientColor.g = phase.ambientIntensity
      scene.ambientColor.b = phase.ambientIntensity * 1.1

      // Update all directional lights
      for (const light of scene.lights) {
        light.intensity = phase.lightIntensity
      }

      // Fog for atmosphere at night
      if (phase.fogDensity > 0) {
        scene.fogMode = 3 // Exponential
        scene.fogDensity = phase.fogDensity
        scene.fogColor.r = phase.skyColor[0]
        scene.fogColor.g = phase.skyColor[1]
        scene.fogColor.b = phase.skyColor[2]
      } else {
        scene.fogMode = 0
      }
    }
  })
}

/** Get current time of day info for HUD */
export function getDayInfo(): { phase: string; progress: number; icon: string } {
  const phase = getPhase(cycleTime)
  const icon = phase.name === 'Night' ? '🌙' : phase.name === 'Sunset' ? '🌅' : phase.name === 'Sunrise' ? '🌄' : '☀️'
  return { phase: phase.name, progress: cycleTime, icon }
}

