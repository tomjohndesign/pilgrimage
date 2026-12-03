"use client"

import { useContext, useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { buildingDetail } from "@/lib/game/render/scenery-detail"
import { cliffCorner, terrainCorner, cliffUpperHeight, withTerrainCornerQueries } from "@/lib/game/map/cliff-corners"
import { SHORE_CORNERS, shorelineCorners } from "@/lib/game/map/shoreline"
import { TILE_HEIGHT } from "@/lib/game/map/terrain"
import { groundHeight } from "@/lib/game/map/elevation"
import { tileToWorldX, tileToWorldZ, type GameMap } from "@/lib/game/map/types"

import { TerrainMapContext } from "./terrain-map-context"
import type { TerrainBlockBounds } from "@/lib/game/render/terrain-blocks"

/** Rims whose drop faces away from the camera widen to a hard, opaque border,
 * because no wall shows beneath them; rims above visible walls stay narrow. */
const RIM_VERTEX = /* glsl */ `
attribute vec2 aOutward;
attribute float aInset;
uniform float uFarWidth;
varying float vInset;
varying float vAway;
varying float vFarWidth;
void main() {
  vInset = aInset;
  // Hold far rims to one on-screen thickness. A diagonal rim seen edge-on
  // would otherwise read thicker than the square edges beside it.
  vec2 outward = normalize(aOutward);
  vec2 across = (viewMatrix * vec4(-outward.x, 0.0, -outward.y, 0.0)).xy;
  vec2 along = normalize((viewMatrix * vec4(-outward.y, 0.0, outward.x, 0.0)).xy);
  vFarWidth = uFarWidth * 0.7071 / max(abs(across.x * along.y - across.y * along.x), 0.2);
  // Row 2 of the view matrix is the camera's +Z axis in world space, which
  // points back toward the camera for this orthographic, fixed-pitch view.
  vec2 toward = normalize(vec2(viewMatrix[0][2], viewMatrix[2][2]));
  // Edge-on diagonal walls show no face either, so they count as far rims.
  vAway = 1.0 - smoothstep(0.15, 0.45, dot(outward, toward));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
const RIM_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uStrength;
uniform float uNearWidth;
uniform float uSpan;
varying float vInset;
varying float vAway;
varying float vFarWidth;
void main() {
  if (vInset * uSpan > mix(uNearWidth, vFarWidth, vAway)) discard;
  gl_FragColor = vec4(uColor, mix(uStrength, 1.0, vAway));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** Narrow rims follow exposed upper edges, leaving continuous slopes unmarked. */
export function ElevationEdges({ map: suppliedMap, bounds, revision: suppliedRevision }: { map?: GameMap; bounds?: TerrainBlockBounds; revision?: object }) {
  const contextMap = useContext(TerrainMapContext)
  const map = suppliedMap ?? contextMap!
  const revision = suppliedRevision ?? map
  const mesh = useRef<THREE.Mesh>(null)
  // Follow zoom alone, like buildings: under frame pressure the scenery level
  // rises even close up, and cliffs seen from behind would vanish with it.
  useFrame(({ scene }) => { if (mesh.current) mesh.current.visible = buildingDetail(scene) === 0 })
  const nearWidth = map.elevation?.settings.edgeWidth ?? 0.045
  const farWidth = map.elevation?.settings.backEdgeWidth ?? 0.06
  // Geometry spans the widest rim; the shader trims each to its view. A
  // diagonal rim facing the camera squarely needs about 1.22× the square width.
  const width = Math.max(nearWidth, farWidth * 1.25)
  const strength = map.elevation?.settings.edgeStrength ?? 0.7
  const geometry = useMemo(() => withTerrainCornerQueries(map, () => {
    const positions: number[] = [], outward: number[] = [], inset: number[] = []
    const quad = (p: number[][], ox: number, oz: number) => {
      for (const i of [0, 1, 2, 2, 1, 3]) { positions.push(...p[i]); outward.push(ox, oz); inset.push(i < 2 ? 0 : 1) }
    }
    const sides = [
      { dx: 1, dz: 0, a: [0.5, -0.5], b: [0.5, 0.5] },
      { dx: -1, dz: 0, a: [-0.5, 0.5], b: [-0.5, -0.5] },
      { dx: 0, dz: 1, a: [0.5, 0.5], b: [-0.5, 0.5] },
      { dx: 0, dz: -1, a: [-0.5, -0.5], b: [0.5, -0.5] },
    ]
    for (let z = bounds?.z ?? 0; z < (bounds?.endZ ?? map.depth); z++) for (let x = bounds?.x ?? 0; x < (bounds?.endX ?? map.width); x++) {
      if (map.water?.depth[z * map.width + x]) continue
      const cut = terrainCorner(map, x, z)
      const shore = shorelineCorners(map, x, z)
      if (cut && cliffCorner(map, x, z)) {
        const [dx, dz] = SHORE_CORNERS[cut.corner]
        const point = (end: number, inset: number) => {
          const px = dx * (.5 - end) - dx * inset / Math.SQRT2
          const pz = dz * (end - .5) - dz * inset / Math.SQRT2
          return [tileToWorldX(map, x) + px, TILE_HEIGHT + cliffUpperHeight(map, x, z, cut, px + .5, pz + .5) + .012, tileToWorldZ(map, z) + pz]
        }
        quad([point(0, 0), point(1, 0), point(0, width), point(1, width)], dx, dz)
      }
      for (const { dx, dz, a, b } of sides) {
        // These two square edges now belong to the lower half. Drawing their
        // old upper rims would stretch triangles down the new diagonal wall.
        if (cut && (SHORE_CORNERS[cut.corner][0] === dx || SHORE_CORNERS[cut.corner][1] === dz)) continue
        const nx = x + dx, nz = z + dz
        if (nx < 0 || nz < 0 || nx >= map.width || nz >= map.depth) continue
        // A half-tile shoreline joins these square edges into one surface.
        // Its old bank rim would otherwise float across the replacement half.
        if (shore.some((flag, c) => flag && (SHORE_CORNERS[c][0] === dx || SHORE_CORNERS[c][1] === dz))) continue
        if (map.tiles[nz * map.width + nx] === "water" && shorelineCorners(map, nx, nz)
          .some((flag, c) => flag && (SHORE_CORNERS[c][0] === -dx || SHORE_CORNERS[c][1] === -dz))) continue
        const gap = (p: number[]) => groundHeight(map, x + p[0] * (dz ? 0.99 : 1) - dx * 0.0001, z + p[1] * (dx ? 0.99 : 1) - dz * 0.0001)
          - groundHeight(map, x + p[0] * (dz ? 0.99 : 1) + dx * 0.0001, z + p[1] * (dx ? 0.99 : 1) + dz * 0.0001)
        const ga = gap(a), gb = gap(b), cutoff = 0.06
        if (Math.max(ga, gb) <= cutoff) continue
        // A cliff can taper into a slope partway along an edge.
        const lo = ga < cutoff ? (cutoff - ga) / (gb - ga) : 0
        const hi = gb < cutoff ? (ga - cutoff) / (ga - gb) : 1
        const point = (t: number, inset: number) => {
          const px = a[0] + (b[0] - a[0]) * t - dx * inset
          const pz = a[1] + (b[1] - a[1]) * t - dz * inset
          const y = cut ? TILE_HEIGHT + cliffUpperHeight(map, x, z, cut, px + .5, pz + .5) : groundHeight(map, x + px * 0.9999, z + pz * 0.9999)
          return [tileToWorldX(map, x) + px, y + 0.012, tileToWorldZ(map, z) + pz]
        }
        quad([point(lo, 0), point(hi, 0), point(lo, width), point(hi, width)], dx, dz)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
    g.setAttribute("aOutward", new THREE.Float32BufferAttribute(outward, 2))
    g.setAttribute("aInset", new THREE.Float32BufferAttribute(inset, 1))
    return g
  }), [revision, bounds, width])
  useEffect(() => () => geometry.dispose(), [geometry])
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: RIM_VERTEX, fragmentShader: RIM_FRAGMENT,
    uniforms: { uColor: { value: new THREE.Color("#342719") }, uStrength: { value: 0 }, uNearWidth: { value: 0 }, uFarWidth: { value: 0 }, uSpan: { value: 0 } },
    // One colour blends identically in any order, and far rims are opaque, so
    // a single double-sided pass matches three's back-then-front transparent
    // passes, which also flag the material for a program refresh on every draw.
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
  }), [])
  material.uniforms.uStrength.value = strength
  material.uniforms.uNearWidth.value = nearWidth
  material.uniforms.uFarWidth.value = farWidth
  material.uniforms.uSpan.value = width
  useEffect(() => () => material.dispose(), [material])
  return <mesh ref={mesh} name="elevation-rims" geometry={geometry} material={material} frustumCulled={false} />
}
