import { describe, expect, it } from "vitest"
import { gatheringSitting } from "./party-gathering"
import { withTravelParties, partyRoadDelta, partyNeedDrain, PARTY_NEED_FLOOR, ANIMAL_NEED_DRAIN } from "./travel-parties"
import { ARRIVAL_ID_BASE, generateTravelers, TRAVELER_TYPES, type Traveler } from "./travelers"
import { castWithArrivals } from "./road-arrivals"
import { admitCast, BEGGAR_DELAY_SECONDS, BEGGAR_RECOVERY_GOLD, createSim, stepSim, type SimState } from "./sim"
import { GAME_HOUR_SECONDS } from "./calendar"
import { DEFAULT_WALK_SPEED } from "./base-person/gait"
import { BUILD_CATALOG, DEFAULT_BALANCE } from "./balance"
import { jobBuildings } from "./settlement"
import { roadLanePoint } from "./map/road-lane"
import { tileToWorldX, tileToWorldZ, worldToTileX, worldToTileZ, type GameMap } from "./map/types"
import { shrineVisitPlan } from "./shrine-visit"
import { generateMap } from "./map/generate-map"
import type { TravelParty } from "./travel-parties"
import { captureSimulation, restoreSimulation } from "./save/simulation"
import { simulationSaveSchema } from "./save/schema"

function fixture(count = 6, direction: 1 | -1 = 1) {
  const map: GameMap = { width: 80, depth: 20, seed: 42, tiles: Array(1600).fill("grass"), buildings: [],
    road: Array.from({ length: 80 }, (_, x) => ({ x, z: 5 })), shortcuts: [] }
  for (const p of map.road!) map.tiles[p.z * map.width + p.x] = "path"
  const travelers: Traveler[] = Array.from({ length: count }, (_, id) => ({ id, name: `Person ${id}`,
    type: TRAVELER_TYPES.peasant, direction, offset: .3, pace: id === 0 ? 1.2 : .65 + id * .02,
    party: { id: 0, name: "Village party", slot: id },
    attributes: { happiness: 80, age: 30, gold: 20, status: 0, piety: 100, hunger: 100, thirst: 100, stamina: 100, jobless: false, skills: [] } }))
  const sim = createSim(travelers, map, [], { sanctity: 100, spectacle: 100, doubt: 0 })
  for (const party of sim.parties.values()) party.transportInitialized = true
  sim.balance = { ...DEFAULT_BALANCE, rules: { ...DEFAULT_BALANCE.rules, hungerDecay: 0, thirstDecay: 0, staminaDecay: 0 } }
  sim.shrineRenown = 10000
  // An 80-tile loop: the company comes round again rather than leaving the map.
  sim.loopingRoad = true
  return { map, travelers, sim }
}

function run(sim: SimState, travelers: Traveler[], map: GameMap, seconds: number, stop = () => false) {
  for (let i = 0; i < seconds * 10 && !stop(); i++) stepSim(sim, travelers, map, 1, .1)
}

describe("travel party generation", () => {
  it("preserves road identities, adds attendants, and varies companies up to twenty", () => {
    const sizes = new Set<number>()
    for (let seed = 0; seed < 12; seed++) {
      const original = generateTravelers(seed, 300), grouped = withTravelParties(original, seed)
      expect(grouped.filter(t => t.knightId === undefined).map(({ party: _party, ...person }) => person)).toEqual(original)
      expect(withTravelParties(original, seed)).toEqual(grouped)
      const parties = new Map<number, Traveler[]>()
      for (const person of grouped) if (person.party) parties.set(person.party.id, [...parties.get(person.party.id) ?? [], person])
      for (const members of parties.values()) {
        sizes.add(members.length)
        expect(members.length).toBeLessThanOrEqual(20)
        if (members[0].type.id === "knight") {
          expect(members.map(t => t.type.id)).toEqual(["knight", "squire"])
        } else expect(new Set(members.map(t => t.type.id)).size).toBe(1)
      }
      expect(grouped.some(t => !t.party)).toBe(true)
    }
    expect([...sizes].some(size => size >= 15)).toBe(true)
    expect(sizes.has(2)).toBe(true)
    expect(sizes.has(8)).toBe(true)
  })
})

describe("coordinated travel", () => {
  it.each([1, -1] as const)("uses its own half of a wide road with room between companions (%i)", direction => {
    const { map, travelers } = fixture(12, direction)
    map.mainRoadWidth = 2
    const sim = createSim(travelers, map)
    for (const party of sim.parties.values()) party.transportInitialized = true
    for (const elapsed of [0, 10]) {
      if (elapsed) run(sim, travelers, map, elapsed)
      const offsets = [...sim.travelers.values()].map(s => (tileToWorldZ(map, 5) - s.z) * direction)
      expect(Math.min(...offsets)).toBeGreaterThan(.3)
      expect(Math.max(...offsets)).toBeLessThan(.85)
      expect(Math.max(...offsets) - Math.min(...offsets)).toBeGreaterThan(.2)
    }
  })

  it.each([1, -1] as const)("keeps different personal paces together across the edge seam (%i)", direction => {
    const { map, travelers, sim } = fixture(8, direction)
    const starts = [...sim.travelers.values()].map(s => s.progress)
    run(sim, travelers, map, 120)
    const members = [...sim.travelers.values()]
    expect(Math.abs(partyRoadDelta(members[0].progress, starts[0], 79))).toBeGreaterThan(4)
    expect(Math.max(...members.map(s => Math.abs(partyRoadDelta(s.progress, members[0].progress, 79))))).toBeLessThan(10)
    for (const s of members) {
      expect(s.direction).toBe(direction)
      expect(s.moveSpeed).toBeLessThanOrEqual(travelers[s.id].pace + .001)
    }
  })

  it("does not privilege simulation iteration order", () => {
    const a = fixture(), b = fixture()
    run(a.sim, a.travelers, a.map, 30)
    run(b.sim, [...b.travelers].reverse(), b.map, 30)
    for (const [id, s] of a.sim.travelers) expect(b.sim.travelers.get(id)!.progress).toBeCloseTo(s.progress, 8)
  })

  it.each(["bridge", "ford"] as const)("follows a bent route, narrows for a %s, and reforms after the tail clears", crossing => {
    const { map, travelers } = fixture(6)
    map.road = [...Array.from({ length: 25 }, (_, x) => ({ x, z: 5 })),
      ...Array.from({ length: 9 }, (_, i) => ({ x: 24, z: 6 + i })),
      ...Array.from({ length: 45 }, (_, i) => ({ x: 25 + i, z: 14 }))]
    for (const p of map.road) map.tiles[p.z * map.width + p.x] = "path"
    map.tiles[10 * map.width + 24] = crossing
    const sim = createSim(travelers, map)
    sim.loopingRoad = true
    for (const party of sim.parties.values()) party.transportInitialized = true
    sim.balance = { ...DEFAULT_BALANCE, rules: { ...DEFAULT_BALANCE.rules, staminaDecay: 0, hungerDecay: 0, thirstDecay: 0 } }
    let narrowed = false, reformed = false
    for (let i = 0; i < 1000; i++) {
      stepSim(sim, travelers, map, 1, .1)
      narrowed ||= sim.parties.get(0)!.singleFile
      if (narrowed && !sim.parties.get(0)!.singleFile) reformed = true
      for (const s of sim.travelers.values()) {
        const expected = roadLanePoint(map, map.road, s.progress, s.lane)
        if (expected) expect(Math.hypot(s.x - tileToWorldX(map, expected.x), s.z - tileToWorldZ(map, expected.z))).toBeLessThan(.001)
        else expect(Math.min(...map.road.map(p => Math.hypot(s.x - tileToWorldX(map, p.x), s.z - tileToWorldZ(map, p.z))))).toBeLessThan(.8)
      }
    }
    expect(narrowed).toBe(true)
    expect(reformed).toBe(true)
  })
})

