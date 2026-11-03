import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatWeightId } from '../formatLastPerformance'

function computeDomainMin(dataMin) {
  if (!Number.isFinite(dataMin)) {
    return 0
  }
  return Math.max(0, Math.floor(dataMin - 5))
}

function computeDomainMax(dataMax) {
  if (!Number.isFinite(dataMax)) {
    return 10
  }
  return Math.ceil(dataMax + 5)
}

function ProgressTooltip({ active, payload }) {
  if (!active || !Array.isArray(payload) || payload.length === 0) {
    return null
  }

  const point = payload[0]?.payload
  if (!point) {
    return null
  }

  const topWeightText =
    point.top_weight_kg !== null && point.top_weight_kg !== undefined
      ? `${formatWeightId(point.top_weight_kg)} kg`
      : '—'

  const bestE1rmText =
    point.best_e1rm !== null && point.best_e1rm !== undefined
      ? `${formatWeightId(point.best_e1rm)} kg`
      : '—'

  return (
    <div className="rounded-sm border border-border bg-surface px-3 py-2 text-xs text-text">
      <p className="mb-1 font-semibold text-muted">{point.fullDateLabel}</p>
      <div className="space-y-0.5 tabular-nums">
        <p className="flex items-center justify-between gap-3">
          <span className="text-muted">Beban tertinggi:</span>
          <span className="font-bold text-accent-ink">{topWeightText}</span>
        </p>
        <p className="flex items-center justify-between gap-3">
          <span className="text-muted">Estimasi 1RM:</span>
          <span className="font-bold text-success">{bestE1rmText}</span>
        </p>
      </div>
    </div>
  )
}

export function ExerciseProgressChart({ data = [] }) {
  const isSinglePoint = data.length === 1
  const dotRadius = isSinglePoint ? 5.5 : 3.5

  const formatXAxisTick = (pointIndex) => {
    return data[pointIndex]?.axisLabel ?? ''
  }

  const formatYAxisTick = (value) => {
    return formatWeightId(value)
  }

  return (
    <div className="min-w-0 w-full space-y-3">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-sm bg-accent-ink"
          />
          <span>Beban tertinggi (kg)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-sm bg-success"
          />
          <span>Estimasi 1RM (kg)</span>
        </span>
      </div>

      {/* Chart Container */}
      <div className="h-[224px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="pointIndex"
              tickFormatter={formatXAxisTick}
              stroke="var(--border)"
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={16}
              padding={{ left: 16, right: 16 }}
            />
            <YAxis
              width={36}
              domain={[computeDomainMin, computeDomainMax]}
              tickFormatter={formatYAxisTick}
              stroke="var(--border)"
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<ProgressTooltip />}
              cursor={{ stroke: 'var(--border)', strokeWidth: 1 }}
            />
            <Line
              type="monotone"
              dataKey="top_weight_kg"
              name="Beban tertinggi"
              stroke="var(--accent-ink)"
              strokeWidth={2.5}
              dot={{
                r: dotRadius,
                fill: 'var(--accent-ink)',
                stroke: 'var(--surface)',
                strokeWidth: 1.5,
              }}
              activeDot={{
                r: 6,
                fill: 'var(--accent-ink)',
                stroke: 'var(--surface)',
                strokeWidth: 2,
              }}
              connectNulls
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="best_e1rm"
              name="Estimasi 1RM"
              stroke="var(--success)"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={{
                r: dotRadius,
                fill: 'var(--success)',
                stroke: 'var(--surface)',
                strokeWidth: 1.5,
              }}
              activeDot={{
                r: 6,
                fill: 'var(--success)',
                stroke: 'var(--surface)',
                strokeWidth: 2,
              }}
              connectNulls
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

