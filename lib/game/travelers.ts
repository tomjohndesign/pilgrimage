import { deriveSeed, makeRng, SEED_STREAM } from "./rng"
import { OLDER_TRAVELER_TYPES, rollCharacterAge } from "./character-age"
import { travelerBodyType } from "./base-person/population"
import type { GameMap } from "./map/types"

/**
 * Travelers on the road. Pure data — no three.js, no React — so identities can
 * be generated identically on both sides of the canvas boundary (the HUD names
 * the person the scene draws) and unit-tested headlessly.
 *
 * A traveler's identity is fixed at generation time; only their position along
 * the road changes per frame, and that lives in the render component. Identities
 * derive from the world seed, so seed 12345 always sends the same folk down the
 * same road.
 */

export type TravelerTypeId =
  | "peasant"
  | "pilgrim"
  | "merchant"
  | "friar"
  | "nun"
  | "knight"
  | "squire"
  | "minstrel"
  | "vendor"
  | "beggar"

/** Inclusive integer range for attribute rolls. */
export interface StatRange {
  min: number
  max: number
}

export interface TravelerTypeDef {
  id: TravelerTypeId
  label: string
  /** Calling's identifying UI colour; individual clothing can vary. */
  color: string
  /**
   * Share of the road, in percent. The weights sum to 100 so each one reads
   * directly as how much of the traffic that calling makes up.
   */
  weight: number
  /** Walking pace relative to the shared base speed. */
  paceMin: number
  paceMax: number
  /** Coin carried; what the town's stalls and tolls can hope to take. */
  gold: StatRange
  /** Social standing 0–100; who they expect to be received as. */
  status: StatRange
  /** Devotion 0–100; the pull of the relics themselves. */
  piety: StatRange
  /** Chance this traveler is out of work and might settle for it. */
  joblessChance: number
  /** How many trades they know, drawn from `skills`. */
  skillCount: StatRange
  /** The trades this calling can plausibly know. */
  skills: string[]
}

