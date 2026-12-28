import { useEffect, useState } from 'react'

/**
 * HAVEN-inspired 270-degree SVG dial gauge adapted for SP-ExecQ metrics
 * (schedule load, approval rate) using the system's #ff8e3c -> #d9376e palette.
 */
export function SpatialDial({
  value,
  max = 100,
  label,
  sublabel,
  unit = '%',
  size = 180,
}: {
  value: number
  max?: number
  label: string
  sublabel?: string
  unit?: string
  size?: number
}) {
  const pct = Math.max(0, Math.min(1, max > 0 ? value / max : 0))
  const [animPct, setAnimPct] = useState(0)

  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimPct(pct))
    return () => cancelAnimationFrame(id)
  }, [pct])

  const r = 88
  const circ = 2 * Math.PI * r
  const sweep = circ * 0.75 // 270 degrees
  const dashOffset = sweep * (1 - animPct)
  const ticks = 31

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size * 0.88 }}>
        <svg viewBox="0 0 240 220" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="spDialGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ff8e3c" />
              <stop offset="60%" stopColor="#ff6b4a" />
              <stop offset="100%" stopColor="#d9376e" />
            </linearGradient>
          </defs>

          {/* 31 inner tick marks */}
          <g transform="translate(120,118)">
            {Array.from({ length: ticks }, (_, i) => {
              const deg = -135 + (i / (ticks - 1)) * 270
              const lit = i / (ticks - 1) <= animPct
              const major = i % 5 === 0
              return (
                <line
                  key={i}
                  x1="0"
                  y1={major ? -66 : -69}
                  x2="0"
                  y2={-74}
                  transform={`rotate(${deg})`}
                  stroke={lit ? '#0d0d0d' : 'rgba(13,13,13,0.16)'}
                  strokeWidth={major ? 2.2 : 1.4}
                  strokeLinecap="round"
                />
              )
            })}
          </g>

          {/* Background track */}
          <circle
            cx="120"
            cy="118"
            r={r}
            fill="none"
            stroke="#eff0f3"
            strokeWidth="18"
            strokeLinecap="round"
            strokeDasharray={`${sweep} ${circ}`}
            transform="rotate(135 120 118)"
          />

          {/* Active gradient arc */}
          <circle
            cx="120"
            cy="118"
            r={r}
            fill="none"
            stroke="url(#spDialGrad)"
            strokeWidth="18"
            strokeLinecap="round"
            strokeDasharray={`${sweep} ${circ}`}
            strokeDashoffset={dashOffset}
            transform="rotate(135 120 118)"
            style={{ transition: 'stroke-dashoffset 750ms cubic-bezier(.16,1,.3,1)' }}
          />
        </svg>

        {/* Center Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
          <div className="text-3xl font-bold tracking-tight text-[#0d0d0d] tabular-nums">
            {value}
            <span className="text-lg font-semibold text-[#d9376e]">{unit}</span>
          </div>
          <div className="mt-0.5 text-[11px] font-bold text-[#2a2a2a]/75">{label}</div>
        </div>
      </div>
      {sublabel && <div className="mt-1 text-center text-xs text-[#2a2a2a]/70">{sublabel}</div>}
    </div>
  )
}