describe("shared stops", () => {
  it.each([1, -1] as const)("draws thirsty companions to an unstaffed church (%i)", direction => {
    const { map, travelers, sim } = fixture(5, direction)
    sim.shrineRenown = 0
    map.site = { hovelId: "shrine", door: { x: 24, z: 9 }, junction: 24,
      branch: Array.from({ length: 5 }, (_, i) => ({ x: 24, z: 5 + i })) }
    map.buildings.push({ id: "shrine", label: "Shrine", x: 23, z: 10, w: 3, d: 3, height: 1, color: "tan", roofColor: "brown" })
    for (const s of sim.travelers.values()) Object.assign(s, { piety: 88, happiness: 38, hunger: 2, thirst: 0, gold: 36 })
    const party = sim.parties.get(0)!
    party.progress = 24
    run(sim, travelers, map, 1)
    expect(party.stage).toBe("visiting")
    run(sim, travelers, map, 400, () => sim.visits === 5 && party.stage === "traveling")
    expect(sim.visits).toBe(5)
    expect(party.stage).toBe("traveling")
    expect([...sim.travelers.values()].every(s => s.hunger === 2)).toBe(true)
  })

  it("lets one partner stay for a job without settling their companion", () => {
    const { map, travelers, sim } = fixture(2)
    travelers[0].party!.partnerId = 1; travelers[1].party!.partnerId = 0
    // Only one of the pair is looking for work; the other keeps their own trade.
    sim.travelers.get(0)!.jobless = true
    sim.travelers.get(1)!.jobless = false
    map.site = { hovelId: "shrine", door: { x: 28, z: 9 }, junction: 28,
      branch: Array.from({ length: 5 }, (_, i) => ({ x: 28, z: 5 + i })) }
    map.buildings.push({ id: "shrine", label: "Shrine", x: 27, z: 10, w: 3, d: 3, height: 1, color: "tan", roofColor: "brown" },
      { ...BUILD_CATALOG.find(b => b.id === "house")!, id: "house", buildType: "house", x: 34, z: 9 },
      { ...BUILD_CATALOG.find(b => b.id === "tavern")!, id: "tavern", buildType: "tavern", x: 39, z: 9 })
    sim.buildings = jobBuildings(map)
    const party = sim.parties.get(0)!
    run(sim, travelers, map, 2500, () => [...sim.travelers.values()].some(s => !!s.employer))
    const settled = [...sim.travelers.values()].filter(s => s.employer)
    expect(settled).toHaveLength(1)
    expect(settled[0].visits).toBeGreaterThan(0)
    expect(settled[0].home).toBe("house")
    const companion = sim.travelers.get(settled[0].id === 0 ? 1 : 0)!
    expect(companion.home).toBeNull()
    expect(party.members).toContain(companion.id)
    expect(party.members).not.toContain(settled[0].id)
  })

  it.each([8, 20])("breaks a company apart at the enclave and shows its members one by one (%i companions)", count => {
    const { map, travelers, sim } = fixture(count)
    map.site = { hovelId: "shrine", door: { x: 28, z: 9 }, junction: 28,
      branch: Array.from({ length: 5 }, (_, i) => ({ x: 28, z: 5 + i })) }
    for (const p of map.site.branch) map.tiles[p.z * map.width + p.x] = "track"
    map.buildings.push({ id: "shrine", label: "Shrine", x: 27, z: 10, w: 3, d: 3, height: 1, color: "tan", roofColor: "brown" })
    const party = sim.parties.get(0)!
    run(sim, travelers, map, 1)
    expect(party.stage).toBe("visiting")
    for (let i = 0; i < 6000 && (party.stage !== "traveling" || sim.visits < count); i++) {
      stepSim(sim, travelers, map, 1, .1)
      // Every member lines up as a single visitor: one at the relic at a time, no place shared.
      expect([...sim.travelers.values()].filter(s => s.activity === "visiting").length).toBeLessThanOrEqual(1)
      const seats = [...sim.travelers.values()].flatMap(s => s.shrineSeat ? [s.shrineSeat] : [])
      expect(seats.every(seat => seat.startsWith("queue-"))).toBe(true)
      expect(new Set(seats).size).toBe(seats.length)
    }
    expect(sim.visits).toBe(count)
    expect(party.decisions).toBe(1)
    expect(party.stage).toBe("traveling")
    // A resident retains identity and position, but no longer holds up departure.
    const resident = sim.travelers.get(2)!
    resident.home = "house"; resident.employer = "job"; resident.activity = "idle"
    stepSim(sim, travelers, map, 1, .1)
    expect(party.members).not.toContain(2)
    expect(resident.partyId).toBeUndefined()
    const before = sim.travelers.get(0)!.progress
    run(sim, travelers, map, 10)
    expect(sim.travelers.get(0)!.progress).toBeGreaterThan(before)
  })

  it("admits a second company while another still holds places in the nave", () => {
    const { map, travelers, sim } = fixture(8)
    // Two companies of four, the second a little further from the junction.
    for (const t of travelers) t.party = { id: t.id < 4 ? 0 : 1, name: t.id < 4 ? "First company" : "Second company", slot: t.id % 4 }
    sim.parties.clear()
    for (const s of sim.travelers.values()) s.partyId = undefined
    const cast = createSim(travelers, map, [], { sanctity: 100, spectacle: 100, doubt: 0 })
    for (const [id, party] of cast.parties) { party.transportInitialized = true; sim.parties.set(id, party) }
    for (const s of sim.travelers.values()) s.partyId = travelers[s.id].party!.id
    map.site = { hovelId: "shrine", door: { x: 28, z: 9 }, junction: 28,
      branch: Array.from({ length: 5 }, (_, i) => ({ x: 28, z: 5 + i })) }
    for (const p of map.site.branch) map.tiles[p.z * map.width + p.x] = "track"
    map.buildings.push({ id: "shrine", label: "Shrine", x: 27, z: 10, w: 3, d: 3, height: 1, color: "tan", roofColor: "brown" })
    const first = sim.parties.get(0)!, second = sim.parties.get(1)!
    first.progress = 28; second.progress = 26
    for (const s of sim.travelers.values()) s.progress = s.partyId === 0 ? 28 : 26
    run(sim, travelers, map, 1)
    expect(first.stage).toBe("visiting")
    // The second company joins the same line while the first still holds places in it.
    run(sim, travelers, map, 60, () => second.visitStarted.length > 0)
    expect(second.visitStarted.length).toBeGreaterThan(0)
    const holding = first.members.filter(id => sim.travelers.get(id)!.shrineSeat?.startsWith("queue-"))
    expect(holding.length).toBeGreaterThan(0)
    const seats = [...sim.travelers.values()].flatMap(s => s.shrineSeat ? [s.shrineSeat] : [])
    expect(new Set(seats).size).toBe(seats.length)
    run(sim, travelers, map, 600, () => sim.visits === 8 && first.stage === "traveling" && second.stage === "traveling")
    expect(sim.visits).toBe(8)
    expect(first.stage).toBe("traveling")
    expect(second.stage).toBe("traveling")
  })

  const SHRINE = { id: "shrine", label: "Shrine", x: 27, z: 10, w: 3, d: 3, height: 1, color: "tan", roofColor: "brown" }
  const withShrine = (map: GameMap) => {
    map.site = { hovelId: "shrine", door: { x: 28, z: 9 }, junction: 28,
      branch: Array.from({ length: 5 }, (_, i) => ({ x: 28, z: 5 + i })) }
    for (const p of map.site.branch) map.tiles[p.z * map.width + p.x] = "track"
    map.buildings.push({ ...SHRINE })
  }
  const insideShrine = (map: GameMap, s: { x: number; z: number }) => {
    const x = worldToTileX(map, s.x), z = worldToTileZ(map, s.z)
    return x >= SHRINE.x && x < SHRINE.x + SHRINE.w && z >= SHRINE.z && z < SHRINE.z + SHRINE.d
  }

  it("lines a company up behind a single visitor at the relic and shows everyone in turn", () => {
    const { map, travelers, sim } = fixture(5)
    withShrine(map)
    // The fifth person is alone, already inside at the relic.
    travelers[4].party = undefined
    const lone = sim.travelers.get(4)!
    sim.parties.get(0)!.members = [0, 1, 2, 3]; lone.partyId = undefined
    const plan = shrineVisitPlan(map, 4, 0)!
    Object.assign(lone, { shrineSeat: plan.seat, shrineRoute: plan.route, branchProgress: plan.route.length - 1, activity: "visiting", timer: 10000,
      shrineQueueOrder: ++sim.shrineQueueSequence, x: tileToWorldX(map, plan.route.at(-1)!.x), z: tileToWorldZ(map, plan.route.at(-1)!.z), offeringMade: false })
    expect(insideShrine(map, lone)).toBe(true)
    const party = sim.parties.get(0)!
    party.progress = 28
    for (const id of party.members) sim.travelers.get(id)!.progress = 28
    run(sim, travelers, map, 60, () => party.members.every(id => sim.travelers.get(id)!.activity === "toRelic"))
    expect(party.stage).toBe("visiting")
    // Everyone takes a place in the line and stands a person's width apart behind the visitor.
    run(sim, travelers, map, 60)
    const line = party.members.map(id => sim.travelers.get(id)!).sort((a, b) => a.branchProgress - b.branchProgress)
    for (const s of line) { expect(s.activity).toBe("toRelic"); expect(s.shrineSeat).toMatch(/^queue-/) }
    for (let i = 1; i < line.length; i++) expect(Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z)).toBeGreaterThanOrEqual(.35)
    // Standing in line is not being stranded: well past the give-up, nobody turns back.
    run(sim, travelers, map, 200)
    expect(party.stage).toBe("visiting")
    for (const id of party.members) expect(sim.travelers.get(id)!.partyVisitAborted).toBeFalsy()
    // Once the visitor has been shown the relic the line moves and everyone is shown in turn.
    lone.timer = 0
    run(sim, travelers, map, 600, () => sim.visits === 5 && party.stage === "traveling")
    expect(sim.visits).toBe(5)
    expect(party.stage).toBe("traveling")
  })

  it.each([8, 20])("waits in one group on the grass beside the entrance and walks back to the road afterwards (%i companions)", count => {
    const { map, travelers, sim } = fixture(count)
    withShrine(map)
    const party = sim.parties.get(0)!
    run(sim, travelers, map, 1)
    expect(party.stage).toBe("visiting")
    const members = party.members.map(id => sim.travelers.get(id)!)
    const onRoad = (s: { z: number }) => worldToTileZ(map, s.z) === 5
    const onGrass = (s: { x: number; z: number }) => map.tiles[worldToTileZ(map, s.z) * map.width + worldToTileX(map, s.x)] === "grass"
    const entrance = { x: tileToWorldX(map, 28), z: tileToWorldZ(map, 5) }
    let gathered = 0, longestStep = 0, calledFromGrass = false
    let previous = members.map(s => ({ x: s.x, z: s.z }))
    for (let i = 0; i < 12000 && !(party.stage === "traveling" && sim.visits === count); i++) {
      stepSim(sim, travelers, map, 1, .1)
      members.forEach((s, j) => { longestStep = Math.max(longestStep, Math.hypot(s.x - previous[j].x, s.z - previous[j].z)) })
      previous = members.map(s => ({ x: s.x, z: s.z }))
      if (members.some(s => s.activity === "toRelic" && s.shrineOrigin)) calledFromGrass = true
      // Whoever is not at the relic stands off the road on the grass by the entrance, apart from each other.
      const waiting = members.filter(s => s.activity === "walking" && s.partyGathering?.arrived)
      for (const s of waiting) {
        expect(onGrass(s)).toBe(true)
        expect(onRoad(s)).toBe(false)
        expect(Math.hypot(s.x - entrance.x, s.z - entrance.z)).toBeLessThan(6)
      }
      for (let a = 0; a < waiting.length; a++) for (let b = a + 1; b < waiting.length; b++)
        expect(Math.hypot(waiting[a].x - waiting[b].x, waiting[a].z - waiting[b].z)).toBeGreaterThan(.8)
      gathered = Math.max(gathered, waiting.length)
    }
    expect(sim.visits).toBe(count)
    expect(party.stage).toBe("traveling")
    expect(gathered).toBeGreaterThanOrEqual(3)
    // A full line means later companions are called up from the grass, not from the road.
    if (count === 20) expect(calledFromGrass).toBe(true)
    // Nobody jumped between the road, the grass and the branch: every move was a walking step.
    expect(longestStep).toBeLessThan(.5)
    // Everyone is back on the road and the company moves on together.
    for (const s of members) { expect(s.partyGathering).toBeUndefined(); expect(onRoad(s)).toBe(true) }
    const before = party.progress
    run(sim, travelers, map, 30)
    expect(party.progress).toBeGreaterThan(before)
    expect(party.formed).toBe(true)
  })

  it("finds standing room by the entrance of a generated world and brings everyone back to the road", () => {
    const seed = 42
    const map = generateMap({ seed })
    const travelers = withTravelParties(generateTravelers(seed, 40), seed)
    const sim = createSim(travelers, map, [], { sanctity: 100, spectacle: 100, doubt: 0 })
    sim.balance = { ...DEFAULT_BALANCE, rules: { ...DEFAULT_BALANCE.rules, hungerDecay: 0, thirstDecay: 0, staminaDecay: 0 } }
    sim.shrineRenown = 10000
    const gatheredAt = (s: { x: number; z: number }) => map.tiles[worldToTileZ(map, s.z) * map.width + worldToTileX(map, s.x)]
    const roadTiles = new Set(map.road!.map(p => p.z * map.width + p.x))
    const junction = map.road![map.site!.junction]
    let party: TravelParty | undefined
    run(sim, travelers, map, 900, () => {
      for (const s of sim.travelers.values()) if (s.partyGathering?.arrived && s.activity === "walking") { party = sim.parties.get(s.partyId!); return true }
      return false
    })
    expect(party).toBeDefined()
    const waiting = party!.members.map(id => sim.travelers.get(id)!).filter(s => s.partyGathering?.arrived)
    for (const s of waiting) {
      expect(["grass", "dirt", "clearing"]).toContain(gatheredAt(s))
      expect(roadTiles.has(worldToTileZ(map, s.z) * map.width + worldToTileX(map, s.x))).toBe(false)
      expect(Math.hypot(worldToTileX(map, s.x) - junction.x, worldToTileZ(map, s.z) - junction.z)).toBeLessThan(7)
    }
    run(sim, travelers, map, 900, () => party!.stage === "traveling" || !sim.parties.has(party!.id))
    for (const id of party!.members) expect(sim.travelers.get(id)?.partyGathering).toBeUndefined()
  }, 30000)

  it("walks a track longer than the waiting timeout to its end instead of turning back", () => {
    const count = 6
    const { travelers, sim } = fixture(count)
    // A branch of default relic distance takes well over two minutes to walk.
    const map: GameMap = { width: 80, depth: 80, seed: 42, tiles: Array(6400).fill("grass"), buildings: [],
      road: Array.from({ length: 80 }, (_, x) => ({ x, z: 5 })), shortcuts: [] }
    for (const p of map.road!) map.tiles[p.z * map.width + p.x] = "path"
    map.site = { hovelId: "shrine", door: { x: 28, z: 69 }, junction: 28,
      branch: Array.from({ length: 65 }, (_, i) => ({ x: 28, z: 5 + i })) }
    for (const p of map.site.branch) map.tiles[p.z * map.width + p.x] = "track"
    map.buildings.push({ id: "shrine", label: "Shrine", x: 27, z: 70, w: 3, d: 3, height: 1, color: "tan", roofColor: "brown" })
    const party = sim.parties.get(0)!
    // Step at the game's reference pace: the fixture's unit speed walks the branch too fast to time out.
    const step = () => stepSim(sim, travelers, map, DEFAULT_WALK_SPEED, .1)
    for (let i = 0; i < 10; i++) step()
    expect(party.stage).toBe("visiting")
    for (let i = 0; i < 12000 && party.stage !== "traveling"; i++) step()
    expect(sim.visits).toBe(count)
    expect([...sim.travelers.values()].some(s => s.partyVisitAborted)).toBe(false)
    expect(party.stage).toBe("traveling")
  })


  it("times out an inaccessible enclave without splitting or teleporting", () => {
    const { map, travelers, sim } = fixture(4)
    const party = sim.parties.get(0)!
    party.stage = "visiting"; party.visitPending = [...party.members]
    const before = [...sim.travelers.values()].map(s => ({ x: s.x, z: s.z }))
    run(sim, travelers, map, 100)
    expect([...sim.travelers.values()].map(s => ({ x: s.x, z: s.z }))).toEqual(before)
    run(sim, travelers, map, 30)
    expect(party.stage).toBe("traveling")
    expect([...sim.travelers.values()].every(s => s.activity === "walking")).toBe(true)
  })
})

