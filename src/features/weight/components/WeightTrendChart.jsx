import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatWeightId } from '../../progress'
import { formatUtcTimestampShortId } from '../weightChartData'

function computeWeightDomainMin(dataMin) {
  if (!Number.isFinite(dataMin)) {
    return 40
  }
  return Math.max(0, Math.floor(dataMin - 1.5))
}

function computeWeightDomainMax(dataMax) {
  if (!Number.isFinite(dataMax)) {
    return 100
  }
  return Math.ceil(dataMax + 1.5)
}

function WeightTooltip({ active, payload }) {
  if (!active || !Array.isArray(payload) || payload.length === 0) {
    return null
  }

  const point = payload[0]?.payload
  if (!point) {
    return null
  }

  return (
    <div className="rounded-sm border border-border bg-surface px-3 py-2 text-xs text-text">
      <p className="mb-1 font-semibold text-muted">{point.fullDateLabel}</p>
      <div className="space-y-0.5 tabular-nums">
        {point.weightKg !== null && point.weightKg !== undefined && (
          <p className="flex items-center justify-between gap-3">
            <span className="text-muted">Berat harian:</span>
            <span className="font-semibold text-text">
              {formatWeightId(point.weightKg)} kg
            </span>
          </p>
        )}
        {point.avgKg !== null && point.avgKg !== undefined && (
          <p className="flex items-center justify-between gap-3">
            <span className="text-muted">Rata-rata 7 hari:</span>
            <span className="font-bold text-accent-ink">
              {formatWeightId(point.avgKg)} kg
            </span>
          </p>
        )}
        {point.expectedKg !== null && point.expectedKg !== undefined && (
          <p className="flex items-center justify-between gap-3">
            <span className="text-muted">Garis target:</span>
            <span className="font-semibold text-muted">
              {formatWeightId(point.expectedKg)} kg
            </span>
          </p>
        )}
      </div>
    </div>
  )
}

export function WeightTrendChart({ data = [], showTargetLine = false }) {
  const isSinglePoint = data.length === 1

  return (
    <div className="min-w-0 w-full space-y-3">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-sm bg-muted opacity-50"
          />
          <span>Harian</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-sm bg-accent-ink"
          />
          <span>Rata-rata 7 hari</span>
        </span>
        {showTargetLine && (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block w-3 border-t-2 border-dashed border-muted"
            />
            <span>Garis target</span>
          </span>
        )}
      </div>

      {/* ComposedChart Container */}
      <div className="h-[224px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="timestamp"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tickFormatter={formatUtcTimestampShortId}
              stroke="var(--border)"
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              tickLine={false}
              minTickGap={22}
              padding={{ left: 16, right: 16 }}
            />
            <YAxis
              width={38}
              domain={[computeWeightDomainMin, computeWeightDomainMax]}
              tickFormatter={(value) => formatWeightId(value)}
              stroke="var(--border)"
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<WeightTooltip />}
              cursor={{ stroke: 'var(--border)', strokeWidth: 1 }}
            />

            {/* (c) Target line (dashed var(--muted)) */}
            {showTargetLine && (
              <Line
                type="monotone"
                dataKey="expectedKg"
                name="Garis target"
                stroke="var(--muted)"
                strokeWidth={1.75}
                strokeDasharray="5 5"
                dot={
                  isSinglePoint
                    ? {
                        r: 4,
                        fill: 'var(--muted)',
                        stroke: 'var(--surface)',
                        strokeWidth: 1,
                      }
                    : false
                }
                activeDot={{
                  r: 4.5,
                  fill: 'var(--muted)',
                  stroke: 'var(--surface)',
                  strokeWidth: 1.5,
                }}
                connectNulls
                isAnimationActive={false}
              />
            )}

            {/* (a) Daily weight as faint dots (no connecting line) */}
            <Line
              type="monotone"
              dataKey="weightKg"
              name="Berat harian"
              stroke="none"
              dot={{
                r: isSinglePoint ? 5.5 : 3,
                fill: 'var(--muted)',
                fillOpacity: 0.45,
                stroke: 'var(--muted)',
                strokeWidth: 1,
              }}
              activeDot={{
                r: 5,
                fill: 'var(--text)',
                stroke: 'var(--surface)',
                strokeWidth: 1.5,
              }}
              isAnimationActive={false}
            />

            {/* (b) 7-day moving average as thick var(--accent-ink) line */}
            <Line
              type="monotone"
              dataKey="avgKg"
              name="Rata-rata 7 hari"
              stroke="var(--accent-ink)"
              strokeWidth={2.5}
              dot={
                isSinglePoint
                  ? {
                      r: 5,
                      fill: 'var(--accent-ink)',
                      stroke: 'var(--surface)',
                      strokeWidth: 1.5,
                    }
                  : false
              }
              activeDot={{
                r: 5.5,
                fill: 'var(--accent-ink)',
                stroke: 'var(--surface)',
                strokeWidth: 1.5,
              }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