export const TRAVELER_TYPES: Record<TravelerTypeId, TravelerTypeDef> = {
  // The bulk of the road: local folk going about their business, poor and
  // half of them looking for work — the settlement's future labour.
  peasant: {
    id: "peasant",
    label: "Peasant",
    color: "#9c8b66",
    weight: 60.5,
    paceMin: 0.8,
    paceMax: 1.1,
    gold: { min: 10, max: 35 },
    status: { min: 5, max: 25 },
    piety: { min: 30, max: 80 },
    joblessChance: 0.6,
    skillCount: { min: 1, max: 2 },
    skills: ["farming", "herding", "woodcutting", "thatching", "milling", "labour"],
  },
  pilgrim: {
    id: "pilgrim",
    label: "Pilgrim",
    color: "#8a7f9e",
    weight: 18,
    paceMin: 0.8,
    paceMax: 1.1,
    gold: { min: 15, max: 60 },
    status: { min: 10, max: 40 },
    piety: { min: 60, max: 100 },
    joblessChance: 0.5,
    skillCount: { min: 0, max: 2 },
    skills: ["farming", "weaving", "carpentry", "cooking", "herb lore"],
  },
  merchant: {
    id: "merchant",
    label: "Merchant",
    color: "#b3762f",
    weight: 8.5,
    paceMin: 0.7,
    paceMax: 0.95,
    gold: { min: 60, max: 220 },
    status: { min: 40, max: 70 },
    piety: { min: 20, max: 60 },
    joblessChance: 0,
    skillCount: { min: 1, max: 3 },
    skills: ["haggling", "appraisal", "letters", "cart driving"],
  },
  friar: {
    id: "friar",
    // Keep the legacy calling ID for saved art and sound settings.
    label: "Monk",
    color: "#6d5638",
    weight: 5.5,
    paceMin: 0.75,
    paceMax: 1.0,
    gold: { min: 10, max: 25 },
    status: { min: 30, max: 60 },
    piety: { min: 70, max: 100 },
    joblessChance: 0,
    skillCount: { min: 1, max: 2 },
    skills: ["letters", "healing", "brewing", "chant"],
  },
  nun: {
    id: "nun", label: "Nun", color: "#45413b", weight: 2,
    paceMin: 0.75, paceMax: 1,
    gold: { min: 10, max: 25 }, status: { min: 30, max: 60 },
    piety: { min: 70, max: 100 }, joblessChance: 0,
    skillCount: { min: 1, max: 2 },
    skills: ["letters", "healing", "weaving", "chant"],
  },
  knight: {
    id: "knight",
    label: "Knight",
    color: "#96393a",
    weight: 3,
    paceMin: 1.1,
    paceMax: 1.4,
    gold: { min: 40, max: 120 },
    status: { min: 70, max: 100 },
    piety: { min: 30, max: 80 },
    joblessChance: 0,
    skillCount: { min: 1, max: 2 },
    skills: ["swordplay", "riding", "command", "falconry"],
  },
  // Squires arrive with their knight, never as an independent traffic roll.
  squire: {
    id: "squire", label: "Squire", color: "#973e38", weight: 0,
    paceMin: 0.9, paceMax: 1.1, gold: { min: 5, max: 20 },
    status: { min: 25, max: 50 }, piety: { min: 30, max: 80 },
    joblessChance: 0, skillCount: { min: 1, max: 2 },
    skills: ["riding", "mending", "swordplay", "horse care"],
  },
  minstrel: {
    id: "minstrel",
    label: "Minstrel",
    color: "#3f7d6c",
    weight: 1.5,
    paceMin: 0.9,
    paceMax: 1.2,
    gold: { min: 15, max: 50 },
    status: { min: 20, max: 50 },
    piety: { min: 10, max: 50 },
    joblessChance: 0.35,
    skillCount: { min: 1, max: 2 },
    skills: ["song", "lute", "juggling", "gossip"],
  },
  // Appearance metadata retained for the progression and saved asset settings.
  // Beggars are never rolled as a calling; the simulation preserves their identity.
  beggar: {
    id: "beggar",
    label: "Beggar",
    color: "#786c58",
    weight: 0,
    paceMin: 0.4,
    paceMax: 0.6,
    gold: { min: 5, max: 10 },
    status: { min: 0, max: 10 },
    piety: { min: 25, max: 85 },
    joblessChance: 0.8,
    skillCount: { min: 0, max: 1 },
    skills: ["labour", "mending", "herb lore"],
  },
  // Walks the road selling food and wine to the others (see lib/game/sim.ts).
  // Deliberately scarce — the generator still guarantees one per real crowd.
  vendor: {
    id: "vendor",
    label: "Vendor",
    color: "#d1a33c",
    weight: 1,
    paceMin: 0.7,
    paceMax: 0.95,
    gold: { min: 30, max: 120 },
    status: { min: 20, max: 50 },
    piety: { min: 10, max: 40 },
    joblessChance: 0,
    skillCount: { min: 1, max: 3 },
    skills: ["cooking", "brewing", "haggling", "cart driving"],
  },
}

/** Start fully supplied and rested; keep the rolls to preserve the seeded cast. */
const HUNGER: StatRange = { min: 100, max: 100 }
const THIRST: StatRange = { min: 100, max: 100 }
const STAMINA: StatRange = { min: 100, max: 100 }
/** Spirits of someone newly on the road, at the start or arriving from beyond the map. */
export const STARTING_HAPPINESS: StatRange = { min: 60, max: 90 }

const FIRST_NAMES = {
  Male: [
    "Aldous", "Cedric", "Edmund", "Godwin", "Jocelin", "Kenrick", "Leofric",
    "Norbert", "Piers", "Roger", "Tancred", "Ulric", "Venn",
  ],
  Female: [
    "Berta", "Dilys", "Frida", "Hawise", "Isolde", "Maude", "Osanna",
    "Quenild", "Sybil", "Wilmot", "Ysabel",
  ],
}

