import { useState, useEffect, useRef } from 'react'
import { useGameStore, TOOLS } from '../store/gameStore'

// Map block names to emojis for display
const BLOCK_EMOJIS: Record<string, string> = {
  grass: '🟩',
  dirt: '🟫',
  stone: '⬜',
  wood: '🪵',
  leaves: '🌿',
  sand: '🟨',
  gold_ore: '🥇',
  iron_ore: '⚙️',
  copper_ore: '🟤',
  diamond_ore: '💠',
  crystal: '🔮',
  clay: '🏺',
  mushroom: '🍄',
  ice: '🧊',
  bookshelf: '📚',
  // Crafted blocks
  planks: '🪵',
  brick: '🧱',
  glass: '🪟',
  torch: '🔦',
  fence: '🏗️',
  ladder: '🪜',
  iron_ingot: '⚙️',
  gold_ingot: '🥇',
  copper_ingot: '🟤',
  iron_block: '🔲',
  gold_block: '🟡',
  campfire: '🔥',
  diamond: '💎',
  magic_lens: '🔮',
  crystal_shield: '🛡️',
  clay_pot: '🏺',
  // Food & items
  cooked_chicken: '🍗',
  cooked_beef: '🥩',
  cooked_pork: '🍖',
  salad: '🥗',
  mushroom_stew: '🍲',
  berries: '🫐',
  raw_chicken: '🐔',
  raw_beef: '🐄',
  raw_pork: '🐷',
  // Weapons
  wooden_sword: '🗡️',
  iron_sword: '⚔️',
  gold_sword: '⚔️',
  copper_sword: '🗡️',
  copper_pickaxe: '⛏️',
  diamond_sword: '💎',
  bow: '🏹',
}

const FOOD_ITEMS = new Set([
  'cooked_chicken', 'cooked_beef', 'cooked_pork', 'salad', 'berries', 'mushroom_stew',
])

// Inventory item name → tool ID mapping for equipping weapons
const WEAPON_TOOL_MAP: Record<string, string> = {
  wooden_sword: 'wooden-sword',
  iron_sword: 'iron-sword',
  gold_sword: 'gold-sword',
  copper_sword: 'copper-sword',
  diamond_sword: 'diamond-sword',
  bow: 'bow',
  copper_pickaxe: 'copper-pickaxe',
}

const PLACEABLE_BLOCKS = new Set([
  'grass', 'dirt', 'stone', 'wood', 'leaves', 'sand',
  'gold_ore', 'iron_ore', 'copper_ore', 'diamond_ore', 'crystal', 'clay', 'mushroom', 'ice',
  'bookshelf', 'planks', 'brick', 'glass', 'torch',
  'iron_ingot', 'gold_ingot', 'iron_block', 'gold_block', 'campfire', 'fence', 'ladder',
])

/**
 * Toolbar — Shows tools + inventory for building.
 * Tools unlock as they answer questions correctly.
 * Click inventory blocks to select them for placement (right-click to place).
 */
