import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

const COLORS = {
  link: '#3b82f6',
  code: '#22c55e',
  email: '#a855f7',
  phone: '#eab308',
  color: '#ec4899',
  text: '#6b7280',
}

export default function Stats() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    window.clipmind.getStats().then(setStats)
  }, [])

  if (!stats) return (
    <div className="flex-1 flex items-center justify-center text-white/30">Loading stats...</div>
  )

  const pieData = stats.by_category
    .filter((c) => c.count > 0 && c.category)
    .map((c) => ({ name: c.category, value: c.count, fill: COLORS[c.category] ?? '#6b7280' }))

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8">
      <div>
        <h2 className="text-lg font-bold text-white mb-1">Usage Stats</h2>
        <p className="text-sm text-white/40">{stats.total} total clips captured</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {stats.by_category.filter((c) => c.category).map((c) => (
          <div key={c.category} className="bg-white/5 rounded-xl p-4">
            <p className="text-xs text-white/40 capitalize mb-1">{c.category}</p>
            <p className="text-2xl font-bold" style={{ color: COLORS[c.category] ?? '#fff' }}>{c.count}</p>
          </div>
        ))}
      </div>

      {stats.recent_by_day.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white/60 mb-3">Last 7 days</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={stats.recent_by_day}>
              <XAxis dataKey="day" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                itemStyle={{ color: '#818cf8' }}
              />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {pieData.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white/60 mb-3">By category</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`}>
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                itemStyle={{ color: 'rgba(255,255,255,0.7)' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
