import { getAppColor } from '../utils/appColor.js'

const CATEGORIES = ['all', 'link', 'code', 'email', 'phone', 'color', 'text']

const CATEGORY_COLORS = {
  all: 'bg-white/20',
  link: 'bg-blue-600',
  code: 'bg-green-600',
  email: 'bg-purple-600',
  phone: 'bg-yellow-600',
  color: 'bg-pink-600',
  text: 'bg-gray-500',
}

export default function SearchBar({ query, onQueryChange, activeCategory, onCategoryChange, activeApp, onAppChange, apps = [] }) {
  return (
    <div className="flex flex-col gap-2.5 p-4 border-b border-white/10">
      <input
        type="text"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search clips..."
        className="w-full bg-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
        autoFocus
      />

      {/* Category filter */}
      <div className="flex gap-1.5 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat)}
            className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-all ${
              activeCategory === cat
                ? `${CATEGORY_COLORS[cat]} text-white`
                : 'bg-white/8 text-white/50 hover:bg-white/15'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* App filter — only shown if there are clips with source_app */}
      {apps.length > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => onAppChange('all')}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              activeApp === 'all' ? 'bg-white/20 text-white' : 'bg-white/8 text-white/50 hover:bg-white/15'
            }`}
          >
            All apps
          </button>
          {apps.map((app) => {
            const c = getAppColor(app)
            const isActive = activeApp === app
            return (
              <button
                key={app}
                onClick={() => onAppChange(app)}
                className="px-2.5 py-1 rounded-full text-xs font-medium transition-all flex items-center gap-1"
                style={{
                  background: isActive ? (c?.border + 'cc') : (c?.bg ?? 'rgba(255,255,255,0.08)'),
                  color: isActive ? '#fff' : (c?.text ?? 'rgba(255,255,255,0.5)'),
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: isActive ? 'transparent' : (c ? c.border + '40' : 'rgba(255,255,255,0.1)'),
                }}
              >
                <span className="font-bold">{app.charAt(0).toUpperCase()}</span>
                <span>{app.length > 10 ? app.slice(0, 10) + '…' : app}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