describe("company meeting places", () => {
  it("keeps room for absent companions when two companies meet at the same tavern", () => {
    const { map, travelers, sim: original } = fixture(8)
    map.buildings.push({ ...BUILD_CATALOG.find(b => b.id === "tavern")!, id: "tavern", buildType: "tavern", label: "Village tavern", x: 25, z: 11 })
    for (const t of travelers) t.party = { id: t.id < 4 ? 0 : 1, name: "Company", slot: t.id % 4 }
    const sim = createSim(travelers, map)
    sim.balance = original.balance
    for (const party of sim.parties.values()) party.transportInitialized = true
    for (const id of [0, 4]) { const s = sim.travelers.get(id)!; s.activity = "sitting"; s.timer = 10000 }
    run(sim, travelers, map, 120)
    expect([...sim.parties.values()].every(p => p.gathering?.label === "Village tavern")).toBe(true)
    const members = [...sim.travelers.values()]
    expect(members.every(s => s.partyGathering)).toBe(true)
    for (const s of members) for (const other of members) if (s !== other) {
      const a = s.partyGathering!.spot, b = other.partyGathering!.spot
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(.9)
    }
    for (const id of [0, 4]) {
      expect(sim.travelers.get(id)!.activity).toBe("sitting")
      expect(sim.travelers.get(id)!.partyGathering!.arrived).toBe(false)
    }
  })

  it("waits together at a tavern away from the road, then walks back before resuming", () => {
    const { map, travelers, sim } = fixture(8)
    map.buildings.push({ ...BUILD_CATALOG.find(b => b.id === "tavern")!, id: "tavern", buildType: "tavern", label: "Village tavern", x: 25, z: 11 })
    const party = sim.parties.get(0)!, visitor = sim.travelers.get(0)!
    // One companion is taking a long seated break; the others wait nearby.
    visitor.activity = "sitting"; visitor.timer = 10000
    let largestStep = 0
    const step = () => {
      const before = [...sim.travelers.values()].map(s => ({ x: s.x, z: s.z }))
      stepSim(sim, travelers, map, 1, .1)
      for (const s of sim.travelers.values()) largestStep = Math.max(largestStep, Math.hypot(s.x - before[s.id].x, s.z - before[s.id].z))
    }
    for (let i = 0; i < 1200; i++) step()
    expect(party.gathering?.label).toBe("Village tavern")
    const waiting = [...sim.travelers.values()].filter(s => s !== visitor)
    expect(waiting.every(s => s.partyWaiting && s.partyGathering?.arrived)).toBe(true)
    expect(waiting.every(s => worldToTileZ(map, s.z) > 8)).toBe(true)
    expect(waiting.some(gatheringSitting)).toBe(true)
    expect(waiting.some(s => !gatheringSitting(s))).toBe(true)
    expect(waiting.every(s => Number.isFinite(s.partyGathering?.heading))).toBe(true)
    const rested = waiting.map(s => s.partyGathering!.waited)
    stepSim(sim, travelers, map, 1, 0)
    expect(waiting.map(s => s.partyGathering!.waited)).toEqual(rested)
    // An interrupted companion returns to their reserved place before resting.
    const interrupted = waiting[0], spot = { ...interrupted.partyGathering!.spot }
    interrupted.activity = "sitting"; interrupted.timer = 10000
    step()
    expect(interrupted.partyGathering!.arrived).toBe(false)
    interrupted.x += 1; interrupted.activity = "walking"
    for (let i = 0; i < 200 && !interrupted.partyGathering?.arrived; i++) step()
    expect(interrupted.x).toBeCloseTo(spot.x)
    expect(interrupted.z).toBeCloseTo(spot.z)
    expect(interrupted.partyGathering!.waited).toBe(0)
    visitor.activity = "walking"
    // A blocked return waits for a real route instead of crossing the obstacle.
    for (let x = 0; x < map.width; x++) map.tiles[8 * map.width + x] = "water"
    const held = waiting.map(s => ({ x: s.x, z: s.z }))
    for (let i = 0; i < 50; i++) step()
    expect(waiting.map(s => ({ x: s.x, z: s.z }))).toEqual(held)
    expect(party.gathering).toBeDefined()
    for (let x = 0; x < map.width; x++) map.tiles[8 * map.width + x] = "grass"
    for (let i = 0; i < 1200 && party.gathering; i++) step()
    expect(party.gathering).toBeUndefined()
    expect(waiting.every(s => !s.partyGathering && worldToTileZ(map, s.z) === 5)).toBe(true)
    expect(largestStep).toBeLessThan(.5)
    const before = party.progress
    run(sim, travelers, map, 20)
    expect(party.progress).toBeGreaterThan(before)
  })
})

