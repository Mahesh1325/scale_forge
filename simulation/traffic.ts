import type { TrafficProfile } from '../domain/models.ts'

function integrateSegments(segments: TrafficProfile['segments'], startMs: number, endMs: number) {
  let arrivals = 0
  for (const segment of segments) {
    const left = Math.max(startMs, segment.startMs)
    const right = Math.min(endMs, segment.endMs)
    if (right <= left) continue
    const rate = (ms: number) => segment.startRps +
      (segment.endRps - segment.startRps) * ((ms - segment.startMs) / (segment.endMs - segment.startMs))
    arrivals += (rate(left) + rate(right)) * (right - left) / 2000
  }
  return arrivals
}

/** Integrate a validated workload over the half-open window [startMs, endMs). */
export function offeredInWindow(profile: TrafficProfile, startMs: number, endMs: number): number {
  if (profile.kind === 'segments') return integrateSegments(profile.segments, startMs, endMs)
  const period = profile.periodMs
  const first = startMs % period
  const firstEnd = Math.min(period, first + endMs - startMs)
  const remaining = endMs - startMs - (firstEnd - first)
  return integrateSegments(profile.segments, first, firstEnd) +
    Math.floor(remaining / period) * integrateSegments(profile.segments, 0, period) +
    integrateSegments(profile.segments, 0, remaining % period)
}