const BYNAMES = [
  "of the Vale", "the Stout", "of Greyford", "the Lame", "Longstride",
  "of the Marsh", "the Pious", "Fairhair", "of Thornbury", "the Quiet",
  "Threefingers", "of the Downs", "the Red", "Farwalker", "of Ashwell",
  "the Younger",
]

/**
 * What a traveler carries, wants, and can do. This is the raw material for the
 * settlement loop: piety pulls them to the relics, gold is what they can spend
 * once there, hunger/thirst/stamina are the needs the town can sell answers to,
 * and jobless + skills decide whether they might stay and work.
 */
export interface TravelerAttributes {
  gold: number
  /** Social standing, 0–100. */
  status: number
  /** Fullness and hydration, 0–100 — lower means more in need. */
  hunger: number
  thirst: number
  /** Devotion, 0–100. */
  piety: number
  /** Contentment, 0–100; low happiness draws them to taverns. */
  happiness: number
  /** 0–100 — the worn-out rest sooner. */
  stamina: number
  jobless: boolean
  skills: string[]
  /** Years. */
  age: number
}

export interface Traveler {
  /** The knight this independently named attendant travels with. */
  knightId?: number
  party?: import("./travel-parties").PartyMembership
  /** Stable identity, unique within a world's road travelers and companions. */
  id: number
  name: string
  type: TravelerTypeDef
  attributes: TravelerAttributes
  /** Starting position along the road as a fraction of its length, 0–1. */
  offset: number
  /** +1 walks west to east, -1 east to west. */
  direction: 1 | -1
  /** Personal multiplier on the shared base speed. */
  pace: number
}

export const TRAVELER_CALLINGS = Object.values(TRAVELER_TYPES).filter(type => type.weight > 0)
const TYPE_LIST = TRAVELER_CALLINGS
const TOTAL_WEIGHT = TYPE_LIST.reduce((sum, t) => sum + t.weight, 0)

function pickType(rng: () => number): TravelerTypeDef {
  let roll = rng() * TOTAL_WEIGHT
  for (const type of TYPE_LIST) {
    roll -= type.weight
    if (roll < 0) return type
  }
  return TYPE_LIST[TYPE_LIST.length - 1]
}

/** Uniform integer in an inclusive range. */
function rollStat(rng: () => number, range: StatRange): number {
  return range.min + Math.floor(rng() * (range.max - range.min + 1))
}