describe("company water stops", () => {
  it.each(["well", "river"])("refills the shared supply at a %s and resumes travel", source => {
    const { map, travelers, sim } = fixture(8)
    if (source === "well") map.buildings.push({ ...BUILD_CATALOG.find(b => b.id === "well")!, id: "well", buildType: "well", x: 24, z: 8 })
    else map.tiles[7 * map.width + 24] = "water"
    for (const s of sim.travelers.values()) s.thirst = 5
    const party = sim.parties.get(0)!, before = party.progress
    run(sim, travelers, map, 150, () => party.thirst > 95 && party.waterCarrier === undefined)
    expect(party.thirst).toBeGreaterThan(95)
    expect([...sim.travelers.values()].every(s => s.thirst > 95 && s.activity === "walking")).toBe(true)
    run(sim, travelers, map, 10)
    expect(party.progress).toBeGreaterThan(before)
  })
})

describe("companies for a cast added after creation", () => {
  it("forms and carries companies when travelers join an empty simulation, as the game does", () => {
    const { map, travelers } = fixture(6)
    const sim = createSim([], map, [], { sanctity: 100, spectacle: 100, doubt: 0 })
    const fresh = createSim(travelers, map, [], { sanctity: 100, spectacle: 100, doubt: 0 })
    for (const [id, s] of fresh.travelers) sim.travelers.set(id, s)
    expect(sim.parties.size).toBe(0)
    sim.balance = { ...DEFAULT_BALANCE, rules: { ...DEFAULT_BALANCE.rules, hungerDecay: 0, thirstDecay: 0, staminaDecay: 0 } }
    for (const party of sim.parties.values()) party.transportInitialized = true
    stepSim(sim, travelers, map, 1, .1)
    for (const party of sim.parties.values()) party.transportInitialized = true
    expect(sim.parties.size).toBe(1)
    expect([...sim.travelers.values()].every(s => s.partyId === 0 && s.partyCarried)).toBe(true)
    run(sim, travelers, map, 30)
    expect(sim.parties.get(0)!.formed).toBe(true)
    const members = [...sim.travelers.values()]
    expect(Math.max(...members.map(s => Math.abs(partyRoadDelta(s.progress, members[0].progress, 79))))).toBeLessThan(10)
  })
})