export function Toolbar({ onCraft }: { onCraft?: () => void }) {
  const { player, setActiveTool, setSelectedBlock } = useGameStore()
  const [showInventory, setShowInventory] = useState(false)
  const [toolNotif, setToolNotif] = useState<string | null>(null)
  const prevCorrectRef = useRef(player.correctAnswers)
  const unlockedTools = TOOLS.filter(t => player.correctAnswers >= t.unlockedAt || player.toolDurability[t.id] > 0)
  const nextTool = TOOLS.find(t => player.correctAnswers < t.unlockedAt && !player.toolDurability[t.id])

  // Show notification for 3 seconds when a new tool is unlocked
  useEffect(() => {
    if (player.correctAnswers > prevCorrectRef.current) {
      const newTool = TOOLS.find(t => t.unlockedAt === player.correctAnswers)
      if (newTool) {
        setToolNotif(newTool.name)
        const timer = setTimeout(() => setToolNotif(null), 3000)
        return () => clearTimeout(timer)
      }
    }
    prevCorrectRef.current = player.correctAnswers
  }, [player.correctAnswers])

  const inventoryEntries = Object.entries(player.inventory).filter(([, count]) => count > 0)

  return (
    <>
      {/* Inventory popup (centered overlay) */}
      {showInventory && inventoryEntries.length > 0 && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(3px)' }}
          onMouseDown={() => setShowInventory(false)}
        >
          <div
            className="hide-scrollbar"
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              width: 'min(480px, 90vw)',
              maxHeight: '75vh',
              overflowY: 'auto',
              borderRadius: '20px',
              background: 'linear-gradient(160deg, #1e293b, #0f172a)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
              padding: '20px',
              color: '#fff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '18px', fontWeight: 900 }}>🎒 Inventory</span>
              <button
                onMouseDown={() => setShowInventory(false)}
                style={{
                  width: '32px', height: '32px', borderRadius: '10px',
                  border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.08)',
                  color: '#fff', cursor: 'pointer', fontWeight: 800, fontSize: '14px',
                }}
              >✕</button>
            </div>

            {inventoryEntries.filter(([b]) => PLACEABLE_BLOCKS.has(b)).length > 0 && (
              <>
                <p style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>🧱 Blocks — tap to select, then left-click world to place</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px', marginBottom: '16px' }}>
                  {inventoryEntries.filter(([b]) => PLACEABLE_BLOCKS.has(b)).map(([block, count]) => (
                    <button
                      key={block}
                      onMouseDown={() => { setSelectedBlock(player.selectedBlock === block ? null : block); setShowInventory(false) }}
                      style={{
                        position: 'relative', width: '100%', aspectRatio: '1', borderRadius: '14px',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        fontSize: '22px', cursor: 'pointer', transition: 'all 0.15s',
                        border: player.selectedBlock === block ? '2px solid #4ade80' : '2px solid rgba(255,255,255,0.08)',
                        background: player.selectedBlock === block ? 'rgba(74,222,128,0.2)' : 'rgba(255,255,255,0.06)',
                      }}
                      title={`${block.replace(/_/g, ' ')} (${count})`}
                    >
                      {BLOCK_EMOJIS[block] || '🧱'}
                      <span style={{ fontSize: '9px', fontWeight: 700, color: '#fbbf24', marginTop: '2px' }}>×{count}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {inventoryEntries.filter(([b]) => !PLACEABLE_BLOCKS.has(b)).length > 0 && (
              <>
                <p style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>🎒 Items &amp; Materials</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
                  {inventoryEntries.filter(([b]) => !PLACEABLE_BLOCKS.has(b)).map(([item, count]) => {
                    const isFood = FOOD_ITEMS.has(item)
                    const toolId = WEAPON_TOOL_MAP[item]
                    const isWeapon = !!toolId
                    const isEquipped = isWeapon && player.activeTool === toolId
                    return (
                      <button
                        key={item}
                        onMouseDown={isFood ? () => {
                          void import('../services/survival').then(({ eatFood }) => { eatFood(item) })
                        } : isWeapon ? () => {
                          // Equip weapon — only grant fresh durability if not already tracked
                          const state = useGameStore.getState()
                          if (!state.player.toolDurability[toolId]) {
                            state.grantTool(toolId)
                          }
                          setActiveTool(toolId)
                          setSelectedBlock(null)
                          setShowInventory(false)
                        } : undefined}
                        style={{
                          position: 'relative', width: '100%', aspectRatio: '1', borderRadius: '14px',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          fontSize: '22px',
                          border: isEquipped ? '2px solid #818cf8'
                            : isWeapon ? '2px solid rgba(239,68,68,0.4)'
                            : isFood ? '2px solid rgba(74,222,128,0.3)'
                            : '2px solid rgba(255,255,255,0.06)',
                          background: isEquipped ? 'rgba(129,140,248,0.25)'
                            : isWeapon ? 'rgba(239,68,68,0.1)'
                            : isFood ? 'rgba(74,222,128,0.1)'
                            : 'rgba(255,255,255,0.04)',
                          cursor: isFood || isWeapon ? 'pointer' : 'default',
                        }}
                        title={isEquipped ? `${item.replace(/_/g, ' ')} (equipped)`
                          : isWeapon ? `Equip ${item.replace(/_/g, ' ')}`
                          : isFood ? `Eat ${item.replace(/_/g, ' ')}`
                          : `${item.replace(/_/g, ' ')} (${count})`}
                      >
                        {BLOCK_EMOJIS[item] || '📦'}
                        <span style={{ fontSize: '9px', fontWeight: 700, color: isEquipped ? '#818cf8' : isWeapon ? '#f87171' : isFood ? '#4ade80' : '#94a3b8', marginTop: '2px' }}>
                          {isEquipped ? '⚔️ On' : isWeapon ? '⚔️ Equip' : isFood ? '🍽️ Eat' : `×${count}`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-auto">
      {/* Build mode banner */}
      {player.selectedBlock && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50">
          <div className="bg-green-500 text-white font-black px-6 py-2 rounded-full shadow-lg text-sm flex items-center gap-2 animate-pulse">
            🧱 BUILD MODE — Aim at ground & left-click to place
            <button
              onMouseDown={() => setSelectedBlock(null)}
              className="ml-2 bg-white/30 hover:bg-white/50 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold"
            >✕</button>
          </div>
        </div>
      )}

      <div className="bg-black/50 backdrop-blur-md rounded-2xl px-4 py-3 flex items-center gap-2 shadow-xl border border-white/10">
        {/* Unlocked tools */}
        {unlockedTools.map((tool) => {
          const maxDur = tool.durability
          const currentDur = maxDur > 0 ? (player.toolDurability[tool.id] ?? maxDur) : 0
          const durPercent = maxDur > 0 ? (currentDur / maxDur) * 100 : 100

          return (
            <button
              key={tool.id}
              onMouseDown={() => { setActiveTool(tool.id); setSelectedBlock(null) }}
              className={`relative w-12 h-12 rounded-xl flex items-center justify-center text-2xl transition-all ${
                player.activeTool === tool.id && !player.selectedBlock
                  ? 'bg-indigo-500 scale-110 shadow-lg shadow-indigo-500/50 border-2 border-white'
                  : 'bg-white/10 hover:bg-white/20 border-2 border-transparent'
              }`}
              title={`${tool.name}${maxDur > 0 ? ` (${currentDur}/${maxDur} uses)` : ''}`}
            >
              {tool.emoji}
              {player.activeTool === tool.id && !player.selectedBlock && (
                <div className="absolute -bottom-1 w-2 h-2 bg-yellow-400 rounded-full" />
              )}
              {/* Durability bar */}
              {maxDur > 0 && currentDur > 0 && (
                <div className="absolute bottom-0.5 left-1.5 right-1.5 h-1 bg-black/40 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${durPercent > 50 ? 'bg-green-400' : durPercent > 20 ? 'bg-yellow-400' : 'bg-red-400'}`}
                    style={{ width: `${durPercent}%` }}
                  />
                </div>
              )}
            </button>
          )
        })}

        {/* Next tool preview (locked) */}
        {nextTool && (
          <div className="relative w-12 h-12 rounded-xl flex items-center justify-center text-2xl bg-white/5 border-2 border-dashed border-white/20 opacity-50 cursor-not-allowed"
            title={`${nextTool.name} — unlock at ${nextTool.unlockedAt} correct answers (${nextTool.unlockedAt - player.correctAnswers} more!)`}
          >
            {nextTool.emoji}
            <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {nextTool.unlockedAt - player.correctAnswers}
            </span>
          </div>
        )}

        {/* Divider */}
        {inventoryEntries.length > 0 && (
          <div className="w-px h-8 bg-white/20 mx-1" />
        )}

        {/* Selected block indicator */}
        {player.selectedBlock && (
          <div className="relative w-12 h-12 rounded-xl flex flex-col items-center justify-center text-xl bg-green-500/30 border-2 border-green-400">
            {BLOCK_EMOJIS[player.selectedBlock] || '🧱'}
            <span className="absolute -bottom-1 -right-1 bg-black/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {player.inventory[player.selectedBlock] || 0}
            </span>
          </div>
        )}

        {/* Inventory toggle button */}
        {inventoryEntries.length > 0 && (
          <button
            onMouseDown={() => setShowInventory(!showInventory)}
            className={`relative w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-all ${
              showInventory ? 'bg-amber-500/50 border-2 border-amber-400' : 'bg-white/10 hover:bg-white/20 border-2 border-transparent'
            }`}
            title="Inventory"
          >
            🎒
            <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {inventoryEntries.reduce((a, [, c]) => a + c, 0)}
            </span>
          </button>
        )}

        {/* Divider */}
        <div className="w-px h-8 bg-white/20 mx-1" />

        {/* Crafting button */}
        <button
          onMouseDown={() => onCraft?.()}
          className="relative w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-all bg-amber-600/40 hover:bg-amber-500/60 border-2 border-amber-500/50 hover:border-amber-400"
          title="Crafting Table — Combine items!"
        >
          🔨
        </button>
      </div>

      {/* New tool unlock notification */}
      {toolNotif && (
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-yellow-400 text-black font-bold px-4 py-2 rounded-full text-sm animate-bounce shadow-lg whitespace-nowrap">
          🎉 New tool: {toolNotif}!
        </div>
      )}
    </div>
    </>
  )
}
