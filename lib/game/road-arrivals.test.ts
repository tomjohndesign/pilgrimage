import { describe, expect, it } from "vitest"
import { DEFAULT_WALK_SPEED } from "./base-person/gait"
import { GAME_DAY_SECONDS } from "./calendar"
import { knightLoadout } from "./knights"
import { generateMap } from "./map/generate-map"
import { castWithArrivals, EMPTY_ROAD_CAST, replaceDepartures } from "./road-arrivals"
import { simulationSaveSchema } from "./save/schema"
import { captureSimulation, restoreSimulation } from "./save/simulation"
import { admitCast, createSim, stepSim } from "./sim"
import { withTravelParties } from "./travel-parties"
import { ARRIVAL_ID_BASE, generateTravelers, travelerCountForMap } from "./travelers"

const SEED = 4242
const startingCast = (count = 40) => withTravelParties(generateTravelers(SEED, count), SEED)

describe("replacing those who leave the map", () => {
  it("replaces a lone walker with a stranger of the same calling", () => {
    const cast = startingCast()
    const walker = cast.find(t => !t.party)!
    const record = replaceDepartures(EMPTY_ROAD_CAST, [walker], SEED)
    expect(record.departed).toEqual([walker.id])
    expect(record.arrivals).toMatchObject([{ id: ARRIVAL_ID_BASE, slot: walker.id, calling: walker.type.id }])
    expect(record.nextId).toBe(ARRIVAL_ID_BASE + 2)
    const live = castWithArrivals(cast, record, SEED)
    expect(live).toHaveLength(cast.length)
    expect(live.some(t => t.id === walker.id)).toBe(false)
    const newcomer = live.find(t => t.id === ARRIVAL_ID_BASE)!
    expect(newcomer.type).toBe(walker.type)
    expect(newcomer.name).not.toBe(walker.name)
    expect([newcomer.attributes.hunger, newcomer.attributes.thirst, newcomer.attributes.stamina]).toEqual([100, 100, 100])
    // A pure function of the seed and the history, kept as one identity.
    expect(replaceDepartures(EMPTY_ROAD_CAST, [walker], SEED)).toEqual(record)
    expect(castWithArrivals(cast, record, SEED).find(t => t.id === ARRIVAL_ID_BASE)).toBe(newcomer)
  })

  it("replaces a company with a new company of the same size, and a newcomer in turn", () => {
    const cast = startingCast()
    const leader = cast.find(t => t.party && t.type.id !== "knight")!
    const company = cast.filter(t => t.party?.id === leader.party!.id)
    let record = replaceDepartures(EMPTY_ROAD_CAST, company, SEED)
    expect(record.arrivals).toHaveLength(company.length)
    const newcomers = castWithArrivals(cast, record, SEED).filter(t => t.id >= ARRIVAL_ID_BASE)
    expect(newcomers.map(t => t.party?.slot)).toEqual(company.map((_, slot) => slot))
    expect(new Set(newcomers.map(t => t.party?.id))).toEqual(new Set([ARRIVAL_ID_BASE]))
    expect(newcomers.every((t, i) => t.type === company[i].type)).toBe(true)
    expect(new Set(newcomers.map(t => t.direction)).size).toBe(1)

    // When a newcomer leaves in turn, the place passes on again.
    record = replaceDepartures(record, [newcomers[0]], SEED)
    expect(record.departed).toHaveLength(company.length)
    expect(record.arrivals.map(a => a.slot).sort()).toEqual(company.map(t => t.id).sort())
    expect(castWithArrivals(cast, record, SEED)).toHaveLength(cast.length)
  })

  it("brings a newcomer knight's squire with them, and both leave together", () => {
    const cast = startingCast(300)
    const knight = cast.find(t => t.type.id === "knight")!
    // The first newcomer ID whose loadout brings a squire.
    let nextId = ARRIVAL_ID_BASE
    while (!knightLoadout(nextId).squire) nextId += 2
    let record = replaceDepartures({ ...EMPTY_ROAD_CAST, nextId }, [knight], SEED)
    expect(record.arrivals).toMatchObject([{ id: nextId, slot: knight.id, calling: "knight" }])
    let live = castWithArrivals(cast, record, SEED)
    expect(live).toHaveLength(cast.length + 1)
    const newcomer = live.find(t => t.id === nextId)!
    const attendant = live.find(t => t.knightId === nextId)!
    expect(attendant.id).toBe(nextId + 1)
    expect([newcomer.party?.id, attendant.party?.id]).toEqual([nextId, nextId])

    record = replaceDepartures(record, [newcomer, attendant], SEED)
    expect(record.departed).toEqual([knight.id])
    expect(record.arrivals).toMatchObject([{ slot: knight.id, calling: "knight" }])
    live = castWithArrivals(cast, record, SEED)
    expect(live.some(t => t.id === nextId || t.id === nextId + 1)).toBe(false)
  })

  it("keeps newcomers in step with the traffic setting by the place they took", () => {
    const cast = startingCast(40)
    const last = cast.filter(t => t.knightId === undefined && !t.party).at(-1)!
    const record = replaceDepartures(EMPTY_ROAD_CAST, [last], SEED)
    const fewer = startingCast(last.id)
    expect(castWithArrivals(fewer, record, SEED).some(t => t.id >= ARRIVAL_ID_BASE)).toBe(false)
    expect(castWithArrivals(startingCast(40), record, SEED).some(t => t.id >= ARRIVAL_ID_BASE)).toBe(true)
  })
})

describe("a world whose road cast changes", () => {
  it("keeps its population, and saves and restores who has come and gone", () => {
    const map = generateMap({ seed: SEED })
    const base = startingCast(travelerCountForMap(map, 40))
    const sim = createSim(base, map)
    let cast = base, record = sim.roadCast
    for (let elapsed = 0; elapsed < 4 * GAME_DAY_SECONDS; elapsed += .5) {
      stepSim(sim, cast, map, DEFAULT_WALK_SPEED, .5)
      if (sim.roadCast === record) continue
      record = sim.roadCast
      cast = castWithArrivals(base, record, SEED)
      admitCast(sim, cast, map, sim.relic)
    }
    expect(sim.roadCast.arrivals.length).toBeGreaterThan(5)
    expect(sim.travelers.size).toBe(cast.length)
    expect(Math.abs(cast.length - base.length)).toBeLessThanOrEqual(3)

    const saved = simulationSaveSchema.parse(JSON.parse(JSON.stringify(captureSimulation(sim, "sprites"))))
    const restoredCast = castWithArrivals(base, saved.roadCast!, SEED)
    expect(restoredCast.map(t => [t.id, t.name])).toEqual(cast.map(t => [t.id, t.name]))
    const fresh = createSim(restoredCast, map)
    restoreSimulation(fresh, saved, restoredCast, map)
    expect(fresh.roadCast).toEqual(sim.roadCast)
    for (const [id, before] of sim.travelers) expect(fresh.travelers.get(id)?.gold).toBe(before.gold)
  }, 120000)
})
