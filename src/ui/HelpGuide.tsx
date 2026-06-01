import { useEffect, useMemo, useRef, useState } from 'react'
import { ITEM_EMOJIS, RECIPES, type CraftingRecipe } from '../services/crafting'

interface HelpGuideProps {
  onClose: () => void
}

type HelpTab = 'controls' | 'survival' | 'crafting' | 'biomes' | 'progression'

const tabLabels: Array<{ id: HelpTab; label: string }> = [
  { id: 'controls', label: 'Controls' },
  { id: 'survival', label: 'Survival' },
  { id: 'crafting', label: 'Crafting' },
  { id: 'biomes', label: 'Biomes' },
  { id: 'progression', label: 'Progression' },
]

function speakText(text: string) {
  const spoken = text.replace(/\s+/g, ' ').trim()
  if (!spoken) return

  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(spoken)
  utterance.rate = 0.85
  utterance.pitch = 1.1
  const voices = window.speechSynthesis.getVoices()
  const preferred = voices.find((voice) => voice.lang.startsWith('en') && voice.name.includes('Female'))
    || voices.find((voice) => voice.lang.startsWith('en'))
  if (preferred) utterance.voice = preferred
  window.speechSynthesis.speak(utterance)
}

function formatItemName(item: string) {
  return item
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getRecipeCategory(recipe: CraftingRecipe): 'Basic' | 'Tools & Weapons' | 'Food' | 'Special Items' {
  if (['wooden_sword', 'iron_sword', 'gold_sword', 'bow', 'copper_sword', 'copper_pickaxe', 'diamond_sword'].includes(recipe.output)) {
    return 'Tools & Weapons'
  }
  if (['cooked_chicken', 'cooked_beef', 'cooked_pork', 'salad', 'mushroom_stew'].includes(recipe.output)) {
    return 'Food'
  }
  if (['diamond', 'magic_lens', 'crystal_shield', 'clay_pot'].includes(recipe.output)) {
    return 'Special Items'
  }
  return 'Basic'
}

export function HelpGuide({ onClose }: HelpGuideProps) {
  const [activeTab, setActiveTab] = useState<HelpTab>('controls')
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.exitPointerLock?.()
    ;(window as any).__mindcraftOverlayOpen = true

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKey, true)
    return () => {
      ;(window as any).__mindcraftOverlayOpen = false
      window.removeEventListener('keydown', handleKey, true)
      window.speechSynthesis.cancel()
    }
  }, [onClose])

  const recipesByCategory = useMemo(() => {
    const grouped: Record<'Basic' | 'Tools & Weapons' | 'Food' | 'Special Items', CraftingRecipe[]> = {
      Basic: [],
      'Tools & Weapons': [],
      Food: [],
      'Special Items': [],
    }

    RECIPES.forEach((recipe) => {
      grouped[getRecipeCategory(recipe)].push(recipe)
    })

    return grouped
  }, [])

  const tabSpeech = useMemo(() => {
    switch (activeTab) {
      case 'controls':
        return [
          'Controls.',
          'W A S D equals move.',
          'Space equals jump.',
          'Left click equals mine or hunt with a weapon equipped.',
          'Right click drag equals look around.',
          'Click toolbar items to select tools and blocks.',
        ].join(' ')
      case 'survival':
        return [
          'Survival.',
          'Health drains when other stats hit zero.',
          'Hunger drains over time, eat food to restore it.',
          'Thirst drains over time, walk near water to drink.',
          'Warmth drains at night, place campfire or torch to stay warm.',
          'Tips. Hunt animals with weapons for meat. Cook raw meat with campfire.',
        ].join(' ')
      case 'crafting': {
        const parts: string[] = ['Crafting guide.']
        for (const [category, recipes] of Object.entries(recipesByCategory)) {
          parts.push(`${category}.`)
          recipes.forEach((recipe) => {
            parts.push(`${formatItemName(recipe.input1)} plus ${formatItemName(recipe.input2)} makes ${recipe.name} times ${recipe.outputCount}. ${recipe.description}`)
          })
        }
        return parts.join(' ')
      }
      case 'biomes':
        return [
          'Biomes.',
          'Hub, level 1, starting area with basic resources.',
          'Math Mountain, level 1, best for ores, iron, gold, and diamond.',
          'Science Jungle, level 2, best for wood, mushrooms, and crystals.',
          'Logic Labyrinth, level 3, copper, crystals, and balanced resources.',
          'Word Kingdom, level 4, clay, ice, and desert survival.',
        ].join(' ')
      case 'progression':
        return [
          'Progression.',
          'Answer questions on cyan interactive blocks.',
          'Earn 10 experience for each correct answer.',
          'Level up every 500 experience.',
          'Streaks give bonus experience.',
          'Unlock better tools by answering more questions.',
          'Wooden Pickaxe unlocks at 3 correct answers, Iron Pickaxe at 7, Gold Pickaxe at 12, Diamond Pickaxe at 20.',
        ].join(' ')
    }
  }, [activeTab, recipesByCategory])

  const readCurrentSection = () => {
    const selection = window.getSelection()
    const selectedText = selection?.toString().trim() ?? ''
    const anchorNode = selection?.anchorNode ?? null
    const focusNode = selection?.focusNode ?? null
    const selectionInside = !!contentRef.current && (
      (!anchorNode || contentRef.current.contains(anchorNode)) &&
      (!focusNode || contentRef.current.contains(focusNode))
    )

    speakText(selectedText && selectionInside ? selectedText : tabSpeech)
  }

  return (
    <div
        className="fixed inset-0 z-[110] flex items-center justify-center"
        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', padding: '24px', pointerEvents: 'auto' }}
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      >
        <div
          className="hide-scrollbar"
          onMouseDown={(event) => event.stopPropagation()}
        style={{
          width: 'min(980px, 100%)',
          maxHeight: '88vh',
          overflowY: 'auto',
          scrollbarWidth: 'none', /* Firefox */
          msOverflowStyle: 'none', /* IE/Edge */
          borderRadius: '24px',
          background: 'linear-gradient(180deg, #111827, #1f2937)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
          color: '#fff',
          padding: '24px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '28px', fontWeight: 900, margin: 0 }}>📖 Help & Guide</h2>
            <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.7)' }}>Highlight text, then press 🔊 to read just that part aloud.</p>
          </div>
          <button
            onMouseDown={(event) => { event.stopPropagation(); onClose() }}
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.18)',
              borderRadius: '12px',
              color: '#fff',
              padding: '10px 14px',
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            ✕ Close
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
          {tabLabels.map((tab) => (
            <button
              key={tab.id}
              onMouseDown={(e) => { e.stopPropagation(); setActiveTab(tab.id) }}
              style={{
                borderRadius: '999px',
                border: `1px solid ${activeTab === tab.id ? 'rgba(96,165,250,0.7)' : 'rgba(255,255,255,0.12)'}`,
                background: activeTab === tab.id ? 'rgba(59,130,246,0.22)' : 'rgba(255,255,255,0.06)',
                color: '#fff',
                padding: '10px 14px',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '14px',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          ref={contentRef}
          style={{
            borderRadius: '20px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.08)',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '24px', fontWeight: 900 }}>{tabLabels.find((tab) => tab.id === activeTab)?.label}</div>
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.68)', marginTop: '4px' }}>Press 🔊 to read this section, or highlight text first for selection-only reading.</div>
            </div>
            <button
              onMouseDown={(e) => { e.stopPropagation(); readCurrentSection() }}
              style={{
                flexShrink: 0,
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                border: '1px solid rgba(96,165,250,0.5)',
                background: 'rgba(59,130,246,0.18)',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '20px',
              }}
              title="Read this section or selected text"
            >
              🔊
            </button>
          </div>

          {activeTab === 'controls' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              {[
                ['WASD', 'Move'],
                ['Space', 'Jump'],
                ['Left Click', 'Mine/Hunt (with weapon equipped)'],
                ['Right Click Drag', 'Look around'],
                ['Toolbar Click', 'Select tools/blocks'],
              ].map(([key, value]) => (
                <div key={key} style={{ borderRadius: '16px', background: 'rgba(255,255,255,0.06)', padding: '14px', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: '12px', color: '#93c5fd', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{key}</div>
                  <div style={{ marginTop: '8px', fontSize: '15px', fontWeight: 700 }}>{value}</div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'survival' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                {[
                  ['❤️ Health', 'Drains when other stats hit 0'],
                  ['🍖 Hunger', 'Drains over time, eat food to restore'],
                  ['💧 Thirst', 'Drains over time, walk near water to drink'],
                  ['🌡️ Warmth', 'Drains at night, place campfire/torch to stay warm'],
                ].map(([title, text]) => (
                  <div key={title} style={{ borderRadius: '16px', background: 'rgba(255,255,255,0.06)', padding: '14px', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ fontSize: '16px', fontWeight: 800 }}>{title}</div>
                    <div style={{ marginTop: '8px', fontSize: '14px', lineHeight: 1.55, color: 'rgba(255,255,255,0.8)' }}>{text}</div>
                  </div>
                ))}
              </div>
              <div style={{ borderRadius: '16px', background: 'rgba(250,204,21,0.12)', padding: '16px', border: '1px solid rgba(250,204,21,0.2)' }}>
                <div style={{ fontSize: '16px', fontWeight: 800, marginBottom: '8px' }}>💡 Survival Tips</div>
                <ul style={{ margin: 0, paddingLeft: '20px', lineHeight: 1.7, color: 'rgba(255,255,255,0.84)' }}>
                  <li>Hunt animals with weapons for meat!</li>
                  <li>Cook raw meat with campfire!</li>
                </ul>
              </div>
            </>
          )}

          {activeTab === 'crafting' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {(Object.entries(recipesByCategory) as Array<[keyof typeof recipesByCategory, CraftingRecipe[]]>).map(([category, recipes]) => (
                <div key={category}>
                  <div style={{ fontSize: '18px', fontWeight: 800, marginBottom: '10px' }}>{category}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
                    {recipes.map((recipe) => {
                      const input1 = ITEM_EMOJIS[recipe.input1] || '❓'
                      const input2 = ITEM_EMOJIS[recipe.input2] || '❓'
                      const output = ITEM_EMOJIS[recipe.output] || recipe.emoji || '❓'
                      return (
                        <div key={recipe.id} style={{ borderRadius: '16px', background: 'rgba(255,255,255,0.06)', padding: '14px', border: '1px solid rgba(255,255,255,0.08)' }}>
                          <div style={{ fontSize: '16px', fontWeight: 800, lineHeight: 1.5 }}>
                            <span>{input1}</span> + <span>{input2}</span> = <span>{output}</span> {recipe.name} (x {recipe.outputCount})
                          </div>
                          <div style={{ marginTop: '8px', fontSize: '13px', color: 'rgba(255,255,255,0.78)', lineHeight: 1.5 }}>{recipe.description}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'biomes' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
              {[
                ['🏠 Hub (Level 1)', 'Starting area, basic resources'],
                ['⛰️ Math Mountain (Level 1)', 'Best for ores, iron, gold, diamond'],
                ['🌿 Science Jungle (Level 2)', 'Best for wood, mushrooms, crystals'],
                ['🧩 Logic Labyrinth (Level 3)', 'Copper, crystals, balanced'],
                ['📖 Word Kingdom (Level 4)', 'Clay, ice, desert survival'],
              ].map(([title, text]) => (
                <div key={title} style={{ borderRadius: '16px', background: 'rgba(255,255,255,0.06)', padding: '14px', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: '16px', fontWeight: 800 }}>{title}</div>
                  <div style={{ marginTop: '8px', fontSize: '14px', lineHeight: 1.55, color: 'rgba(255,255,255,0.8)' }}>{text}</div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'progression' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[
                'Answer questions on cyan (🟦) interactive blocks',
                'Earn 10 XP per correct answer',
                'Level up every 500 XP',
                'Streaks give bonus XP',
                'Unlock better tools by answering more questions',
                'Tools unlock at: Wooden Pickaxe (3), Iron Pickaxe (7), Gold Pickaxe (12), Diamond Pickaxe (20)',
              ].map((item) => (
                <div key={item} style={{ borderRadius: '16px', background: 'rgba(255,255,255,0.06)', padding: '14px', border: '1px solid rgba(255,255,255,0.08)', fontSize: '14px', lineHeight: 1.6 }}>
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