describe("tireless travel", () => {
  it("never drains stamina on the road, alone or in company, and never makes camp", () => {
    const { map, travelers, sim } = fixture(6)
    sim.balance = structuredClone(DEFAULT_BALANCE)
    for (const s of sim.travelers.values()) s.stamina = 15
    run(sim, travelers, map, 120)
    expect([...sim.travelers.values()].every(s => s.stamina === 15 && s.activity === "walking" && s.spot === null)).toBe(true)
    expect(sim.parties.get(0)!.stage).toBe("traveling")
  })
})

describe("companies at the map edge", () => {
  it("leave together, and a new company of the same size walks on in their place", () => {
    const { map, travelers, sim } = fixture(4)
    sim.loopingRoad = false
    const party = sim.parties.get(0)!
    run(sim, travelers, map, 1)
    party.progress = 78.9
    run(sim, travelers, map, 60, () => !sim.parties.has(0))
    expect(sim.parties.has(0)).toBe(false)
    expect(travelers.some(t => sim.travelers.has(t.id))).toBe(false)
    expect([...sim.roadCast.departed].sort()).toEqual([0, 1, 2, 3])

    const cast = castWithArrivals(travelers, sim.roadCast, map.seed!)
    admitCast(sim, cast, map, sim.relic)
    expect(cast).toHaveLength(4)
    expect(cast.every(t => t.id >= ARRIVAL_ID_BASE && t.type.id === "peasant" && t.party?.id === cast[0].id)).toBe(true)
    expect(new Set(cast.map(t => t.name)).size).toBeGreaterThan(1)
    const company = sim.parties.get(cast[0].id)!
    const edge = company.direction === 1 ? 0 : map.road!.length - 1 - 1e-6
    expect(company.members).toEqual(cast.map(t => t.id))
    expect(company.formed).toBe(false)
    for (const t of cast) expect(sim.travelers.get(t.id)!.progress).toBeCloseTo(edge, 5)
    // They file in from the edge behind the first of them and travel on together.
    run(sim, cast, map, 20)
    const inside = cast.map(t => company.direction * (sim.travelers.get(t.id)!.progress - edge))
    expect(Math.min(...inside)).toBeGreaterThan(0)
    expect(sim.parties.get(company.id)?.members).toHaveLength(4)
  })

  it("pulls company wagons off to the horse-standing instead of wedging them at the fork", () => {
    // Seed 99: three companies once stood at the fork for days, every wagon
    // blocked on the first step of its ride up the branch.
    const seed = 99
    const map = generateMap({ seed })
    const travelers = withTravelParties(generateTravelers(seed, 40), seed)
    const sim = createSim(travelers, map)
    // The same companies coming round again, as when they were found wedged.
    sim.loopingRoad = true
    const wedged = new Map<number, number>(), parked = new Set<number>()
    for (let i = 0; i < 3 * 3600; i++) {
      stepSim(sim, travelers, map, DEFAULT_WALK_SPEED, .5)
      for (const party of sim.parties.values()) {
        const cart = party.transport
        const stuck = cart?.phase === "parking" && cart.recovery
        wedged.set(party.id, stuck ? (wedged.get(party.id) ?? 0) + .5 : 0)
        if (cart?.phase === "parked") parked.add(party.id)
      }
    }
    expect(Math.max(0, ...wedged.values())).toBeLessThan(60)
    expect(parked.size).toBeGreaterThan(0)
  }, 120000)
})

