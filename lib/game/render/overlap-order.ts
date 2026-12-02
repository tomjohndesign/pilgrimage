import type { Footprint } from "./sort-rail"

/** Screen silhouette, physical pose depth range, and global rail sort key.
 * Distances grow away from the camera. Every drawable is independent. */
export interface OverlapParticipant {
  left: number; right: number; bottom: number; top: number
  near: number; far: number
  distance: number
  /** Stable identity breaks coincident rail depths. */
  order: number
  /** Ground under the body. Long bodies sort against separate figures by it. */
  footprint?: Footprint
}

export const OVERLAP_CLEARANCE = .001
/** Ground distances closer than this leave a pair in rail order. */
const GROUND_TIE = .001

/** Shared by rendering and the playground's recorded back-to-front baseline. */
export function overlapOrder(participants: readonly Pick<OverlapParticipant, "distance" | "order">[]): number[] {
  return Array.from({ length: participants.length }, (_, i) => i).sort((a, b) =>
    participants[b].distance - participants[a].distance || participants[a].order - participants[b].order)
}

const long = (f: Footprint) => f.gx0 !== f.gx1 || f.gz0 !== f.gz1
/** The middle of `f` stands within `body`'s rectangle: a rider or an entangled pair. */
function inside(f: Footprint, body: Footprint) {
  const ux = body.gx1 - body.gx0, uz = body.gz1 - body.gz0, length = Math.hypot(ux, uz)
  if (!length) return false
  const px = (f.gx0 + f.gx1) / 2 - body.gx0, pz = (f.gz0 + f.gz1) / 2 - body.gz0
  const along = (px * ux + pz * uz) / length
  return along >= 0 && along <= length && Math.abs(px * uz - pz * ux) / length < body.side
}
/** Camera distance of the ground line at screen column `x`, clamped to its ends. */
function groundAt(f: Footprint, x: number) {
  const span = f.x1 - f.x0
  if (Math.abs(span) < 1e-6) return f.d0 === f.d1 ? f.d0 : undefined
  const t = Math.min(1, Math.max(0, (x - f.x0) / span))
  return f.d0 + (f.d1 - f.d0) * t
}

/** Whether `a` stands nearer the camera than `b` where their screen columns
 * meet. A cart or animal's single sort point lies well behind its nearer end,
 * so a walker beside that end would otherwise be drawn over it. Undefined
 * keeps rail order: two upright figures, parts of one team (shared selection
 * ID), or a body standing inside another. */
export function groundFront(a: OverlapParticipant, b: OverlapParticipant): boolean | undefined {
  const fa = a.footprint, fb = b.footprint
  if (!fa || !fb || Math.floor(a.order / 16) === Math.floor(b.order / 16) || (!long(fa) && !long(fb))) return undefined
  if (inside(fa, fb) || inside(fb, fa)) return undefined
  if (Math.max(fa.d0, fa.d1) < Math.min(fb.d0, fb.d1) - GROUND_TIE) return true
  if (Math.max(fb.d0, fb.d1) < Math.min(fa.d0, fa.d1) - GROUND_TIE) return false
  const aLo = Math.min(fa.x0, fa.x1), aHi = Math.max(fa.x0, fa.x1), bLo = Math.min(fb.x0, fb.x1), bHi = Math.max(fb.x0, fb.x1)
  const lo = Math.max(aLo, bLo), hi = Math.min(aHi, bHi)
  // Shared columns compare at their middle; otherwise at the facing ends.
  const [xa, xb] = lo <= hi ? [(lo + hi) / 2, (lo + hi) / 2] : aHi < bLo ? [aHi, bLo] : [aLo, bHi]
  const da = groundAt(fa, xa), db = groundAt(fb, xb)
  if (da === undefined || db === undefined || Math.abs(da - db) < GROUND_TIE) return undefined
  return da < db
}

/** For each figure, the overlapping figures it must cover. Bounds only limit
 * which pairs constrain each other. An X sweep avoids comparing every pair in
 * a dispersed crowd. */
function coverage(participants: readonly OverlapParticipant[], rank: Int32Array, ordered: readonly number[]) {
  const behind: number[][] = Array.from({ length: participants.length }, () => [])
  const sweep = ordered.slice().sort((a, b) => participants[a].left - participants[b].left)
  const active: number[] = []
  for (const i of sweep) {
    const p = participants[i]
    let keep = 0
    for (const j of active) {
      const q = participants[j]
      if (q.right <= p.left) continue
      active[keep++] = j
      if (p.top <= q.bottom || q.top <= p.bottom) continue
      if (groundFront(p, q) ?? rank[i] > rank[j]) behind[i].push(j)
      else behind[j].push(i)
    }
    active.length = keep; active.push(i)
  }
  return behind
}

/** Walk figures in rail order, resolving each only after everything it
 * covers, so ground corrections move just the figures they involve. A cycle
 * is broken where the walk closes it. */
function resolveOrder(participants: readonly OverlapParticipant[], resolved: (i: number, behind: readonly number[], done: Uint8Array) => void) {
  const count = participants.length, ordered = overlapOrder(participants), rank = new Int32Array(count)
  ordered.forEach((index, i) => { rank[index] = i })
  const behind = coverage(participants, rank, ordered), state = new Uint8Array(count)
  const visit = (i: number) => {
    state[i] = 1
    for (const j of behind[i]) if (!state[j]) visit(j)
    resolved(i, behind[i], state)
    state[i] = 2
  }
  for (const i of ordered) if (!state[i]) visit(i)
}

/** Back-to-front order every overlapping pair is drawn in. */
export function overlapDrawOrder(participants: readonly OverlapParticipant[]): number[] {
  const order: number[] = []
  resolveOrder(participants, i => { order.push(i) })
  return order
}

/** Depth bias lifting each figure in front of everything it covers. */
export function overlapBiases(participants: readonly OverlapParticipant[], out: Float32Array<ArrayBufferLike> = new Float32Array(participants.length)): Float32Array<ArrayBufferLike> {
  const count = participants.length
  if (out.length < count) out = new Float32Array(count)
  out.fill(0, 0, count)
  if (count < 2) return out
  resolveOrder(participants, (i, behind, done) => {
    let bias = 0
    for (const j of behind) if (done[j] === 2) bias = Math.max(bias, participants[i].far - participants[j].near + out[j] + OVERLAP_CLEARANCE)
    out[i] = bias
  })
  return out
}
