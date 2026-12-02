import { expect, it } from "vitest"
import sharp from "sharp"
import * as THREE from "three"
import { createExperiment, experimentCamera, experimentReach, experimentSortAnchor, EXPERIMENT_KIND_LABELS, EXPERIMENT_PEOPLE,
  type ExperimentActor, type OverlapExperiment } from "../overlap-experiments"
import { experimentSprite } from "../overlap-experiment-assets"
import { spriteRow } from "../character-assets"
import { yawForView } from "./iso"
import { TILE_HEIGHT } from "../map/terrain"
import { characterOverlapBounds } from "./character-overlap"
import { overlapBiases, type OverlapParticipant } from "./overlap-order"
import { cartOffset, PACK_LEAD } from "../transport/assets"
import { BASE_CHARACTER_SCALE } from "../base-person/gait"

/** Surfaces closer than this are a legitimate painter's tie, not an error. */
const MARGIN = .08
/** Screen samples, in world units: under half a character texel. */
const STEP = .01
/** Misdrawn samples below two character texels are single-texel edge rounding. */
const VISIBLE = 8
/** Bodies with baked depth on both sides of each other interpenetrate; no painter's order exists. */
const ENTANGLED = .25
/** Anchors this close share one body's space (convoy bystanders are placed at random). */
const BODY = .3

const cells = new Map<string, Promise<{ data: Buffer; size: number }>>()
function depthCell(actor: ExperimentActor, view: number) {
  const asset = actor.sprite, row = asset.rowOffset + spriteRow(actor.heading * Math.PI / 180, yawForView(view), asset.directions)
  const key = `${asset.depth}:${row}:${asset.start + actor.frame}`
  let cell = cells.get(key)
  if (!cell) cells.set(key, cell = (async () => {
    const file = `public${asset.depth}`, size = (await sharp(file).metadata()).width! / asset.columns
    const data = await sharp(file).extract({ left: (asset.start + actor.frame) * size, top: row * size, width: size, height: size }).ensureAlpha().raw().toBuffer()
    return { data, size }
  })())
  return cell
}

/** `over` is drawn over `nearer`, which its baked depth places in front. */
interface Misdrawn { scene: string; over: string; nearer: string; samples: number }
const describe = (m: Misdrawn) => `${m.scene}: ${m.over} drawn over ${m.nearer} (${m.samples} samples)`

/** Composite the scene twice on the CPU: once by each figure's baked pose depth
 * (the physical answer) and once as the renderer draws it, after the global
 * painter's order has lifted whole figures by their overlap biases. Every
 * separate pair whose silhouettes meet must agree. Members of one team (cart,
 * driver, animal, handler) touch by construction and are left to the reviews. */
async function stacking(scene: Pick<OverlapExperiment, "id" | "view" | "actors" | "connections">) {
  const camera = experimentCamera(scene.view), view = camera.matrixWorldInverse.elements
  const team = new Map<string, number>()
  scene.connections.forEach((link, i) => [link.source, link.animal, link.driver].forEach(id => id && team.set(id, i)))
  const participants: OverlapParticipant[] = []
  const rasters: { cell: { data: Buffer; size: number }; size: number; center: [number, number]; x: number; y: number; distance: number }[] = []
  for (const [index, actor] of scene.actors.entries()) {
    const cell = await depthCell(actor, scene.view), size = actor.sprite.worldSize * actor.scale
    const depth = new THREE.DataTexture(new Uint8Array(cell.data), cell.size, cell.size); depth.flipY = true
    const material = new THREE.SpriteMaterial(), sprite = new THREE.Sprite(material), anchor = new THREE.Group()
    anchor.add(sprite); anchor.position.set(actor.x, TILE_HEIGHT + actor.elevation, actor.z); anchor.userData.heading = actor.heading * Math.PI / 180
    sprite.center.set(...actor.sprite.center); sprite.scale.setScalar(size); sprite.updateWorldMatrix(true, false)
    participants.push(characterOverlapBounds({ sprite, ids: sprite, overlapAnchor: anchor, ground: { value: new THREE.Vector4() },
      depth: { map: { value: depth }, enabled: { value: true } }, id: new THREE.Vector3((actor.sortId ?? index + 1) / 255, 0, 0),
      railPart: actor.sprite.railPart, railSeat: experimentSortAnchor(actor), railReach: experimentReach(actor) }, camera))
    const [x, y, z] = [anchor.position.x, anchor.position.y, anchor.position.z]
    rasters.push({ cell, size, center: actor.sprite.center,
      x: view[0] * x + view[4] * y + view[8] * z + view[12], y: view[1] * x + view[5] * y + view[9] * z + view[13],
      distance: -(view[2] * x + view[6] * y + view[10] * z + view[14]) })
    material.dispose(); depth.dispose()
  }
  const biases = overlapBiases(participants)
  // Same decoding as the sprite depth shader and spriteFrameBounds.
  const poseDepth = (r: typeof rasters[number], x: number, y: number) => {
    const u = (x - r.x) / r.size + r.center[0], v = (y - r.y) / r.size + r.center[1]
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return undefined
    const at = (Math.floor((1 - v) * r.cell.size) * r.cell.size + Math.floor(u * r.cell.size)) * 4, data = r.cell.data
    return data[at + 2] < 128 ? undefined : r.distance + (1 - 2 * (data[at] * 256 + data[at + 1]) / 65535) * r.size - .005
  }
  const misdrawn: Misdrawn[] = []
  let separate = 0, entangled = 0
  for (let i = 0; i < scene.actors.length; i++) for (let j = i + 1; j < scene.actors.length; j++) {
    const a = participants[i], b = participants[j], ta = team.get(scene.actors[i].id)
    if (ta !== undefined && ta === team.get(scene.actors[j].id)) continue
    if (Math.hypot(scene.actors[i].x - scene.actors[j].x, scene.actors[i].z - scene.actors[j].z) < BODY) continue
    if (a.left >= b.right || b.left >= a.right || a.bottom >= b.top || b.bottom >= a.top) continue
    let aFront = 0, bFront = 0, aWrong = 0, bWrong = 0
    for (let x = Math.max(a.left, b.left) + STEP / 2; x < Math.min(a.right, b.right); x += STEP)
      for (let y = Math.max(a.bottom, b.bottom) + STEP / 2; y < Math.min(a.top, b.top); y += STEP) {
        const da = poseDepth(rasters[i], x, y), db = poseDepth(rasters[j], x, y)
        if (da === undefined || db === undefined || Math.abs(da - db) < MARGIN) continue
        const drawnA = da - biases[i] < db - biases[j]
        if (da < db) { aFront++; if (!drawnA) aWrong++ } else { bFront++; if (drawnA) bWrong++ }
      }
    if (!aFront && !bFront) continue
    if (Math.min(aFront, bFront) > ENTANGLED * Math.max(aFront, bFront)) { entangled++; continue }
    separate++
    const [front, back, samples] = aWrong >= bWrong ? [i, j, aWrong] : [j, i, bWrong]
    if (samples >= VISIBLE) misdrawn.push({ scene: scene.id, over: scene.actors[back].kind, nearer: scene.actors[front].kind, samples })
  }
  return { misdrawn, separate, entangled }
}