describe("beggars leave their company", () => {
  it("breaks up a company whose shared purse runs dry, and each beggar keeps to themself after recovering and reloading", () => {
    const { map, travelers, sim } = fixture(6)
    stepSim(sim, travelers, map, 1, .1)
    const party = sim.parties.get(0)!
    party.gold = 0
    for (const s of sim.travelers.values()) { s.gold = 0; s.goldlessSeconds = BEGGAR_DELAY_SECONDS - .05 }
    stepSim(sim, travelers, map, 1, .1)
    stepSim(sim, travelers, map, 1, .1)
    const people = [...sim.travelers.values()]
    expect(people.every(s => s.beggar && s.leftParty && s.partyId === undefined)).toBe(true)
    expect(sim.parties.size).toBe(0)
    // Each walks off on their own before sitting down, so they do not beg side by side.
    expect(new Set(people.map(s => Math.round(s.timer))).size).toBeGreaterThan(1)

    const recovered = sim.travelers.get(0)!
    recovered.gold = BEGGAR_RECOVERY_GOLD
    stepSim(sim, travelers, map, 1, .1)
    expect(recovered.beggar).toBe(false)
    const save = simulationSaveSchema.parse(JSON.parse(JSON.stringify(captureSimulation(sim, "sprites"))))
    const fresh = createSim(travelers, map)
    restoreSimulation(fresh, save, travelers, map)
    stepSim(fresh, travelers, map, 1, .1)
    expect(fresh.travelers.get(0)!.leftParty).toBe(true)
    expect([...fresh.travelers.values()].every(s => s.partyId === undefined)).toBe(true)
    expect(fresh.parties.size).toBe(0)
  })

  it("drops a beggar restored from an older save out of their company", () => {
    const { map, travelers, sim } = fixture(4)
    stepSim(sim, travelers, map, 1, .1)
    const save = simulationSaveSchema.parse(JSON.parse(JSON.stringify(captureSimulation(sim, "sprites"))))
    save.travelers[2].beggar = true
    const fresh = createSim(travelers, map)
    restoreSimulation(fresh, save, travelers, map)
    fresh.parties.get(0)!.transportInitialized = true
    stepSim(fresh, travelers, map, 1, .1)
    expect(fresh.travelers.get(2)!.partyId).toBeUndefined()
    expect(fresh.parties.get(0)!.members).toEqual([0, 1, 3])
  })
})

