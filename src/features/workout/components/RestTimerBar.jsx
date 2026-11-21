import { useEffect, useState } from 'react'
import { SkipForward, Timer } from 'lucide-react'
import {
  EXTRA_REST_SECONDS,
  formatRestCountdown,
  getRemainingSeconds,
} from '../restTime'

function RestTimerBarContent({ timer, onAddSeconds, onSkip, onComplete }) {
  const [nowMs, setNowMs] = useState(timer.startedAt)

  useEffect(() => {
    const tick = () => {
      const currentNow = Date.now()
      if (currentNow >= timer.endAt) {
        const endHandler = onComplete ?? onSkip
        endHandler?.(timer.endAt)
        return
      }
      setNowMs(currentNow)
    }

    tick()
    const intervalId = window.setInterval(tick, 250)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [timer.endAt, onComplete, onSkip])

  const handleSkipClick = () => {
    onSkip?.(Math.min(Date.now(), timer.endAt))
  }

  const remainingSeconds = getRemainingSeconds(timer.endAt, nowMs)
  const remainingMs = Math.max(0, timer.endAt - nowMs)
  const progressRatio =
    timer.durationMs > 0
      ? Math.min(1, Math.max(0, remainingMs / timer.durationMs))
      : 0

  return (
    <div
      role="region"
      aria-label="Timer istirahat"
      className="fixed bottom-14 left-0 right-0 z-40 border-t border-border bg-surface text-text"
    >
      {/* Progress Track */}
      <div className="h-1 w-full bg-accent-dim">
        <div
          className="h-full bg-accent transition-[width] duration-200"
          style={{ width: `${Math.round(progressRatio * 100)}%` }}
        />
      </div>

      {/* Bar Content */}
      <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Timer
            size={18}
            className="shrink-0 text-accent-ink"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              Istirahat
            </p>
            <p className="text-xl font-bold leading-none text-text tabular-nums">
              {formatRestCountdown(remainingSeconds)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onAddSeconds}
            className="inline-flex h-12 min-w-[48px] items-center justify-center rounded-sm border border-border bg-surface-2 px-3 text-xs font-semibold text-text tabular-nums transition hover:border-accent active:scale-95"
          >
            +{EXTRA_REST_SECONDS} dtk
          </button>

          <button
            type="button"
            onClick={handleSkipClick}
            className="inline-flex h-12 min-w-[48px] items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-semibold text-on-accent transition active:scale-95"
          >
            <SkipForward size={14} aria-hidden="true" />
            <span>Lewati</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export function RestTimerBar({ timer, onAddSeconds, onSkip, onComplete }) {
  if (!timer) return null

  return (
    <RestTimerBarContent
      key={timer.startedAt}
      timer={timer}
      onAddSeconds={onAddSeconds}
      onSkip={onSkip}
      onComplete={onComplete}
    />
  )
}