function rollSkills(rng: () => number, type: TravelerTypeDef): string[] {
  const count = rollStat(rng, type.skillCount)
  // Partial Fisher–Yates over a copy: the first `count` entries are the pick.
  const pool = [...type.skills]
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(rng() * (pool.length - i))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

function rollAttributes(rng: () => number, type: TravelerTypeDef, happiness: number): TravelerAttributes {
  return {
    happiness,
    gold: rollStat(rng, type.gold),
    status: rollStat(rng, type.status),
    hunger: rollStat(rng, HUNGER),
    thirst: rollStat(rng, THIRST),
    piety: rollStat(rng, type.piety),
    stamina: rollStat(rng, STAMINA),
    jobless: rng() < type.joblessChance,
    skills: rollSkills(rng, type),
    age: rollCharacterAge(rng, OLDER_TRAVELER_TYPES.some(id => id === type.id)),
  }
}

/** Travelers per 128 × 128 tiles; also the count on the reference map. */
export const DEFAULT_TRAFFIC = 12

/** Playtesting density limit: 10,000 travelers on the largest 512 × 512 map. */
export const MAX_TRAFFIC = 625

/** Convert the traffic density into a whole crowd using the generated map's area. */
export function travelerCountForMap(
  map: Pick<GameMap, "width" | "depth">,
  density: number = DEFAULT_TRAFFIC,
): number {
  if (!Number.isFinite(density) || density <= 0) return 0
  return Math.max(0, Math.round((map.width * map.depth * density) / (128 * 128)))
}

export function generateTravelers(seed: number, count: number): Traveler[] {
  const rng = makeRng(deriveSeed(seed, SEED_STREAM.travelers))
  const travelers: Traveler[] = []
  for (let i = 0; i < count; i++) {
    let type = pickType(rng)
    // Include a sister on normal roads, alongside the brother and vendor.
    if (i === count - 3 && count >= 6 && !travelers.some(t => t.type.id === "nun")) type = TRAVELER_TYPES.nun
    // A normal crowd includes a traveling brother, even on a quiet road.
    if (i === count - 2 && count >= 6 && !travelers.some(t => t.type.id === "friar")) type = TRAVELER_TYPES.friar
    // Any real crowd includes someone selling to it: if the weighted rolls
    // produced no vendor, the last traveler becomes one. Deterministic, since
    // it's a pure function of the rolls before it.
    if (i === count - 1 && count >= 6 && !travelers.some((t) => t.type.id === "vendor")) {
      type = TRAVELER_TYPES.vendor
    }
    // Match the body's seeded assignment used by the scene without consuming
    // another roll from the stream that determines attributes and movement.
    const firstNames = FIRST_NAMES[travelerBodyType(seed, type.id, i)]
    travelers.push({
      id: i,
      name: `${type.id === "friar" ? "Brother " : type.id === "nun" ? "Sister " : ""}${firstNames[Math.floor(rng() * firstNames.length)]} ${
        BYNAMES[Math.floor(rng() * BYNAMES.length)]
      }`,
      type,
      attributes: rollAttributes(rng, type, rollStat(makeRng(deriveSeed(seed, i + 130363)), STARTING_HAPPINESS)),
      offset: rng(),
      direction: rng() < 0.5 ? 1 : -1,
      pace: type.paceMin + rng() * (type.paceMax - type.paceMin),
    })
  }
  return travelers
}

/**
 * Newcomers who walk onto the map once the starting cast has begun to leave.
 * IDs climb in pairs from here, clear of the road cast, squires (1,000,000+)
 * and town households (2,000,000+): a newcomer is even, and a knight's squire
 * takes the odd ID after them.
 */
export const ARRIVAL_ID_BASE = 3_000_000

/** A stranger arriving from beyond the map: a new name, body, purse, faith,
 * skills and age, rolled from the seed and their own ID so a save rebuilds them.
 * The calling is chosen by whoever they replace on the road. */
export function generateArrival(seed: number, id: number, type: TravelerTypeDef, direction: 1 | -1): Traveler {
  const rng = makeRng(deriveSeed(seed ^ 0x4e455743, id))
  const firstNames = FIRST_NAMES[travelerBodyType(seed, type.id, id)]
  const name = `${type.id === "friar" ? "Brother " : type.id === "nun" ? "Sister " : ""}${firstNames[Math.floor(rng() * firstNames.length)]} ${
    BYNAMES[Math.floor(rng() * BYNAMES.length)]}`
  const happiness = rollStat(rng, STARTING_HAPPINESS)
  return { id, name, type, attributes: rollAttributes(rng, type, happiness), offset: direction === 1 ? 0 : 1, direction,
    pace: type.paceMin + rng() * (type.paceMax - type.paceMin) }
}

/** Reserve a separate ID range so traffic growth never changes an attendant's
 * identity or collides with road travelers and the founding town households. */
export function generateSquire(seed: number, knight: Traveler): Traveler {
  const id = knight.id >= ARRIVAL_ID_BASE ? knight.id + 1 : 1_000_000 + knight.id
  const rng = makeRng(deriveSeed(seed ^ 0x53515549, knight.id))
  const firstNames = FIRST_NAMES.Male
  const first = Math.floor(rng() * firstNames.length), byname = BYNAMES[Math.floor(rng() * BYNAMES.length)]
  const name = `${firstNames[first]} ${byname}` === knight.name
    ? `${firstNames[(first + 1) % firstNames.length]} ${byname}` : `${firstNames[first]} ${byname}`
  return { id, knightId: knight.id, name, type: TRAVELER_TYPES.squire,
    attributes: { ...rollAttributes(rng, TRAVELER_TYPES.squire, rollStat(rng, STARTING_HAPPINESS)), age: rollStat(rng, { min: 16, max: 25 }) },
    offset: knight.offset, direction: knight.direction, pace: 1 }
}