describe("shared provisions and purse", () => {
  it.each([0, 3])("resumes an older mirrored purse with a pending expense of %i", expense => {
    const { map, travelers, sim } = fixture(4)
    stepSim(sim, travelers, map, 1, .1)
    const total = sim.parties.get(0)!.gold
    const saved = captureSimulation(sim, "sprites")
    delete saved.partyGold
    saved.travelers[0].gold -= expense
    const fresh = createSim(travelers, map)
    restoreSimulation(fresh, simulationSaveSchema.parse(saved), travelers, map)
    fresh.parties.get(0)!.transportInitialized = true
    stepSim(fresh, travelers, map, 1, .1)
    expect(fresh.parties.get(0)!.gold).toBe(total - expense)
  })

  it("pools individual purses once when resuming before the first simulation step", () => {
    const { map, travelers, sim } = fixture(4)
    const total = [...sim.travelers.values()].reduce((sum, s) => sum + s.gold, 0)
    const saved = simulationSaveSchema.parse(JSON.parse(JSON.stringify(captureSimulation(sim, "sprites"))))
    const fresh = createSim(travelers, map)
    restoreSimulation(fresh, saved, travelers, map)
    fresh.parties.get(0)!.transportInitialized = true
    stepSim(fresh, travelers, map, 1, .1)
    expect(fresh.parties.get(0)!.gold).toBe(total)
  })

  it("saves a departing companion's share without changing the live party", () => {
    const { map, travelers, sim } = fixture(4)
    const def = BUILD_CATALOG.find(b => b.id === "house")!
    map.buildings.push({ ...def, id: "house-0", buildType: "house", x: 20, z: 9 })
    stepSim(sim, travelers, map, 1, .1)
    const party = sim.parties.get(0)!, resident = sim.travelers.get(0)!
    const total = party.gold
    // Recruitment happens after party upkeep; autosave can run before the next tick.
    resident.home = "house-0"
    resident.gold -= 4
    const saved = simulationSaveSchema.parse(JSON.parse(JSON.stringify(captureSimulation(sim, "sprites"))))
    expect(party.members).toEqual([0, 1, 2, 3])
    expect(party.gold).toBe(total)
    expect(resident.gold).toBe(total - 4)
    const fresh = createSim(travelers, map)
    restoreSimulation(fresh, saved, travelers, map)
    expect(fresh.travelers.get(0)!.gold).toBe((total - 4) / 4)
    expect(fresh.parties.get(0)!.gold).toBe((total - 4) * 3 / 4)
  })

  it("preserves the shared purse across repeated save and resume cycles", () => {
    const { map, travelers, sim } = fixture(4)
    stepSim(sim, travelers, map, 1, .1)
    const gold = sim.parties.get(0)!.gold
    // Include a transaction since the last reconciliation of the shared purse.
    sim.travelers.get(1)!.gold -= 3
    let current = sim
    for (let reload = 0; reload < 3; reload++) {
      const save = simulationSaveSchema.parse(JSON.parse(JSON.stringify(captureSimulation(current, "sprites"))))
      current = createSim(travelers, map)
      restoreSimulation(current, save, travelers, map)
      current.parties.get(0)!.transportInitialized = true
      stepSim(current, travelers, map, 1, .1)
      expect(current.parties.get(0)!.gold).toBeCloseTo(gold - 3)
    }
  })

  it("resumes a housed companion without a job as a resident outside the traveling party", () => {
    const { map, travelers, sim } = fixture(4)
    const def = BUILD_CATALOG.find(b => b.id === "house")!
    const house = { ...def, id: "house-0", buildType: "house", x: 20, z: 9 }
    map.buildings.push(house)
    const resident = sim.travelers.get(0)!
    Object.assign(resident, { home: house.id, employer: null, jobless: true, activity: "idle",
      x: tileToWorldX(map, house.x), z: tileToWorldZ(map, house.z + house.d) })
    stepSim(sim, travelers, map, 1, .1)
    const saved = simulationSaveSchema.parse(JSON.parse(JSON.stringify(captureSimulation(sim, "sprites"))))
    const fresh = createSim(travelers, map)
    restoreSimulation(fresh, saved, travelers, map)
    expect(fresh.travelers.get(0)).toMatchObject({ home: house.id, employer: null, activity: "idle",
      partyId: undefined, x: resident.x, y: resident.y, z: resident.z })
    expect(fresh.parties.get(0)!.members).toEqual([1, 2, 3])
    expect(fresh.parties.get(0)!.progress).toBe(fresh.travelers.get(1)!.progress)
  })

  it("eases the drain with company size and charges every animal", () => {
    expect(partyNeedDrain(1)).toBe(1)
    expect(partyNeedDrain(20)).toBeCloseTo(PARTY_NEED_FLOOR, 9)
    expect(partyNeedDrain(40)).toBeCloseTo(PARTY_NEED_FLOOR, 9)
    expect(partyNeedDrain(8)).toBeLessThan(partyNeedDrain(4))
    expect(partyNeedDrain(4)).toBeLessThan(1)
    expect(partyNeedDrain(8, 1)).toBeCloseTo(partyNeedDrain(8) + ANIMAL_NEED_DRAIN, 9)
    expect(partyNeedDrain(8, 2)).toBeGreaterThan(1)
  })

  it("drains shared provisions at one quarter of the previous default rates", () => {
    const { map, travelers, sim } = fixture(5)
    sim.balance = structuredClone(DEFAULT_BALANCE)
    stepSim(sim, travelers, map, 1, GAME_HOUR_SECONDS)
    const party = sim.parties.get(0)!
    expect(100 - party.hunger).toBeCloseTo(1.5 / 4 * partyNeedDrain(5))
    expect(100 - party.thirst).toBeCloseTo(3 / 4 * partyNeedDrain(5))
  })

  it("holds one purse and one store, fed by individual meals and paid by individual costs", () => {
    const { map, travelers, sim } = fixture(8)
    sim.balance = { ...DEFAULT_BALANCE, rules: { ...DEFAULT_BALANCE.rules, staminaDecay: 0 } }
    const members = travelers.map(t => sim.travelers.get(t.id)!)
    members.forEach((s, i) => { s.gold = 10 + i; s.hunger = 40 + i * 4 })
    stepSim(sim, travelers, map, 1, .1)
    expect(new Set(members.map(s => s.gold)).size).toBe(1)
    expect(members[0].gold).toBeCloseTo(10 * 8 + 28, 6)
    expect(new Set(members.map(s => s.hunger)).size).toBe(1)
    const purse = members[0].gold, store = members[0].hunger
    members[3].gold -= 5
    members[5].hunger = 100
    stepSim(sim, travelers, map, 1, .1)
    expect(members[0].gold).toBeCloseTo(purse - 5, 6)
    expect(members[7].gold).toBeCloseTo(purse - 5, 6)
    expect(members[0].hunger).toBeGreaterThan(store)
    expect(members[0].hunger).toBeLessThan(100)
    expect(members[2].hunger).toBe(members[5].hunger)
    // Stamina stays personal.
    members[1].stamina = 50
    stepSim(sim, travelers, map, 1, .1)
    expect(members[1].stamina).toBe(50)
    expect(members[0].stamina).toBe(100)
  })

  it("declines more slowly in a large company than alone, and faster with a wagon", () => {
    const hungerAfter = (count: number, wagon = false) => {
      const { map, travelers, sim } = fixture(count)
      sim.balance = { ...DEFAULT_BALANCE, rules: { ...DEFAULT_BALANCE.rules, staminaDecay: 0 } }
      if (wagon) {
        const party = sim.parties.get(0)!
        party.transport = { style: "bench", animal: "ox", seats: [], phase: "road", pose: { x: 0, z: 0, heading: 0, hitch: { x: 0, z: 0 }, distance: 0 },
          progress: 0, distance: 0, animalDistance: 0, animalHeading: 0, retry: 0 }
      }
      // Short of the map edge, where they would leave the map for good.
      run(sim, travelers, map, 30)
      return sim.travelers.get(0)!.hunger
    }
    const alone = hungerAfter(1), company = hungerAfter(12), wagon = hungerAfter(12, true)
    expect(alone).toBeLessThan(100)
    expect(company).toBeGreaterThan(alone)
    expect(wagon).toBeLessThan(company)
  })

  it("lets a departing companion take their share of the purse", () => {
    const { map, travelers, sim } = fixture(4)
    const members = travelers.map(t => sim.travelers.get(t.id)!)
    members.forEach(s => { s.gold = 10 })
    stepSim(sim, travelers, map, 1, .1)
    expect(members[0].gold).toBe(40)
    members[2].home = "house"
    stepSim(sim, travelers, map, 1, .1)
    expect(members[2].gold).toBeCloseTo(10, 6)
    expect(members[2].partyId).toBeUndefined()
    expect(members[0].gold).toBeCloseTo(30, 6)
    expect(sim.parties.get(0)!.members).toEqual([0, 1, 3])
  })
})

