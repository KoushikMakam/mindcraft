import { useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { PopupWrapper, PopupHeader, PopupBody } from './PopupWrapper'
import { findRecipe, getCraftableRecipes, ITEM_EMOJIS, type CraftingRecipe } from '../services/crafting'

interface CraftingTableProps {
  onClose: () => void
}

export function CraftingTable({ onClose }: CraftingTableProps) {
  const { player, addToInventory, removeFromInventory, grantTool, setActiveTool } = useGameStore()
  const [slot1, setSlot1] = useState<string | null>(null)
  const [slot2, setSlot2] = useState<string | null>(null)
  const [result, setResult] = useState<CraftingRecipe | null>(null)
  const [craftedAnim, setCraftedAnim] = useState(false)

  const inventoryEntries = Object.entries(player.inventory).filter(([, c]) => c > 0)
  const craftable = getCraftableRecipes(player.inventory)

  const handleSlotClick = (item: string) => {
    if (!slot1) {
      setSlot1(item)
      setResult(null)
      setCraftedAnim(false)
    } else if (!slot2) {
      setSlot2(item)
      // Check recipe
      const recipe = findRecipe(slot1, item)
      setResult(recipe)
    } else {
      // Reset and start fresh
      setSlot1(item)
      setSlot2(null)
      setResult(null)
      setCraftedAnim(false)
    }
  }

  const handleCraft = () => {
    if (!result || !slot1 || !slot2) return

    // Verify player still has materials
    if (slot1 === slot2) {
      if ((player.inventory[slot1] || 0) < 2) return
      removeFromInventory(slot1, 2)
    } else {
      if ((player.inventory[slot1] || 0) < 1 || (player.inventory[slot2] || 0) < 1) return
      removeFromInventory(slot1, 1)
      removeFromInventory(slot2, 1)
    }

    addToInventory(result.output, result.outputCount)

    // Auto-equip crafted weapons as tools
    const weaponToolMap: Record<string, string> = {
      'wooden_sword': 'wooden-sword',
      'iron_sword': 'iron-sword',
      'gold_sword': 'gold-sword',
      'copper_sword': 'copper-sword',
      'copper_pickaxe': 'copper-pickaxe',
      'diamond_sword': 'diamond-sword',
      'bow': 'bow',
    }
    const toolId = weaponToolMap[result.output]
    if (toolId) {
      grantTool(toolId)
      setActiveTool(toolId)
    }

    setCraftedAnim(true)

    // Reset after animation
    setTimeout(() => {
      setSlot1(null)
      setSlot2(null)
      setResult(null)
      setCraftedAnim(false)
    }, 1500)
  }

  const clearSlots = () => {
    setSlot1(null)
    setSlot2(null)
    setResult(null)
    setCraftedAnim(false)
  }

  const slotStyle: React.CSSProperties = {
    width: '72px', height: '72px',
    border: '3px dashed rgba(99,102,241,0.4)',
    borderRadius: '16px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '32px',
    background: 'rgba(99,102,241,0.05)',
    cursor: 'pointer',
    transition: 'all 0.2s',
    position: 'relative',
  }

  const filledSlotStyle: React.CSSProperties = {
    ...slotStyle,
    border: '3px solid #6366f1',
    background: 'rgba(99,102,241,0.1)',
  }

  return (
    <PopupWrapper maxWidth="480px">
      <PopupHeader
        title="🔨 Crafting Table"
        subtitle="Combine items to make new things!"
        onClose={onClose}
        gradient="linear-gradient(135deg, #f59e0b, #d97706)"
      />
      <PopupBody>
        {/* Crafting slots */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '24px' }}>
          {/* Slot 1 */}
          <div
            style={slot1 ? filledSlotStyle : slotStyle}
            onClick={() => { if (slot1) { setSlot1(null); setSlot2(null); setResult(null); setCraftedAnim(false) } }}
            title={slot1 ? `${slot1} (click to remove)` : 'Select an item'}
          >
            {slot1 ? (
              <>
                <span>{ITEM_EMOJIS[slot1] || '❓'}</span>
                <span style={{ position: 'absolute', bottom: '-4px', right: '-4px', background: '#1f2937', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '8px' }}>
                  {player.inventory[slot1] || 0}
                </span>
              </>
            ) : '?'}
          </div>

          {/* Plus sign */}
          <span style={{ fontSize: '28px', fontWeight: 900, color: '#9ca3af' }}>+</span>

          {/* Slot 2 */}
          <div
            style={slot2 ? filledSlotStyle : slotStyle}
            onClick={() => { if (slot2) { setSlot2(null); setResult(null); setCraftedAnim(false) } }}
            title={slot2 ? `${slot2} (click to remove)` : 'Select an item'}
          >
            {slot2 ? (
              <>
                <span>{ITEM_EMOJIS[slot2] || '❓'}</span>
                <span style={{ position: 'absolute', bottom: '-4px', right: '-4px', background: '#1f2937', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '8px' }}>
                  {player.inventory[slot2] || 0}
                </span>
              </>
            ) : '?'}
          </div>

          {/* Arrow */}
          <span style={{ fontSize: '28px', fontWeight: 900, color: '#9ca3af' }}>→</span>

          {/* Result */}
          <div style={{
            ...slotStyle,
            border: result ? '3px solid #22c55e' : '3px dashed rgba(156,163,175,0.4)',
            background: result ? 'rgba(34,197,94,0.1)' : 'rgba(156,163,175,0.05)',
            transform: craftedAnim ? 'scale(1.2)' : 'scale(1)',
            transition: 'all 0.3s',
          }}>
            {result ? (
              <div style={{ textAlign: 'center' }}>
                <span>{result.emoji}</span>
                <span style={{ position: 'absolute', bottom: '-4px', right: '-4px', background: '#22c55e', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '8px' }}>
                  ×{result.outputCount}
                </span>
              </div>
            ) : ''}
          </div>
        </div>

        {/* Result label + craft button */}
        {result && !craftedAnim && (
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <p style={{ fontWeight: 800, color: '#1f2937', fontSize: '16px' }}>{result.emoji} {result.name}</p>
            <p style={{ color: '#6b7280', fontSize: '13px', marginBottom: '12px' }}>{result.description}</p>
            <button
              onClick={handleCraft}
              style={{
                background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                color: '#fff', fontWeight: 800, fontSize: '16px',
                padding: '12px 32px', borderRadius: '16px', border: 'none',
                cursor: 'pointer', boxShadow: '0 4px 12px rgba(34,197,94,0.3)',
              }}
            >
              ✨ Craft it!
            </button>
          </div>
        )}

        {craftedAnim && (
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <p style={{ fontWeight: 800, color: '#22c55e', fontSize: '18px' }}>
              🎉 Crafted {result?.name}!
            </p>
          </div>
        )}

        {!result && slot1 && slot2 && (
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <p style={{ color: '#ef4444', fontWeight: 700, fontSize: '14px' }}>
              ❌ These items can't be combined
            </p>
            <button onClick={clearSlots} style={{
              marginTop: '8px', background: 'none', border: '2px solid #e5e7eb',
              padding: '8px 20px', borderRadius: '12px', cursor: 'pointer',
              color: '#6b7280', fontWeight: 600,
            }}>
              Clear slots
            </button>
          </div>
        )}

        {/* Your items */}
        <div style={{ borderTop: '2px solid #f3f4f6', paddingTop: '16px' }}>
          <p style={{ fontWeight: 800, color: '#1f2937', fontSize: '14px', marginBottom: '12px' }}>
            🎒 Your Items {inventoryEntries.length === 0 && <span style={{ color: '#9ca3af', fontWeight: 400 }}>— break blocks to collect!</span>}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {inventoryEntries.map(([item, count]) => (
              <button
                key={item}
                onClick={() => handleSlotClick(item)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '8px 14px', borderRadius: '12px',
                  border: (slot1 === item || slot2 === item) ? '2px solid #6366f1' : '2px solid #e5e7eb',
                  background: (slot1 === item || slot2 === item) ? '#eef2ff' : '#f9fafb',
                  cursor: 'pointer', fontSize: '14px', fontWeight: 600,
                  color: '#1f2937', transition: 'all 0.15s',
                }}
              >
                <span style={{ fontSize: '20px' }}>{ITEM_EMOJIS[item] || '❓'}</span>
                <span>{item.replace(/_/g, ' ')}</span>
                <span style={{ background: '#e5e7eb', borderRadius: '8px', padding: '1px 8px', fontSize: '12px', fontWeight: 700 }}>{count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Available recipes hint */}
        {craftable.length > 0 && !slot1 && (
          <div style={{ marginTop: '16px', borderTop: '2px solid #f3f4f6', paddingTop: '16px' }}>
            <p style={{ fontWeight: 800, color: '#1f2937', fontSize: '14px', marginBottom: '8px' }}>
              💡 You can craft:
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {craftable.map(r => (
                <span key={r.id} style={{
                  background: '#fef3c7', border: '1px solid #fcd34d',
                  borderRadius: '8px', padding: '4px 10px', fontSize: '12px', fontWeight: 600,
                }}>
                  {r.emoji} {r.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </PopupBody>
    </PopupWrapper>
  )
}
