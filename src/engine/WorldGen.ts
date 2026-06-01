import { Engine } from 'noa-engine'
import { BLOCKS } from './VoxelEngine'

// Simple noise using sin combinations
function noise2D(x: number, z: number): number {
  return (
    Math.sin(x * 0.05) * Math.cos(z * 0.05) * 4 +
    Math.sin(x * 0.1 + 1.3) * Math.cos(z * 0.08 + 0.7) * 2 +
    Math.sin(x * 0.02) * Math.cos(z * 0.03) * 8
  )
}

// Secondary noise for lake placement
function lakeNoise(x: number, z: number): number {
  return (
    Math.sin(x * 0.03 + 2.5) * Math.cos(z * 0.04 + 1.2) +
    Math.sin(x * 0.07 + 0.8) * Math.cos(z * 0.06 + 3.1) * 0.5
  )
}

const WATER_LEVEL = 9 // water surface level

type Biome = ReturnType<typeof getBiomeAt>

const TREE_CHANCES: Record<Biome, number> = {
  hub: 0.015,       // just enough to get started
  math: 0.008,      // sparse — come here for ores not trees
  science: 0.015,   // best for wood, but not abundant
  logic: 0.01,      // limited
  language: 0.005,  // desert — very scarce
}

const ORE_CHANCES: Record<Biome, number> = {
  hub: 0,           // no ores in hub — must explore
  math: 0.01,       // best for ores
  science: 0.003,   // rare
  logic: 0.005,     // some
  language: 0.003,  // rare
}

const INTERACTIVE_CHANCES: Record<Biome, number> = {
  hub: 0.003,
  math: 0.005,
  science: 0.005,
  logic: 0.005,
  language: 0.005,
}

const RARE_UNDERGROUND_ORES: Record<Biome, Array<{ chance: number; block: number }>> = {
  hub: [],
  math: [
    { chance: 0.003, block: BLOCKS.ORE_DIAMOND },
    { chance: 0.005, block: BLOCKS.ORE_COPPER },
  ],
  science: [
    { chance: 0.004, block: BLOCKS.CRYSTAL },
  ],
  logic: [
    { chance: 0.004, block: BLOCKS.ORE_COPPER },
    { chance: 0.003, block: BLOCKS.CRYSTAL },
  ],
  language: [],
}

const SURFACE_RARE_BLOCKS: Record<Biome, Array<{ chance: number; block: number }>> = {
  hub: [
    { chance: 0.003, block: BLOCKS.MUSHROOM },
  ],
  math: [],
  science: [
    { chance: 0.008, block: BLOCKS.MUSHROOM },
  ],
  logic: [],
  language: [
    { chance: 0.006, block: BLOCKS.CLAY },
    { chance: 0.003, block: BLOCKS.ICE },
  ],
}

function getBiomeAt(x: number, z: number): 'hub' | 'math' | 'science' | 'logic' | 'language' {
  const dist = Math.sqrt(x * x + z * z)
  if (dist < 30) return 'hub'
  const angle = Math.atan2(z, x)
  if (angle >= 0 && angle < Math.PI / 2) return 'math'
  if (angle >= Math.PI / 2 && angle < Math.PI) return 'science'
  if (angle >= -Math.PI && angle < -Math.PI / 2) return 'logic'
  return 'language'
}

function getBlockForBiome(
  biome: Biome,
  y: number,
  surfaceHeight: number
): number {
  if (y > surfaceHeight) return BLOCKS.AIR
  if (y === surfaceHeight) {
    switch (biome) {
      case 'hub': return BLOCKS.GRASS
      case 'math': return BLOCKS.STONE
      case 'science': return BLOCKS.GRASS
      case 'logic': return BLOCKS.STONE
      case 'language': return BLOCKS.SAND
    }
  }
  if (y > surfaceHeight - 3) return BLOCKS.DIRT
  return BLOCKS.STONE
}

