import { useEffect, useState } from 'react'
import { getOverallStats, getPerformanceSnapshots, type PerformanceSnapshot } from '../services/patternEngine'
import { PopupWrapper, PopupHeader, PopupBody } from './PopupWrapper'

interface ParentDashboardProps {
  onClose: () => void
  playerName: string
}

interface Stats {
  totalAnswers: number
  correctAnswers: number
  overallAccuracy: number
  subjectStats: Record<string, { accuracy: number; total: number; correct: number }>
  weakTopics: Array<{ subject: string; topic: string; accuracy: number }>
  strongTopics: Array<{ subject: string; topic: string; accuracy: number }>
  totalSessions: number
  totalTimePlayed: number
}

const subjectEmojis: Record<string, string> = {
  math: '🏔️',
  science: '🌿',
  logic: '🌀',
  language: '📚',
}

const subjectNames: Record<string, string> = {
  math: 'Math Mountain',
  science: 'Science Jungle',
  logic: 'Logic Labyrinth',
  language: 'Word Kingdom',
}

export function ParentDashboard({ onClose, playerName }: ParentDashboardProps) {
  const [stats, setStats] = useState<Stats | null>(null)
  const [snapshots, setSnapshots] = useState<PerformanceSnapshot[]>([])
  const [pin, setPin] = useState('')
  const [authenticated, setAuthenticated] = useState(false)

  useEffect(() => {
    if (authenticated) {
      loadStats()
    }
  }, [authenticated])

  const loadStats = async () => {
    const s = await getOverallStats()
    setStats(s)
    const snaps = await getPerformanceSnapshots()
    setSnapshots(snaps)
  }

  // Simple 4-digit PIN gate (default: 1234)
  const handlePinSubmit = () => {
    if (pin === '1234') {
      setAuthenticated(true)
    } else {
      setPin('')
    }
  }

  if (!authenticated) {
    return (
      <PopupWrapper maxWidth="380px">
        <div style={{ padding: '32px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#1f2937', marginBottom: '8px' }}>Parent Zone</h2>
          <p style={{ color: '#9ca3af', marginBottom: '24px' }}>Enter PIN to view progress</p>
          <input
            type="password"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handlePinSubmit()}
            placeholder="• • • •"
            style={{
              width: '100%',
              textAlign: 'center',
              fontSize: '28px',
              letterSpacing: '1em',
              borderBottom: '4px solid #a5b4fc',
              outline: 'none',
              padding: '12px 0',
              color: '#1f2937',
              border: 'none',
              borderBottomWidth: '4px',
              borderBottomStyle: 'solid',
              borderBottomColor: '#a5b4fc',
            }}
            autoFocus
          />
          <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '8px' }}>Default: 1234</p>
          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button
              onClick={onClose}
              style={{
                flex: 1, border: '2px solid #e5e7eb', color: '#4b5563', fontWeight: 700,
                padding: '12px', borderRadius: '16px', background: '#fff', cursor: 'pointer',
              }}
            >Cancel</button>
            <button
              onClick={handlePinSubmit}
              disabled={pin.length !== 4}
              style={{
                flex: 1, background: '#6366f1', color: '#fff', fontWeight: 700,
                padding: '12px', borderRadius: '16px', border: 'none', cursor: 'pointer',
                opacity: pin.length !== 4 ? 0.4 : 1,
              }}
            >Enter</button>
          </div>
        </div>
      </PopupWrapper>
    )
  }

  if (!stats) {
    return (
      <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/70">
        <div className="text-white text-xl">Loading stats...</div>
      </div>
    )
  }

  return (
    <PopupWrapper maxWidth="640px">
      <PopupHeader
        title="📊 Parent Dashboard"
        subtitle={`${playerName}'s learning progress`}
        onClose={onClose}
      />
      <PopupBody>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Overview Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total Questions" value={stats.totalAnswers} emoji="📝" />
            <StatCard label="Accuracy" value={`${stats.overallAccuracy}%`} emoji="🎯" />
            <StatCard label="Sessions" value={stats.totalSessions} emoji="🎮" />
            <StatCard label="Time Played" value={`${stats.totalTimePlayed}m`} emoji="⏱️" />
          </div>

          {/* Subject Breakdown */}
          <div>
            <h3 className="text-lg font-bold text-gray-800 mb-4">Subject Performance</h3>
            <div className="space-y-3">
              {Object.entries(stats.subjectStats).map(([subject, data]) => (
                <div key={subject} className="flex items-center gap-4 bg-gray-50 rounded-2xl px-5 py-4">
                  <span className="text-2xl">{subjectEmojis[subject] || '📖'}</span>
                  <div className="flex-1">
                    <p className="font-bold text-gray-700">{subjectNames[subject] || subject}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${data.accuracy >= 70 ? 'bg-green-400' : data.accuracy >= 50 ? 'bg-yellow-400' : 'bg-orange-400'}`}
                          style={{ width: `${Math.min(data.accuracy, 100)}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-gray-600">{Math.round(data.accuracy)}%</span>
                    </div>
                  </div>
                  <span className="text-sm text-gray-400">{data.total} Qs</span>
                </div>
              ))}
              {Object.keys(stats.subjectStats).length === 0 && (
                <p className="text-gray-400 text-center py-4">No questions answered yet — start playing!</p>
              )}
            </div>
          </div>

          {/* Weak Areas */}
          {stats.weakTopics.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-4">⚠️ Needs Practice</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {stats.weakTopics.map((t, i) => (
                  <div key={i} className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3">
                    <p className="font-bold text-orange-700 capitalize">{t.topic}</p>
                    <p className="text-orange-500 text-sm">{t.subject} • {t.accuracy}% accuracy</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Strong Areas */}
          {stats.strongTopics.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-4">🌟 Strengths</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {stats.strongTopics.map((t, i) => (
                  <div key={i} className="bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                    <p className="font-bold text-green-700 capitalize">{t.topic}</p>
                    <p className="text-green-500 text-sm">{t.subject} • {t.accuracy}% accuracy</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detailed topic breakdown */}
          {snapshots.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-gray-800 mb-4">📈 All Topics</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 text-gray-500">Topic</th>
                      <th className="text-left py-2 text-gray-500">Subject</th>
                      <th className="text-right py-2 text-gray-500">Accuracy</th>
                      <th className="text-right py-2 text-gray-500">Attempts</th>
                      <th className="text-right py-2 text-gray-500">Trend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshots.map((s, i) => (
                      <tr key={i} className="border-b border-gray-100">
                        <td className="py-2 font-medium capitalize">{s.topic}</td>
                        <td className="py-2 text-gray-500 capitalize">{s.subject}</td>
                        <td className={`py-2 text-right font-bold ${s.accuracy >= 70 ? 'text-green-600' : s.accuracy >= 50 ? 'text-yellow-600' : 'text-orange-600'}`}>
                          {Math.round(s.accuracy)}%
                        </td>
                        <td className="py-2 text-right text-gray-500">{s.totalAttempts}</td>
                        <td className="py-2 text-right">
                          {s.recentTrend === 'improving' ? '📈' : s.recentTrend === 'declining' ? '📉' : '➡️'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </PopupBody>
    </PopupWrapper>
  )
}

function StatCard({ label, value, emoji }: { label: string; value: string | number; emoji: string }) {
  return (
    <div className="bg-gray-50 rounded-2xl p-4 text-center">
      <span className="text-2xl">{emoji}</span>
      <p className="text-2xl font-black text-gray-800 mt-1">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  )
}
