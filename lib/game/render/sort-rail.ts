import type * as THREE from "three"

/** Invisible, less than 1/100 of a character texel. Never applied to artwork. */
export const SORT_RAIL_OFFSET = .0001

/** Stable per drawable, including parts which share a selection ID. */
export function sortRailId(id: THREE.Vector3, part = 0): number {
  const object = Math.round(id.x * 255) + 256 * Math.round(id.y * 255) + 65536 * Math.round(id.z * 255)
  return object * 16 + part
}

export function sortRailOffset(id: number): number {
  // Multiplicative hash distributes nearby identities across the narrow rail.
  return ((Math.imul(id, 2654435761) >>> 0) / 0xffffffff * 2 - 1) * SORT_RAIL_OFFSET
}

/** Project the logical path and its local normal through the actual camera.
 * Body offsets are positions in the rig, not atlas registration points.
 * JS doubles retain the sub-pixel rail; quantization removes cardinal-angle
 * floating-point noise so exact ties use identity, never batch visitation. */
export function sortRailDistance(world: ArrayLike<number>, view: ArrayLike<number>, heading: number, id: number,
  seat?: { x: number; y?: number; z: number }, ground?: THREE.Vector4): number {
  const sin = Math.sin(heading), cos = Math.cos(heading), rail = sortRailOffset(id)
  const dx = (seat?.x ?? 0) * cos + (seat?.z ?? 0) * sin + cos * rail
  const dz = -(seat?.x ?? 0) * sin + (seat?.z ?? 0) * cos - sin * rail
  const dy = (seat?.y ?? 0) + (ground && ground.y > 0 ? -(ground.x * dx + ground.z * dz) / ground.y : 0)
  return Math.round(-(view[2] * (world[12] + dx) + view[6] * (world[13] + dy) + view[10] * (world[14] + dz) + view[14]) * 1e9) / 1e9
}

/** Ground a long body covers behind and ahead of its anchor, and half its width. */
export interface RailReach { back: number; front: number; side: number }

/** A body's ground line from rear to front; one point for an upright figure. */
export interface Footprint {
  /** Screen X and camera distance of each end, in camera-space world units. */
  x0: number; d0: number; x1: number; d1: number
  /** World X/Z of each end. */
  gx0: number; gz0: number; gx1: number; gz1: number
  /** Half the body's width; zero for upright figures. */
  side: number
}

/** Project the ground under a body, ignoring seat height, so figures and long
 * bodies compare where they stand rather than where their sort points sit. */
export function sortRailFootprint(world: ArrayLike<number>, view: ArrayLike<number>, heading: number,
  seat?: { x: number; z: number }, reach?: RailReach, ground?: THREE.Vector4): Footprint {
  const sin = Math.sin(heading), cos = Math.cos(heading), sloped = ground && ground.y > 0
  const sx = (seat?.x ?? 0) * cos + (seat?.z ?? 0) * sin, sz = -(seat?.x ?? 0) * sin + (seat?.z ?? 0) * cos
  const end = (along: number) => {
    const dx = sx + along * sin, dz = sz + along * cos, dy = sloped ? -(ground.x * dx + ground.z * dz) / ground.y : 0
    const x = world[12] + dx, y = world[13] + dy, z = world[14] + dz
    return [view[0] * x + view[4] * y + view[8] * z + view[12], -(view[2] * x + view[6] * y + view[10] * z + view[14]), x, z]
  }
  const [x0, d0, gx0, gz0] = end(-(reach?.back ?? 0)), [x1, d1, gx1, gz1] = reach ? end(reach.front) : [x0, d0, gx0, gz0]
  return { x0, d0, x1, d1, gx0, gz0, gx1, gz1, side: reach?.side ?? 0 }
}
