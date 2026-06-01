import { useGameStore } from '../store/gameStore'

interface StartScreenProps {
  onStart: () => void
  onParentDash?: () => void
}

export function StartScreen({ onStart, onParentDash }: StartScreenProps) {
  const { startGame, player } = useGameStore()

  const handleStart = () => {
    startGame()
    onStart()
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500">
      {/* Animated background particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-4 h-4 bg-white/10 rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 3}s`,
            }}
          />
        ))}
      </div>

      <div className="relative text-center px-8">
        {/* Logo / Title */}
        <div className="mb-8">
          <h1 className="text-7xl font-black text-white mb-2 drop-shadow-lg">
            🧊 MindCraft
          </h1>
          <p className="text-2xl text-white/80 font-medium">
            Explore • Build • Learn
          </p>
        </div>

        {/* Robot buddy intro */}
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 mb-8 max-w-md mx-auto border border-white/20">
          <div className="text-5xl mb-3">🤖</div>
          <p className="text-white text-lg leading-relaxed">
            Hi there, Explorer! I'm <span className="font-bold text-yellow-300">Byte</span>, your robot buddy!
            Ready to explore amazing worlds together?
          </p>
        </div>

        {/* World preview cards */}
        <div className="flex justify-center gap-4 mb-8 flex-wrap">
          <BiomeCard emoji="🏔️" name="Math Mountain" color="from-blue-400 to-blue-600" />
          <BiomeCard emoji="🌿" name="Science Jungle" color="from-green-400 to-green-600" />
          <BiomeCard emoji="🌀" name="Logic Labyrinth" color="from-purple-400 to-purple-600" />
          <BiomeCard emoji="📚" name="Word Kingdom" color="from-yellow-400 to-orange-500" />
        </div>

        {/* Start button */}
        <button
          onClick={handleStart}
          className="bg-white text-indigo-600 font-black text-2xl px-12 py-5 rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all active:scale-95 animate-bounce"
        >
          🚀 Start Adventure!
        </button>

        <p className="text-white/50 text-sm mt-6">
          Use WASD to move • Mouse to look • Space to jump
        </p>

        {/* Parent access */}
        {onParentDash && (
          <button
            onClick={onParentDash}
            className="mt-4 text-white/30 hover:text-white/60 text-sm transition-colors"
          >
            🔒 Parent Dashboard
          </button>
        )}
      </div>
    </div>
  )
}

function BiomeCard({ emoji, name, color }: { emoji: string; name: string; color: string }) {
  return (
    <div className={`bg-gradient-to-br ${color} rounded-2xl px-4 py-3 shadow-lg`}>
      <span className="text-2xl">{emoji}</span>
      <p className="text-white text-xs font-bold mt-1">{name}</p>
    </div>
  )
}