type TeamKind = "horseCart" | "donkeyCart" | "packHorse" | "packDonkey"
/** One team centred on its cart axle or pack animal, and one road companion
 * walking the same way in the next lane, `along` its length and `lateral` out. */
function companionScene(team: TeamKind, view: number, heading: number, along: number, lateral: number, walker: number): OverlapExperiment {
  const angle = heading * Math.PI / 180, forward = [Math.sin(angle), Math.cos(angle)], right = [Math.cos(angle), -Math.sin(angle)]
  const actors: ExperimentActor[] = []
  const add = (kind: ExperimentActor["kind"], ahead: number, side: number, sortId: number, frame = 0) => {
    const variant = walker % 6, sprite = experimentSprite(kind, variant, "walk")
    actors.push({ id: `actor-${actors.length + 1}`, label: EXPERIMENT_KIND_LABELS[kind], kind, variant, color: "#ffffff",
      x: ahead * forward[0] + side * right[0], z: ahead * forward[1] + side * right[1], elevation: 0, heading, scale: 1, clip: "walk",
      frame: frame % sprite.frames, sprite, sortId })
  }
  if (team.endsWith("Cart")) {
    add(team, 0, 0, 1); add(team === "horseCart" ? "hitchedHorse" : "hitchedDonkey", -cartOffset(team === "horseCart" ? "horse" : "donkey") * BASE_CHARACTER_SCALE, 0, 1)
    add("cartDriver", 0, 0, 1)
  } else { add(team, 0, 0, 1); add("packHandler", PACK_LEAD * BASE_CHARACTER_SCALE, 0, 1) }
  // Vary the companion and their stride independently of where they walk.
  const mix = Math.imul(walker + 1, 2654435761) >>> 0
  add(EXPERIMENT_PEOPLE[mix % EXPERIMENT_PEOPLE.length], along, lateral, 2, mix >>> 8)
  const cart = team.endsWith("Cart")
  return { id: `${team} view ${view} heading ${heading} along ${along.toFixed(2)} side ${lateral}`, name: team, seed: 0, scenario: "flankingWalkers", view, actors,
    connections: cart ? [{ kind: "cart", source: "actor-1", animal: "actor-2", driver: "actor-3" }] : [{ kind: "lead", source: "actor-2", animal: "actor-1" }],
    engineOrder: [], manualOrder: [], reviewed: false, notes: "" }
}

/** Walkers beside carts and pack trains, as reported on 26 September: people on
 * the far side drawn over the cart bed, and legs showing through the animal. */
it("draws road companions in front of or behind every team as its baked depth requires", async () => {
  const misdrawn: Misdrawn[] = []
  let separate = 0, scenes = 0
  // Rear of the cart or pack animal to the lead animal's head, in 0.3 steps.
  const teams: [TeamKind, number, number][] = [["horseCart", -.9, 2.1], ["donkeyCart", -.9, 2], ["packHorse", -.9, 2.1], ["packDonkey", -.9, 2]]
  for (const [team, rear, head] of teams) for (let view = 0; view < 4; view++) for (let h = 0; h < 8; h++)
    for (let step = 0; rear + step * .3 <= head; step++) for (const lateral of [-.8, -.6, .6, .8]) {
      const result = await stacking(companionScene(team, view, h * 45, rear + step * .3, lateral, scenes++))
      misdrawn.push(...result.misdrawn); separate += result.separate
    }
  expect(separate).toBeGreaterThan(3000)
  expect(misdrawn.map(describe)).toEqual([])
}, 120000)

it("keeps generated road companions, following teams and convoys in baked-depth order", async () => {
  const misdrawn: Misdrawn[] = []
  let separate = 0
  for (const scenario of ["flankingWalkers", "followingTeams", "convoy"] as const) for (let seed = 0; seed < 40; seed++) {
    const scene = createExperiment(seed, scenario, 9, experimentSprite)
    for (let view = 0; view < 4; view++) {
      const result = await stacking({ ...scene, id: `${scene.id} view ${view}`, view })
      misdrawn.push(...result.misdrawn); separate += result.separate
    }
  }
  expect(separate).toBeGreaterThan(1000)
  expect(misdrawn.map(describe)).toEqual([])
}, 120000)