describe("company roster changes", () => {
  // Same deterministic dice as the simulation, so a test can choose who is admitted.
  function roll(id: number, n: number): number {
    let h = Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
    h ^= h >>> 15
    return (h >>> 0) / 4294967296
  }

  it("regroups the remaining brother when his companion joins the enclave", () => {
    const width = 30, depth = 18
    const map: GameMap = { width, depth, tiles: Array(width * depth).fill("grass"), buildings: [],
      road: Array.from({ length: width }, (_, x) => ({ x, z: 4 })),
      site: { junction: 10, branch: Array.from({ length: 5 }, (_, i) => ({ x: 10, z: 4 + i })),
        door: { x: 10, z: 8 }, hovelId: "hovel" } }
    for (const p of map.road!) map.tiles[p.z * width + p.x] = "path"
    for (const p of map.site!.branch.slice(1)) map.tiles[p.z * width + p.x] = "track"
    map.buildings.push({ id: "hovel", admissionFee: 0, label: "Shrine", x: 9, z: 9, w: 3, d: 3, height: 1, color: "tan", roofColor: "brown" })
    const shelter = BUILD_CATALOG.find(b => b.id === "monk-shelter")!
    map.buildings.push({ ...shelter, id: "founding-shelter", buildType: "monk-shelter", x: 2, z: 12 },
      { ...shelter, id: "extra-shelter", buildType: "monk-shelter", x: 6, z: 12 })
    const friar = (id: number): Traveler => ({ id, name: `Brother ${id}`, type: TRAVELER_TYPES.friar, direction: 1, pace: 1,
      offset: 3 / (width - 1), party: { id: 0, name: "Brothers of the road 1", slot: id },
      attributes: { happiness: 80, age: 30, gold: 5, piety: 90, status: 50, hunger: 100, thirst: 100, stamina: 100, jobless: false, skills: [] } })
    const people = [friar(0), friar(1)]
    const sim = createSim(people, map)
    stepSim(sim, people, map, 1.5, .1)
    const party = sim.parties.get(0)!
    expect(party.members).toEqual([0, 1])
    // Brother 1's next roll admits him to the enclave; brother 0's does not.
    const b0 = sim.travelers.get(0)!, b1 = sim.travelers.get(1)!
    let n = 0; while (roll(1, n) >= .1) n++
    b1.rolls = n
    let m = 0; while (roll(0, m) < .1) m++
    b0.rolls = m
    party.stage = "visiting"; party.visitPending = []; party.visitStarted = [0, 1]
    for (const s of [b0, b1]) { s.activity = "walking"; s.partyGathering = undefined }
    expect(() => stepSim(sim, people, map, 1.5, .1)).not.toThrow()
    expect(sim.joinedMonks.has(1)).toBe(true)
    expect(sim.parties.get(0)?.members).toEqual([0])
    expect(() => { for (let i = 0; i < 20; i++) stepSim(sim, people, map, 1.5, .1) }).not.toThrow()
  })

  it("adds a newcomer's coin to the company purse and walks them to their place", () => {
    const width = 60, depth = 18
    const map: GameMap = { width, depth, tiles: Array(width * depth).fill("grass"), buildings: [],
      road: Array.from({ length: width }, (_, x) => ({ x, z: 4 })) }
    for (const p of map.road!) map.tiles[p.z * width + p.x] = "path"
    const pilgrim = (id: number, gold: number, offset: number): Traveler => ({ id, name: `P${id}`, type: TRAVELER_TYPES.pilgrim, direction: 1, pace: 1, offset,
      party: { id: 0, name: "company", slot: id },
      attributes: { happiness: 80, age: 30, gold, piety: 50, status: 20, hunger: 100, thirst: 100, stamina: 100, jobless: false, skills: [] } })
    const first = [pilgrim(0, 100, .3), pilgrim(1, 100, .3)]
    const sim = createSim(first, map)
    stepSim(sim, first, map, 1.5, .1)
    expect(sim.parties.get(0)!.gold).toBe(200)
    // Raised traffic: the cast grows and a newcomer far down the road joins the same company.
    const added = pilgrim(2, 10, .8)
    sim.travelers.set(2, createSim([added], map).travelers.get(2)!)
    const before = sim.travelers.get(2)!.progress
    stepSim(sim, [...first, added], map, 1.5, .1)
    const party = sim.parties.get(0)!
    expect(party.members).toEqual([0, 1, 2])
    expect(party.gold).toBe(210)
    for (const id of party.members) expect(sim.travelers.get(id)!.gold).toBe(210)
    expect(party.formed).toBe(false)
    expect(Math.abs(sim.travelers.get(2)!.progress - before)).toBeLessThan(1)
  })
})

describe("leaving a gathering that has been built in", () => {
  it("puts a boxed-in companion back on the road instead of holding the company", () => {
    const { map, travelers, sim } = fixture(2)
    run(sim, travelers, map, 1)
    const party = sim.parties.get(0)!, s = sim.travelers.get(1)!
    // Waiting on the grass beside the road when the player boxes the place in.
    const x = worldToTileX(map, s.x)
    const spot = { x: tileToWorldX(map, x), y: 0, z: tileToWorldZ(map, 9) }
    Object.assign(s, { x: spot.x, z: spot.z, activity: "walking", offRoadRoute: null, walkFrom: null })
    s.partyGathering = { spot, arrived: true, waited: 0 }
    const wall = (id: string, x: number, z: number, w: number, d: number) =>
      ({ id, label: "Hut", x, z, w, d, height: 1, color: "tan", roofColor: "brown" }) as GameMap["buildings"][number]
    map.buildings = [...map.buildings, wall("north", x - 1, 8, 3, 1), wall("south", x - 1, 10, 3, 1), wall("west", x - 1, 9, 1, 1), wall("east", x + 1, 9, 1, 1)]
    run(sim, travelers, map, 90, () => !s.partyGathering)
    expect(s.partyGathering).toBeUndefined()
    const progress = party.progress
    run(sim, travelers, map, 10)
    expect(Math.abs(partyRoadDelta(party.progress, progress, map.road!.length - 1))).toBeGreaterThan(1)
  })
})
