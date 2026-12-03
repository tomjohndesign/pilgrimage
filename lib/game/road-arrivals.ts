import { knightLoadout } from "./knights"
import { deriveSeed, makeRng } from "./rng"
import type { PartyMembership } from "./travel-parties"
import {
  ARRIVAL_ID_BASE, generateArrival, generateSquire, TRAVELER_TYPES,
  type Traveler, type TravelerTypeId,
} from "./travelers"

/**
 * The road runs on past both edges of the map. Whoever walks off it has left
 * for good, and someone new walks on in their place: a stranger with their own
 * name, looks, purse, faith and skills, and so a fresh chance of stopping at
 * the shrine and settling. Each newcomer keeps the calling of the person they
 * replace, so the road keeps the mix it was generated with, and a company is
 * replaced by a new company of the same size.
 */

/** One newcomer. A knight's squire is not recorded: they follow from the knight. */
export interface RoadArrival {
  id: number
  /** The starting-cast place this newcomer took on the road. Traffic changes
   * keep or drop them with it, as they would the person they replaced. */
  slot: number
  calling: TravelerTypeId
  direction: 1 | -1
  party?: PartyMembership
}

export interface RoadCast {
  /** Starting-cast people, squires included, who have left the map. */
  departed: readonly number[]
  /** Newcomers still somewhere in the world. */
  arrivals: readonly RoadArrival[]
  /** The next newcomer's ID. */
  nextId: number
}

export const EMPTY_ROAD_CAST: RoadCast = { departed: [], arrivals: [], nextId: ARRIVAL_ID_BASE }

const PARTNER_CHANCE = .3

// Arrival records are never mutated, so each keeps one set of identities.
const people = new WeakMap<RoadArrival, readonly Traveler[]>()

/** The newcomer, and a knight's squire when their loadout has one. */
export function arrivalPeople(seed: number, arrival: RoadArrival): readonly Traveler[] {
  const cached = people.get(arrival)
  if (cached) return cached
  const person = generateArrival(seed, arrival.id, TRAVELER_TYPES[arrival.calling], arrival.direction)
  let result: Traveler[] = [{ ...person, ...(arrival.party ? { party: arrival.party } : {}) }]
  if (arrival.calling === "knight" && knightLoadout(arrival.id).squire) {
    const name = `${person.name.split(" ")[0]}’s company`
    const squire = generateSquire(seed, person)
    result = [{ ...person, party: { id: person.id, name, slot: 0 } }, { ...squire, party: { id: person.id, name, slot: 1 } }]
  }
  people.set(arrival, result)
  return result
}

/** The live road cast: the starting cast without those who left, then the
 * newcomers whose places are still on the road at the current traffic. */
export function castWithArrivals(base: Traveler[], cast: RoadCast, seed: number): Traveler[] {
  if (!cast.departed.length && !cast.arrivals.length) return base
  const departed = new Set(cast.departed)
  const places = new Set(base.flatMap(t => t.knightId === undefined ? [t.id] : []))
  return [
    ...base.filter(t => !departed.has(t.id)),
    ...cast.arrivals.flatMap(arrival => places.has(arrival.slot) ? arrivalPeople(seed, arrival) : []),
  ]
}

/**
 * Record people leaving together (one walker, or a whole company) and roll
 * whoever replaces them: one newcomer per place, with the same calling, all
 * travelling together when more than one left together.
 */
export function replaceDepartures(cast: RoadCast, leaving: readonly Traveler[], seed: number): RoadCast {
  const known = new Map(cast.arrivals.map(arrival => [arrival.id, arrival]))
  const gone = new Set(leaving.map(t => t.id))
  // Squires hold no place of their own; only the road cast and newcomers do.
  const places = leaving.flatMap(t => {
    if (t.knightId !== undefined || t.type.id === "squire") return []
    const slot = known.get(t.id)?.slot ?? (t.id < 1_000_000 ? t.id : undefined)
    return slot === undefined ? [] : [{ slot, calling: t.type.id }]
  })
  const departed = [...cast.departed, ...leaving.flatMap(t => known.has(t.id) || t.id >= ARRIVAL_ID_BASE ? [] : [t.id])]
  const arrivals = cast.arrivals.filter(arrival => !gone.has(arrival.id))
  if (!places.length) return { departed, arrivals, nextId: cast.nextId }

  const rng = makeRng(deriveSeed(seed ^ 0x41525256, cast.nextId))
  const direction: 1 | -1 = rng() < .5 ? 1 : -1
  const fresh: RoadArrival[] = places.map(({ slot, calling }, i) => ({ id: cast.nextId + 2 * i, slot, calling, direction }))
  if (fresh.length > 1) {
    const identities = fresh.map(arrival => generateArrival(seed, arrival.id, TRAVELER_TYPES[arrival.calling], direction))
    const leader = identities[0]
    const name = leader.type.id === "friar" ? "Brothers of the road" : `${leader.name.split(" ")[0]}’s company`
    const memberships: PartyMembership[] = fresh.map((_, slot) => ({ id: leader.id, name, slot }))
    if (leader.type.id !== "friar") for (let slot = 0; slot + 1 < fresh.length; slot += 2) {
      if (rng() >= PARTNER_CHANCE || identities[slot].attributes.age < 18 || identities[slot + 1].attributes.age < 18) continue
      memberships[slot].partnerId = fresh[slot + 1].id
      memberships[slot + 1].partnerId = fresh[slot].id
    }
    fresh.forEach((arrival, slot) => { arrival.party = memberships[slot] })
  }
  return { departed, arrivals: [...arrivals, ...fresh], nextId: cast.nextId + 2 * fresh.length }
}