export function setupWorldGeneration(noa: Engine) {
  noa.world.on('worldDataNeeded', (id: string, data: any, x: number, y: number, z: number) => {
    const chunkSize = noa.world._chunkSize

    for (let i = 0; i < chunkSize; i++) {
      for (let k = 0; k < chunkSize; k++) {
        const worldX = x + i
        const worldZ = z + k
        const biome = getBiomeAt(worldX, worldZ)
        const height = Math.floor(10 + noise2D(worldX, worldZ))
        const distFromOrigin = Math.sqrt(worldX * worldX + worldZ * worldZ)
        const isLakeTile = height <= WATER_LEVEL && lakeNoise(worldX, worldZ) > 0.2
        const isRiverTile = distFromOrigin > 25 && distFromOrigin < 32
        const isWaterTile = isLakeTile || isRiverTile

        for (let j = 0; j < chunkSize; j++) {
          const worldY = y + j
          let block = getBlockForBiome(biome, worldY, height)

          // Generate water: paint ground blue in lake zones (flush with terrain, no walls)
          // Water block placed AT ground level replaces the top grass/dirt block
          if (worldY === height && height <= WATER_LEVEL) {
            const lakeVal = lakeNoise(worldX, worldZ)
            if (lakeVal > 0.2) {
              block = BLOCKS.WATER
            }
          }

          // Rivers: water ring around hub — paint ground blue
          if (isRiverTile && worldY === height) {
            block = BLOCKS.WATER
          }

          data.set(i, j, k, block)
        }

        // Add biome trees on dry land
        if (!isWaterTile && Math.random() < TREE_CHANCES[biome] && height > 8) {
          const treeHeight = 4 + Math.floor(Math.random() * 3)
          for (let t = 1; t <= treeHeight; t++) {
            const ty = height + t - y
            if (ty >= 0 && ty < chunkSize) {
              data.set(i, ty, k, BLOCKS.WOOD)
            }
          }
          for (let lx = -1; lx <= 1; lx++) {
            for (let lz = -1; lz <= 1; lz++) {
              for (let ly = treeHeight; ly <= treeHeight + 1; ly++) {
                const li = i + lx
                const lk = k + lz
                const lj = height + ly - y
                if (li >= 0 && li < chunkSize && lk >= 0 && lk < chunkSize && lj >= 0 && lj < chunkSize) {
                  if (data.get(li, lj, lk) === BLOCKS.AIR) {
                    data.set(li, lj, lk, BLOCKS.LEAVES)
                  }
                }
              }
            }
          }
        }

        // Add biome ores below the surface
        for (let j = 0; j < chunkSize; j++) {
          const worldY = y + j
          if (worldY < height - 2 && worldY > 3 && Math.random() < ORE_CHANCES[biome]) {
            data.set(i, j, k, Math.random() > 0.5 ? BLOCKS.ORE_GOLD : BLOCKS.ORE_IRON)
          }
        }

        // Add biome-specific rare ores and surface resources
        for (let j = 0; j < chunkSize; j++) {
          const worldY = y + j
          if (worldY >= height - 2 || worldY <= 3) continue

          for (const ore of RARE_UNDERGROUND_ORES[biome]) {
            if (Math.random() < ore.chance) {
              data.set(i, j, k, ore.block)
              break
            }
          }
        }

        if (!isWaterTile) {
          const surfaceY = height + 1 - y
          if (surfaceY >= 0 && surfaceY < chunkSize && data.get(i, surfaceY, k) === BLOCKS.AIR) {
            for (const surfaceBlock of SURFACE_RARE_BLOCKS[biome]) {
              if (Math.random() < surfaceBlock.chance) {
                data.set(i, surfaceY, k, surfaceBlock.block)
                break
              }
            }
          }
        }

        // Add interactive blocks (learning triggers)
        if (Math.random() < INTERACTIVE_CHANCES[biome]) {
          const iy = height + 1 - y
          if (iy >= 0 && iy < chunkSize && data.get(i, iy, k) === BLOCKS.AIR) {
            data.set(i, iy, k, BLOCKS.INTERACTIVE)
          }
        }
      }
    }

    noa.world.setChunkData(id, data)
  })
}
