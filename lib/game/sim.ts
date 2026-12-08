import { servicePlans } from "./service-wayfinding"
import { destinationEnabled } from "./wayfinding-settings"
import { workerNavigationVersion } from "./worker-route-memory"
import type { MonkJob } from "./monk-jobs"
import { ALMS_HUNGER_GAIN, ALMS_HUNGER_CAP, ALMS_SERVING_SECONDS, almsStaffed, breadVisitPlan, type BreadVisit } from "./alms-table"
import { seekCoopEggs, stepCoopKeeper, releaseCoopEggs, type CoopEggTask } from "./coop-keeper"
import { findGatheringPlace, gatheringHeading, gatheringPlaceOpen, GATHERING_ROUTE_LIMIT } from "./party-gathering"
import { MAIN_ROAD_WALK_LANES } from "./map/road-width"
import { seekPenFood, stepPenFood, type PenFoodVisit } from "./pen-food"
import { shrineDonationMultiplier, shrineFaithDraw } from "./shrine-upgrade"
import { fordSpeedAt } from "./map/fords"
import { ensurePartyTransport, stepPartyPacks, stepPackParking, seatParty, parkParty, parkPartyPacks, movePartyCart, turnPartyCart } from "./transport/party"
import { currentStanding, standingCentre, type StandingCache } from "./horse-standing"
import { seatPoint } from "./transport/party-assets"
import { animalWalkSpeed } from "./transport/assets"
import { stepDevotion, stepHappiness, RELIC_HAPPINESS_GAIN, HAPPINESS_THRESHOLD, TAVERN_HAPPINESS_GAIN } from "./wellbeing"
import { isWaterSource, waterVisitPlan, WATER_SEEK_THRESHOLD, WATER_VISIT_SECONDS, type WaterVisit } from "./water-sources/navigation"
import { naturalWaterStop, WATER_THIRST_THRESHOLD, WATER_DRINK_SECONDS } from "./natural-water"
import { tavernWalkingRoute } from "./tavern-navigation"
import { townResidents } from "./town-residents"
import { placeResident } from "./jobs/residents"
import { GAME_DAY_SECONDS, GAME_HOUR_SECONDS, START_TIME } from "./calendar"
import { wearySpeedScale } from "./traveler-weariness"
import { cachedFormation, diversionPoints, partyRoadDelta, sharePartyNeeds, partySlots, pruneTravelParties, regroupParty, syncTravelParties, type TravelParty } from "./travel-parties"
import { housingCapacity, vacantHouseBunk, vacantMonkBed } from "./housing"
import { MONK_COUNT, MONK_JOIN_CHANCE, type Monk } from "./monks"
import { monkWalkSpeed } from "./base-person/monk-assets"
import { withTerrainCornerQueries } from "./map/cliff-corners"
import { buildingSpatialQuery } from "./building-spatial"
import { settlementJob, jobSpeedScale } from "./jobs/design"
import { seekSheep, stepShepherd, releaseSheep, type HerdingTask } from "./herding"
import { seekPenCare, stepShepherdCare, releasePenCare, type PenCareTask } from "./sheep-husbandry"
import { penGatePassage } from "./pen-gate"
import type { WildlifeWorld } from "./wildlife/simulation"
import { cartPath, driveSegment, driveRouteSegment, marketParking, type MarketParking } from "./transport/building-parking"
import { roadCartPose } from "./transport/bridge-guide"
import { cartRoadDiversion } from "./transport/road-diversion"
import { recoverCart } from "./transport/recovery"
import { blockedRoad, findRoadDiversion, takeRoadShortcut, retireBypassedRoad, exploresRoadShortcut, type WalkingShortcut } from "./walking-shortcuts"
import { createFootpaths, HEAVY_PATH_WEAR, recordWalkingPath, regrowFootpaths, type Footpaths } from "./footpaths"
import { knightMounted, knightLoadout, knightTravelSpeed, knightWalkStride, squireWalkSpeed, type HorseRest } from "./knights"
import { DEFAULT_WALK_SPEED, DEFAULT_WALK_CADENCE, personWalkStride } from "./base-person/gait"
import { builderRate } from "./build-labour"
import { assignBuildingTask, buildingEntrance, stepBuildingTask, walkWorker, workerRoute, type BuildingTask } from "./construction"
import { buildingEntry } from "./building-rotation"
import { timberDestination, type FoodStock } from "./storage"
import { blessByProcession, nearProcession, type RelicProcession } from "./relic-procession"
import { routePoint, routeLength, type StallRoute } from "./transport/roadside"
import { advanceCartProgress } from "./transport/route"
import { roadLanePoint } from "./map/road-lane"
import { treeSpatialIndex } from "./trees/spatial"
import { RoadsideReservations } from "./roadside-reservations"
import { SpatialPoints } from "./spatial-points"
import { walkingSurface } from "./map/walking-surface"
import { convoyPoint, convoyBounds, convoyBuildingsClear, stallParking, shrineParking, type ParkingContext, type ShrineParking } from "./transport/navigation"
import { enclaveParking } from "./transport/enclave-parking"
import { alignCart, followCart, type CartPose } from "./transport/follow"
import { keeperRoutine } from "./transport/keeper"
import { populationDesign, travelerAppearance } from "./base-person/population"
import { animalClearance } from "./transport/stall"
import { BASE_CHARACTER_SCALE } from "./base-person/gait"
import { cartOffset, SHOP_SECONDS, cartLoadout } from "./transport/assets"
import { createPasture, stepPasture, type PastureAnimal } from "./transport/pasture"
import { LINEAR_MOVEMENT, easeSpeed, paceVariation, type MovementTuning } from "./motion"
import { DEFAULT_BALANCE, type GameBalance } from "./balance"
import { roadsideEvangelism } from "./monk-evangelism"
import { buildingAt, jobBuildings } from "./settlement"
import { isComplete, isHouse } from "./construction"
import { AXE_DAMAGE_PER_HOUR, STUMP_LIFETIME_DAYS, TIMBER_LOAD, stackWood, treeResource, type TreeResource, type WoodPile } from "./trees/timber"
import { BUILDING_KINDS, buildingCentre, isPostedWork, type PlacedBuilding } from "./buildings"
import { DRINK_PRICE, MEAL_PRICE, SERVING_THRESHOLD, SEAT_REST_THRESHOLD, SEAT_STAMINA_PER_HOUR, TABLE_HOURS, servingHouses, tavernVisitPlan, seatRestPlan, type TavernPlan } from "./tavern"
import { TavernReservations } from "./tavern-reservations"
import { generateRelic, hospitalityNeedThreshold, visitChance, type RelicStats } from "./relic"
import { settlementRoute } from "./settlement-route"
import { relicQueueSpacing, shrineDonation, shrineExitPlan, shrineVisitPlan, shrineViewingRoute, shrineQueueStop, shrineRouteBehind } from "./shrine-visit"
import { isChapel, isRelicViewingSeat, shrineViewingPlaces } from "./shrine-layout"
import type { TreePlacement } from "./trees/placement"
import { TREE_SPECIES } from "./trees/species"
import type { TilePos } from "./map/types"
import { computeDangerField, encounterChance, type ThreatSource } from "./map/danger"
import { surfaceHeight, bridgeLayout } from "./map/bridges"
import {
  tileAt,
  tileToWorldX,
  tileToWorldZ,
  worldToTileX,
  worldToTileZ,
  type GameMap,
} from "./map/types"
import { holdsNerve, takesTrack, type RouteState } from "./route-choice"
import { deriveSeed, makeRng, SEED_STREAM } from "./rng"
import { ARRIVAL_ID_BASE, TRAVELER_TYPES, type Traveler } from "./travelers"
import { EMPTY_ROAD_CAST, replaceDepartures, type RoadCast } from "./road-arrivals"

/**
 * The living layer on top of traveler identity: a game clock ticks, needs decay
 * with it, and activities answer them. Pure data and functions — no three.js,
 * no React — the canvas calls `stepSim` each frame and draws whatever positions
 * come out.
 *
 * The loop per traveler:
 *  - Walking wears them down: stamina, hunger, and thirst all fall.
 *  - At the shrine junction, faith, hospitality and evangelism draw visitors
 *    down the branch. The brothers restore their needs and bestow piety before
 *    they return to the road; each visit spreads the shrine's renown.
 *  - Visitors may settle into a woodcutter hut slot, walk to a reserved
 *    tree, fell it and haul logs home. Legs never tire on the road.
 *  - Stamina below 20 → leave the road for the nearest open ground (grass, dirt,
 *    or a forest-floor clearing — never solid woods or the road itself) and
 *    camp until rested. A roadside stall is
 *    the favourite pitch for anyone; pilgrims will otherwise join an existing
 *    camp rather than camp alone.
 *  - Hunger or thirst at 0 → chase down a vendor and buy: food refills hunger,
 *    wine refills thirst. Energy returns through rest. Gold changes hands.
 *  - Vendors walk a stretch, then pull the cart off to the side of the path and
 *    keep shop for a full day before moving on. They eat their own stock free.
 *  - Danger (see map/danger.ts) is met tile by tile: each new tile rolls for
 *    trouble against its danger, and trouble rolls against the traveler's
 *    nerve. Lose it and they turn back — direction flips and they hurry the
 *    way they came for a while. At the mouth of a track through the dark
 *    forest, who they are decides whether they take it (see route-choice.ts).
 *    Dice are hashed from (id, roll count), so no RNG plumbing is needed and
 *    every journey replays identically.
 */

export type Activity =
  | "toBread" | "receivingBread" | "fromBread"
  | "collectingFood" | "collectingEggs" | "deliveringEggs"
  | "toWater" | "drinking" | "drinkingLow" | "fromWater"
  | "toParking"
  | "fromParking"
  | "toRelic"
  | "visiting"
  | "offering"
  | "fromRelic"
  | "toWork"
  | "toSheep"
  | "herding"
  | "tendingSheep" | "feedingSheep" | "wateringSheep" | "slaughteringSheep" | "deliveringMeat" | "replacingSheep" | "milkingSheep" | "deliveringMilk"
  | "toPost"
  | "posted"
  | "toHome"
  | "sleeping"
  | "fromHome"
  | "toTavern"
  | "buying"
  | "sitting"
  | "fromTavern"
  | "working"
  | "gathering"
  | "hauling"
  | "idle"
  | "fromBuild"
  | "toBuild"
  | "building"
  | "walking"
  | "seeking"
  | "toBegging"
  | "begging"
  | "fromBegging"
  | "toAlms"
  | "givingAlms"
  | "fromAlms"
  | "toPerformance"
  | "performing"
  | "fromPerformance"
  | "toListen"
  | "listening"
  | "fromListening"
  | "toStall"
  | "browsing"
  | "fromStall"
  | "fleeing"
  | "toCamp"
  | "camping"
  | "fromCamp"
  | "toShop"
  | "openingShop"
  | "packingShop"
  | "vending"
  | "fromShop"

export const ACTIVITY_LABELS: Record<Activity, string> = {
  toBread: "Going to the alms table", receivingBread: "Receiving bread from a monk", fromBread: "Returning from the alms table",
  collectingEggs: "Collecting eggs through the coop hatch", deliveringEggs: "Carrying eggs to the raised store",
  collectingFood: "Collecting food from the public platform",
  toWater: "Going to drink water", drinking: "Drinking at the well", drinkingLow: "Drinking at the water’s edge", fromWater: "Returning from water",
  toParking: "Parking outside the shrine",
  fromParking: "Returning the wagon to the road",
  toRelic: "Entering the shrine or waiting for the relic",
  visiting: "Praying in the shrine",
  offering: "At the offering box",
  fromRelic: "Returning from the shrine",
  toWork: "Walking to work",
  toSheep: "Going to gather sheep or goats",
  herding: "Herding sheep or goats back to the pen",
  tendingSheep: "Tending the flock", feedingSheep: "Adding hay to the feed rack", wateringSheep: "Changing the trough water",
  slaughteringSheep: "Preparing livestock for food", replacingSheep: "Bringing replacement livestock from the shed",
  deliveringMeat: "Carrying meat to the food platform",
  milkingSheep: "Milking a sheep or goat", deliveringMilk: "Carrying milk buckets to the food platform",
  toPost: "Going to their post",
  posted: "At work",
  toHome: "Tired — going home",
  sleeping: "Asleep at home",
  fromHome: "Leaving home for work",
  toTavern: "Going to the tavern",
  buying: "Paying at the counter",
  sitting: "Resting at a seat",
  fromTavern: "Leaving the tavern",
  working: "Felling a tree",
  gathering: "Cutting & gathering fallen timber",
  hauling: "Carrying logs to storage",
  idle: "Resting from woodcutting",
  fromBuild: "Returning to the woodcutter hut",
  toBuild: "Going to a construction site",
  building: "Building a structure",
  walking: "On the road",
  seeking: "Seeking food & drink",
  toBegging: "Finding a place to ask for alms",
  begging: "Sitting beside the road, asking for alms",
  fromBegging: "Returning to the road",
  toAlms: "Approaching to give alms",
  givingAlms: "Giving alms",
  fromAlms: "Returning to the road",
  toPerformance: "Finding a place to play",
  performing: "Playing music beside the road",
  fromPerformance: "Continuing after a performance",
  toListen: "Gathering to hear the minstrel",
  listening: "Listening to music",
  fromListening: "Returning to the road",
  toStall: "Approaching the stall",
  browsing: "Buying food & drink",
  fromStall: "Returning to the path",
  fleeing: "Turned back",
  toCamp: "Making camp",
  camping: "Camping",
  fromCamp: "Breaking camp",
  toShop: "Setting up shop",
  openingShop: "Unloading wares",
  packingShop: "Packing wares & bringing the animal back",
  vending: "Selling wares",
  fromShop: "Packing up",
}

// --- Game time ---------------------------------------------------------------

export { GAME_DAY_SECONDS, formatGameTime } from "./calendar"

// --- Tuning ------------------------------------------------------------------
// Need rates are per game hour and read from the live balance below. A camp
// is a few hours' rest — watchable at the default day length.

export const CAMP_STAMINA_REGEN = 60
/** Tired travelers start looking for a pitch here, rather than walking to zero. */
export const CAMP_STAMINA_THRESHOLD = 20
/** Resting slows the need for food and drink but doesn't stop it. */
const CAMP_NEED_FACTOR = 0.5

export const FOOD_PRICE = 2
export const WINE_PRICE = 3
/** Top up near-empty needs, so each drink doesn't also become a half-full meal. */
const BUY_THRESHOLD = 10
/** Close enough to trade, in tiles; a parked stall serves a wider reach. */
const TRADE_RANGE = 1.2
const STALL_TRADE_RANGE = 2.6
/** Settlers knock off to sleep below this stamina, and rise again above it. */
const SETTLER_TIRED_AT = 25
const SETTLER_WAKE_AT = 95
/** Rested and fed enough to go back to work. */
const SETTLER_FED_AT = 80
/** An exhausted traveler anchors to a stall or camp within this many tiles. */
const CAMP_JOIN_RADIUS = 10
/** On the road, on a track or hurrying away: the journey itself never tires anyone. */
const TRAVEL_ACTIVITIES: readonly Activity[] = ["walking", "seeking", "fleeing"]
/** How far off the road anyone will look for a clearing. */
const CAMP_SEARCH_RADIUS = 6
/** The hungry hurry: pace multiplier while chasing a vendor. */
const SEEK_HASTE = 1.25
/** The spooked hurry too, and for this many game hours before settling. */
const FLEE_HASTE = 1.35
const FLEE_HOURS = 2

/**
 * A vendor's rhythm in game hours: walk a stretch, then park off the path and
 * sell for a while. Durations are hashed from (id, cycle) instead of drawn from
 * an RNG stream so the sim needs no RNG plumbing yet stays deterministic and
 * desynchronised — two vendors never park and leave in lockstep.
 */
function vendWalkSeconds(id: number, cycle: number): number {
  return (4 + ((id * 31 + cycle * 17) % 5)) * GAME_HOUR_SECONDS
}

function vendShopSeconds(id: number, cycle: number): number {
  return (24 + ((id * 13 + cycle * 7) % 5)) * GAME_HOUR_SECONDS
}

/**
 * Deterministic dice: the n-th roll for traveler `id`, in [0, 1). Hashed for
 * the same reason as the vendor timers — no RNG plumbing, and any roll can be
 * replayed from (id, n) alone.
 */
function roll(id: number, n: number): number {
  let h = Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}

function beggarWalkSeconds(id: number, cycle: number): number {
  return (0.5 + roll(id, cycle + 900)) * GAME_HOUR_SECONDS
}

function minstrelWalkSeconds(id: number, cycle: number): number {
  return (3 + ((id * 19 + cycle * 11) % 5)) * GAME_HOUR_SECONDS
}

/** Continuous time without coin before peasants and pilgrims fall into begging. */
export const BEGGAR_DELAY_SECONDS = GAME_DAY_SECONDS
export const BEGGAR_RECOVERY_GOLD = 15

/** A waiting companion's place in the gathering, and the way back to the road after the stop. */
export interface PartyGathering {
  spot: WorldPoint
  arrived: boolean
  waited?: number
  retry?: number
  heading?: number
  back?: { point: WorldPoint; progress: number }
}

export interface SimTraveler {
  partyId?: number
  partyWaiting?: boolean
  partySpeed?: number
  partyRiding?: boolean
  partyBoarding?: boolean
  /** Placed on the road by the company this step; the personal walking update stands aside. */
  partyCarried?: boolean
  partyVisitAborted?: boolean
  /** A place in the company’s gathering, and the walk to and from it. */
  partyGathering?: PartyGathering
  /** Where a shrine route began off the road; the first tile of the approach blends from here rather than the road lane. */
  shrineOrigin?: WorldPoint
  breadVisit?: BreadVisit
  breadRetry?: number
  lastBreadDay?: number
  penFoodVisit?: PenFoodVisit
  foodRetry?:number
  waterVisit?: WaterVisit
  waterRetry?: number
  /** A reversible progression; the original calling and personal attributes stay intact. */
  beggar?: boolean
  /** Fell into begging while in a company and left it for good: beggars travel alone,
   * and the company has moved on by the time they recover. */
  leftParty?: boolean
  goldlessSeconds?: number
  roadShortcut?: WalkingShortcut
  shortcutCheck?: number
  /** Road-tile gate on looking ahead for a footprint blocking the road. */
  diversionCheck?: number
  diversionBuildings?: GameMap["buildings"]
  almsEncounters?: Record<number, number>
  almsVisit?: { beggarId: number; cycle: number; spot: WorldPoint }
  donationUntil?: number
  musicCooldown?: number
  musicVisit?: { performerId: number; cycle: number; spot: WorldPoint }
  /** Horse waits on a reserved verge beside a tree until its rider returns. */
  horseRest?: HorseRest & { progress: number; lane: number }
  workScale?: number
  workSlot?: number
  /** Worker-seconds this settler adds per second at a site; their trades set it. */
  buildRate?: number
  buildingTask?: BuildingTask
  constructionReturn?: import("./monk-wander").WanderSpot[]
  /** Prayer interrupts travel/work without discarding its route or reservations. */
  praying?: boolean
  /** Voluntary gift made on departure; zero is a valid donation. */
  admissionPaid: number
  keeperTime?: number
  customerVisit?: { vendorId: number; road: { x: number; y: number; z: number }; frontage: { x: number; y: number; z: number } }
  stallRoute?: StallRoute
  pasture?: PastureAnimal
  shrineParking?: ShrineParking
  marketParking?: MarketParking
  cartPose?: CartPose
  cartRecovery?: boolean
  cartRecoveryRetry?: number
  marketCheck?: number
  cartRouteBlocked?: { x: number; z: number; buildings: GameMap["buildings"] }
  /** Wagons use their own road clearance profile instead of pedestrian lanes. */
  convoy: boolean
  convoyScale: number

  id: number
  activity: Activity
  gold: number
  piety: number
  happiness: number
  hoursSinceChurch?: number
  jobless: boolean
  deliveryBuilding?: string | null
  employer: string | null
  herding?: HerdingTask
  penCare?: PenCareTask
  coopEggs?: CoopEggTask
  herdingRetry?: number
  /** Which of the employer's work slots is theirs; posts are one per slot. */
  jobSlot: number
  /** The house they sleep in. Settlers move in when they take work. */
  home: string | null
  /** Went home to eat rather than only to sleep; they stay abed until fed. */
  homeLarder?: boolean
  /** Game day their last wage was paid, so each worker is paid once a day. */
  wageDay?: number
  /** Bound repeated searches while passing inaccessible water. */
  naturalWaterRetry?: number
  naturalWaterVisit?: { heading: number; spot: WorldPoint; back: WorldPoint; route: WorldPoint[]; buildings: GameMap["buildings"] }
  seatRestRetry?: number
  /** A trip to a counter: where to pay, where to sit, and where to go after. */
  tavernVisit?: {
    plan: TavernPlan
    navigation?: object
    served: boolean
    meal?: boolean
    drink?: boolean
    /** Null returns them to their place on the road. */
    returnTo: WorldPoint | null
  }
  branchProgress: number
  shrineRoute: TilePos[] | null
  /** The last step of the arrival route still outside the church, cached with the route. */
  shrineDoor?: number
  /** Reserved until the visitor has left the shrine approach. */
  shrineSeat?: string
  /** The kneeling place reserved on leaving the waiting line. */
  shrinePlace?: number
  shrineQueueOrder?: number
  enclaveVisitPending?: boolean
  offeringProgress?: number
  offeringMade?: boolean
  /** Road lane used when entering the shrine, including a reversed approach for shelter. */
  branchEntryLane: number
  visitCooldown: number
  visits: number
  workRoute: TilePos[] | null
  /** Exact working position beside the trunk; also anchors the return trip. */
  workTarget: WorldPoint | null
  workProgress: number
  tree: number | null
  carrying: number
  hunger: number
  thirst: number
  stamina: number
  /** World position, rewritten every step; what the renderer draws. */
  x: number
  y: number
  z: number
  /** Distance along the road in tiles; authoritative whenever on the road. */
  progress: number
  /** Smoothed travel speed, before activity-specific haste. */
  moveSpeed: number
  /**
   * +1 walks west to east, -1 east to west. Starts as the traveler's own and
   * flips whenever they turn back from trouble.
   */
  direction: 1 | -1
  /** Personal distance left of the route centre, in tiles. */
  laneOffset: number
  /** Signed offset along the ordered route; eases across when turning back. */
  lane: number
  /**
   * On a track through the dark forest: which shortcut and how far along it,
   * in tiles from its entry end. Null while on the road. `progress` holds the
   * road position they left from until they rejoin.
   */
  track: { index: number; progress: number } | null
  /** Times they have turned back from trouble. */
  fled: number
  /** How many dice they have rolled; feeds the deterministic hash. */
  rolls: number
  /** Seconds left of hurrying after turning back. */
  fleeTimer: number
  /** Consecutive off-road walks that found no route; bounds a walk back to the road. */
  offRoadFailures?: number
  /** Off-road walk endpoints and 0–1 progress between them. */
  walkFrom: { x: number; y: number; z: number } | null
  /** The off-road pitch — a camp or a stall, depending on activity. */
  spot: { x: number; y: number; z: number } | null
  walkT: number
  offRoadRoute: WorldPoint[] | null
  /** Vendor being chased while seeking. */
  targetId: number | null
  /** Seconds left in the current timed activity. */
  timer: number
  /** Completed shop or performance cycles, feeding deterministic durations. */
  cycle: number
}

/** Where the player is looking. Companies well outside it refresh their members'
 * world positions every few steps; road progress stays exact for everyone. */
export interface SimFocus { x: number; z: number; radius: number }

export interface SimState {
  parties: Map<number, TravelParty>
  focus?: SimFocus
  wildlife?: WildlifeWorld | null
  footpaths: Footpaths
  /** Where visitors leave their animals, found as the game is played; see {@link currentStanding}. */
  standing?: StandingCache
  procession?: RelicProcession | null
  shrineQueueSequence: number
  /** Scene publishes whether the keeper is at his station. Pure simulations start staffed. */
  shrineKeeperReady: boolean
  admissionSequence: number
  admissionPayments: AdmissionPayment[]
  seed: number
  travelers: Map<number, SimTraveler>
  monkJobs: Record<number, MonkJob>
  joinedMonks: Map<number, Monk>
  /** Who has walked off the map for good, and the newcomers who replaced them. */
  roadCast: RoadCast
  /** IDs gone from the world but still in the identity list until the cast catches up. */
  leaving: Set<number>
  /** A closed loop: walkers reaching one end come back on at the other as
   * themselves. Only for fixtures on a short road. In the game the road leads
   * off the map and whoever reaches its end leaves for good. */
  loopingRoad?: boolean
  /** Game time in days since the sim began (fractional). */
  time: number
  /** Danger per tile, indexed like the map's tiles; what encounters roll against. */
  danger: Float64Array
  relic: RelicStats
  world: GameMap
  /** Contributions from structures, residents, scenery and relics, before visits. */
  shrineRenown: number
  balance: GameBalance
  visits: number
  wood: number
  /** Cumulative voluntary donations; the economy credits each payment once. */
  shrineGold: number
  /** Cumulative counter takings from the tavern and any kept market stall. */
  tradeGold: number
  /** Cumulative wages handed to the settlement's own workers; the economy debits each payment once. */
  wagesPaid: number
  /** Treasury gold the payroll may still draw on, mirrored from the settlement. */
  treasuryGold: number
  constructionWood: number
  felled: Set<number>
  treeResources: Map<number, TreeResource>
  foodStores: Map<string, FoodStock>
  piles: Map<string, WoodPile>
  resourceRevision: number
  buildings: readonly PlacedBuilding[]
  trees: readonly TreePlacement[]
}

export interface AdmissionPayment {
  id: number
  travelerId: number
  amount: number
  x: number
  y: number
  z: number
}

/**
 * Bridge to the HUD, which lives outside the canvas: the running sim registers
 * itself here and the traveler panel polls it a few times a second. Mutable
 * module state instead of a store because 60 fps writes shouldn't re-render
 * anything — readers sample it on their own schedule.
 */
export const simRegistry: { current: SimState | null } = { current: null }

/**
 * Offset a route vertex to the left (+z is south, so eastbound left is -z).
 * Joining the adjacent parallel segments at their intersection keeps bends
 * continuous. On our 4-connected routes the offset stays inside the tile.
 */
function laneVertex(
  map: GameMap,
  route: ReadonlyArray<{ x: number; z: number }>,
  i: number,
  lane: number,
): { x: number; z: number } {
  const p = route[i]
  const a = route[Math.max(0, i - 1)]
  const b = route[Math.min(route.length - 1, i + 1)]
  const inX = i === 0 ? b.x - p.x : p.x - a.x
  const inZ = i === 0 ? b.z - p.z : p.z - a.z
  const outX = i === route.length - 1 ? inX : b.x - p.x
  const outZ = i === route.length - 1 ? inZ : b.z - p.z
  const divisor = 1 + inX * outX + inZ * outZ
  // A doubled-back vertex has no intersection; keep its outgoing normal.
  const nx = divisor > 0 ? (inZ + outZ) / divisor : outZ
  const nz = divisor > 0 ? -(inX + outX) / divisor : -outX
  return { x: p.x + nx * lane, z: p.z + nz * lane }
}

interface WorldPoint {
  x: number
  y: number
  z: number
}

/**
 * World point along parallel lanes, interpolated continuously around bends.
 * Bridge height follows the rendered ramp at the actual lane point; ground
 * routes retain their tile-centre interpolation.
 */
// Surface heights and bridge proximity per route vertex never change for a map;
// every walker samples them each step, so they are resolved once per vertex.
const routeSurfaces = new WeakMap<ReadonlyArray<{ x: number; z: number }>, { map: GameMap; heights: Float64Array; nearBridge: Uint8Array }>()
function routeSurface(map: GameMap, route: ReadonlyArray<{ x: number; z: number }>) {
  let cache = routeSurfaces.get(route)
  if (!cache || cache.map !== map) {
    cache = { map, heights: new Float64Array(route.length).fill(NaN), nearBridge: new Uint8Array(route.length) }
    routeSurfaces.set(route, cache)
  }
  return cache
}
function routeHeight(map: GameMap, route: ReadonlyArray<{ x: number; z: number }>, i: number, cache = routeSurface(map, route)): number {
  let height = cache.heights[i]
  if (Number.isNaN(height)) {
    height = cache.heights[i] = surfaceHeight(map, route[i].x, route[i].z)
    cache.nearBridge[i] = bridgeLayout(map).rise[route[i].z * map.width + route[i].x] > 0 || map.tiles[route[i].z * map.width + route[i].x] === "ford" ? 2 : 1
  }
  return height
}

export function routeWorldPoint(
  map: GameMap,
  route: ReadonlyArray<{ x: number; z: number }>,
  p: number,
  lane = 0,
  junctions?: { entry: number; exit: number },
): WorldPoint {
  if (route.length === 1) return {
    x: tileToWorldX(map, route[0].x),
    y: surfaceHeight(map, route[0].x, route[0].z),
    z: tileToWorldZ(map, route[0].z),
  }
  const i0 = Math.max(0, Math.min(Math.floor(p), route.length - 2))
  const frac = p - i0
  const vertex = (i: number) => {
    // Tracks meet the same lane point as the road at both junctions.
    if (junctions && (i === 0 || i === route.length - 1)) {
      const junction = i === 0 ? junctions.entry : junctions.exit
      return roadLanePoint(map, map.road!, junction, lane) ?? laneVertex(map, map.road!, junction, lane)
    }
    return laneVertex(map, route, i, lane)
  }
  const surfaces = routeSurface(map, route)
  const ay = routeHeight(map, route, i0, surfaces)
  const by = routeHeight(map, route, i0 + 1, surfaces)
  const curved = roadLanePoint(map, route, p, lane)
  // Preserve a shortcut's shared road-lane endpoint, blending to its own
  // tangent entrance over the first/last half tile.
  if (curved && junctions) {
    const end = p < 0.5 ? 0 : p > route.length - 1.5 ? route.length - 1 : -1
    if (end >= 0) {
      const own = roadLanePoint(map, route, end, lane)!
      const shared = vertex(end)
      const weight = Math.max(0, 1 - 2 * Math.abs(p - end))
      curved.x += (shared.x - own.x) * weight
      curved.z += (shared.z - own.z) * weight
    }
  }
  let tx: number, tz: number
  if (curved) { tx = curved.x; tz = curved.z }
  else {
    const a = vertex(i0), b = vertex(i0 + 1)
    tx = a.x + (b.x - a.x) * frac; tz = a.z + (b.z - a.z) * frac
  }
  const x = tileToWorldX(map, tx), z = tileToWorldZ(map, tz)
  const nearBridge = surfaces.nearBridge[i0] === 2 || surfaces.nearBridge[i0 + 1] === 2
  const point = { x, z, y: (nearBridge || (route === map.road && (map.mainRoadWidth ?? 1) > 1)) ? walkingSurface(map,x,z).height : ay + (by-ay)*frac }
  return point
}

function roadWorldPoint(map: GameMap, p: number, lane: number): WorldPoint {
  return routeWorldPoint(map, map.road!, p, lane)
}

/** Where someone stands when set down on the road at `progress`; wagons keep to the cart line. */
export function roadPosition(map: GameMap, t: Pick<Traveler, "type"> & Partial<Pick<Traveler, "direction">>, progress: number, lane: number): WorldPoint {
  const at = roadWorldPoint(map, progress, lane)
  if (t.type.id === "vendor") {
    Object.assign(at, convoyPoint(map, progress, BASE_CHARACTER_SCALE, t.direction ?? 1))
    at.y = walkingSurface(map, at.x, at.z).height
  }
  return at
}

/** A cut spends real walking distance while retaining the road's logical progress.
 * A straight chord and a detour bent around a footprint are walked the same way. */
function stepRoadShortcut(s: SimTraveler, map: GameMap, distance: number): void {
  const cut = s.roadShortcut!
  cut.distance = Math.min(cut.length, cut.distance + Math.max(0, distance))
  const t = cut.distance / cut.length
  const at = cut.via?.length ? routePoint([cut.from, ...cut.via, cut.to], cut.distance) : {
    x: cut.from.x + (cut.to.x - cut.from.x) * t,
    z: cut.from.z + (cut.to.z - cut.from.z) * t,
  }
  s.x = at.x
  s.z = at.z
  s.y = walkingSurface(map, s.x, s.z).height
  s.progress = cut.start + (cut.end - cut.start) * t
  if (cut.distance >= cut.length) {
    retireBypassedRoad(map, cut)
    s.roadShortcut = undefined
  }
}

/** Commit only a swept, building-free transport move. Pedestrian task state
 * cannot drag a wagon through a doorway, even during a large time step. */
function finishConvoyMove(s: SimTraveler, transportBefore: SimTraveler | null, map: GameMap, characterScale: number) {
  if (!transportBefore) return
  const length = map.road!.length - 1
  const puller = cartLoadout(s.id).puller, wheelbase = -cartOffset(puller) * characterScale
  const previous = transportBefore.cartPose ?? roadCartPose(map, transportBefore.progress, s.direction, wheelbase, characterScale)
  const wrapped = Math.abs(s.progress - transportBefore.progress) > length / 2 && !s.track && !transportBefore.track
  const parking = s.marketParking ?? s.shrineParking
  const cut = transportBefore.roadShortcut ?? s.roadShortcut
  let pose: CartPose | null
  if (wrapped) pose = roadCartPose(map, s.progress, s.direction, wheelbase, characterScale)
  // Dismounting may start a foot route in this tick; the convoy ends at its bay.
  else if (parking && (!parking.walking || transportBefore.activity === "toParking")) pose = parking.pose
  else if (cut) pose = driveRouteSegment(previous, [cut.from, ...(cut.via ?? []), cut.to],
    transportBefore.roadShortcut?.distance ?? 0, s.roadShortcut?.distance ?? cut.length, wheelbase,
    (p, heading) => convoyBuildingsClear(map, p, puller, characterScale, heading))
  else {
    pose = driveSegment(previous, s, wheelbase, (p, heading) => convoyBuildingsClear(map, p, puller, characterScale, heading))
    if (pose && !parking && !s.track && !s.roadShortcut && !transportBefore.roadShortcut &&
      ["walking", "seeking", "fleeing"].includes(s.activity)) {
      pose = roadCartPose(map, s.progress, s.direction, wheelbase, characterScale, previous)
    }
  }
  if (pose && convoyBuildingsClear(map, pose, puller, characterScale)) s.cartPose = { ...pose, distance: 0 }
  else {
    const check = s.diversionCheck, buildings = s.diversionBuildings
    Object.assign(s, transportBefore)
    s.moveSpeed = 0; s.cartRecovery = true
    s.diversionCheck = check; s.diversionBuildings = buildings
  }
}

/** Standing within the church footprint, whether in line, viewing or on the way out. */
function insideShrine(map: GameMap, who: { x: number; z: number }): boolean {
  const hovel = map.site?.hovelId
  return !!hovel && buildingAt(map, worldToTileX(map, who.x), worldToTileZ(map, who.z))?.id === hovel
}

/** The last step of a relic approach that is still outside the church door. */
function shrineDoorIndex(map: GameMap, route: readonly TilePos[]): number {
  const hovel = map.site?.hovelId
  const inside = route.findIndex(p => buildingAt(map, p.x, p.z)?.id === hovel)
  return inside > 0 ? inside - 1 : route.length - 1
}

/** Where on their route — road or track — the traveler currently belongs. */
function currentRoutePoint(map: GameMap, s: SimTraveler): WorldPoint {
  if (s.track) {
    const track = map.shortcuts![s.track.index]
    return routeWorldPoint(map, track.tiles, s.track.progress, s.lane, track)
  }
  const point = roadWorldPoint(map, s.progress, s.lane)
  if (!s.convoy) return point
  const cart = convoyPoint(map, s.progress, s.convoyScale, s.direction)
  return { ...cart, y: walkingSurface(map, cart.x, cart.z).height }
}

/** Join the shrine's walking lanes to the traveler's road lane over the first tile. */
function shrineWorldPoint(map: GameMap, s: SimTraveler): WorldPoint {
  const site = map.site!
  const route = s.shrineRoute ?? site.branch
  if (s.shrineParking) {
    const point = routeWorldPoint(map, route, s.branchProgress, 0)
    if (s.branchProgress < 1) {
      const start = routeWorldPoint(map, route, 0, 0), park = s.shrineParking.parked.hitch
      point.x += (park.x - start.x) * (1 - s.branchProgress)
      point.z += (park.z - start.z) * (1 - s.branchProgress)
    }
    return point
  }
  // Leave the walking lane before reaching the grounds; cross gates centrally.
  const laneBlend = s.shrineRoute ? Math.max(0, Math.min(1, site.branch.length - 1 - s.branchProgress)) : 1
  // A departure before a blocked junction uses a routed approach around walls.
  // Keep that route centred; an offset lane can clip the inside of its bends.
  const diverted = route[0].x !== site.branch[0].x || route[0].z !== site.branch[0].z
  const lane = diverted ? 0 : s.lane * laneBlend
  const point = routeWorldPoint(map, route, s.branchProgress, lane)
  // A visit begun beside an animal at the horse-standing or at a wagon's seat
  // starts and ends there; only a route from the road joins the road lane.
  const fromRoad = !diverted || ["path", "bridge", "ford"].includes(tileAt(map, route[0].x, route[0].z) ?? "")
  if (s.branchProgress < 1 && fromRoad) {
    const start = routeWorldPoint(map, route, 0, lane)
    const roadLane = s.activity === "toRelic" ? s.branchEntryLane : s.direction * s.laneOffset
    const road = s.shrineOrigin ?? roadWorldPoint(map, s.progress, roadLane)
    const blend = 1 - s.branchProgress
    point.x += (road.x - start.x) * blend
    point.y += (road.y - start.y) * blend
    point.z += (road.z - start.z) * blend
  }
  return point
}

/** Nearby live obstacles and reservations are shared by shrine and market parking.
 * The stop can lie well away from the traveler, up the branch by the shrine. */
function parkingContext(sim: SimState, s: SimTraveler, scale: number, traffic = false, centre: { x: number; z: number } = s): ParkingContext {
  const nearby = (p: { x: number; z: number }) => Math.hypot(p.x - centre.x, p.z - centre.z) < 16 + scale * 4
  const trees: Array<{ tree: TreePlacement; index: number }> = []
  treeSpatialIndex(sim.trees).forEachWithin(centre.x, centre.z, 16 + scale * 4, (tree, index) => {
    if (!sim.felled.has(index) && !tree.walking) trees.push({ tree, index })
  })
  const obstacles: StallRoute["obstacles"] = [], people: SimTraveler[] = []
  const add = (items: NonNullable<ParkingContext["obstacles"]>) => { for (const obstacle of items) if (nearby(obstacle)) obstacles.push(obstacle) }
  for (const other of sim.travelers.values()) {
    if (other.id === s.id) continue
    if (nearby(other)) people.push(other)
    if (other.stallRoute) {
      add(other.stallRoute.obstacles)
      const puller = cartLoadout(other.id).puller
      if (puller !== "hand") add(convoyBounds(alignCart(other.stallRoute.park, other.stallRoute.heading, 0), puller, scale))
    }
    if (other.pasture) {
      const animal = other.pasture
      for (const point of [animal, animal.home]) add([{ ...point, heading: 0,
        halfWidth: animal.clearance, halfLength: animal.clearance }])
    }
    if (other.shrineParking) add(convoyBounds(other.shrineParking.parked, other.convoy ? cartLoadout(other.id).puller : "horse", scale))
    if (other.marketParking) add(convoyBounds(other.marketParking.parked, cartLoadout(other.id).puller, scale))
    if (traffic && other.convoy && other.cartPose && !other.stallRoute && !other.shrineParking && !other.marketParking)
      add(convoyBounds(other.cartPose, cartLoadout(other.id).puller, scale))
  }
  for (const party of sim.parties.values()) {
    if (party.id === s.partyId) continue
    for (const pack of party.packs ?? []) if (pack.parking && pack.phase) add(convoyBounds(pack.parking.parked, pack.kind, scale))
    const cart = party.transport
    if (!cart) continue
    if (traffic || cart.phase === "parked" || cart.phase === "boarding") add(convoyBounds(cart.pose, cart.animal, scale))
  }
  return { trees: trees.sort((a, b) => a.index - b.index).map(entry => entry.tree), obstacles, people }
}

/** Cross to the new left lane over a short walk, including when seeking food. */
function stepLane(s: SimTraveler, direction: 1 | -1, distance: number): void {
  const target = direction * s.laneOffset
  const step = Math.max(0, distance) * 0.8
  s.lane += Math.max(-step, Math.min(step, target - s.lane))
}

export function createSim(
  travelers: Traveler[],
  map: GameMap,
  threats: ThreatSource[] = [],
  relic: RelicStats = generateRelic(map.seed ?? 0).stats,
): SimState {
  const sim: SimState = {
    parties: new Map(),
    footpaths: map.footpaths ?? createFootpaths(map),
    shrineQueueSequence: 0,
    shrineKeeperReady: true,
    admissionSequence: 0,
    admissionPayments: [],
    seed: map.seed ?? 0,
    travelers: new Map(),
    time: START_TIME,
    danger: computeDangerField(map, threats),
    relic: { ...relic },
    world: map,
    monkJobs: {},
    joinedMonks: new Map(),
    roadCast: EMPTY_ROAD_CAST,
    leaving: new Set(),
    shrineRenown: 0,
    balance: DEFAULT_BALANCE,
    visits: 0,
    wood: 0,
    shrineGold: 0,
    tradeGold: 0,
    wagesPaid: 0,
    treasuryGold: 0,
    constructionWood: 0,
    felled: new Set(),
    treeResources: new Map(),
    foodStores: new Map(),
    piles: new Map(),
    resourceRevision: 0,
    buildings: jobBuildings(map, true),
    trees: [],
  }
  if (!map.road || map.road.length < 2) return sim
  const length = map.road.length - 1
  for (const t of travelers) {
    const progress = t.offset * length
    // A separate, per-id stream preserves the cast and survives reordering.
    const laneRng = makeRng(deriveSeed(deriveSeed(map.seed ?? 0, SEED_STREAM.lanes), t.id))
    const laneOffset = t.type.id === "vendor" ? 0 : map.mainRoadGround
      ? MAIN_ROAD_WALK_LANES[laneRng() < .5 ? 0 : 1] + (laneRng() - .5) * .02
      : 0.18 + laneRng() * 0.1
    const lane = t.direction * laneOffset
    const at = roadPosition(map, t, progress, lane)
    sim.travelers.set(t.id, {
      admissionPaid: 0,
      convoy: t.type.id === "vendor",
      convoyScale: BASE_CHARACTER_SCALE,
      id: t.id,
      activity: "walking",
      gold: t.attributes.gold,
      piety: t.attributes.piety,
      happiness: t.attributes.happiness,
      jobless: t.attributes.jobless,
      employer: null,
      jobSlot: 0,
      home: null,
      branchProgress: 0,
      shrineRoute: null,
      branchEntryLane: lane,
      visitCooldown: 0,
      visits: 0,
      workRoute: null,
      workTarget: null,
      workProgress: 0,
      tree: null,
      carrying: 0,
      hunger: t.attributes.hunger,
      thirst: t.attributes.thirst,
      stamina: t.attributes.stamina,
      x: at.x,
      y: at.y,
      z: at.z,
      progress,
      moveSpeed: 0,
      direction: t.direction,
      laneOffset,
      lane,
      track: null,
      fled: 0,
      rolls: 0,
      fleeTimer: 0,
      walkFrom: null,
      spot: null,
      walkT: 0,
      offRoadRoute: null,
      targetId: null,
      timer: t.type.id === "vendor" ? vendWalkSeconds(t.id, 0) : t.type.id === "minstrel" ? minstrelWalkSeconds(t.id, 0) : 0,
      cycle: 0,
    })
  }
  syncTravelParties(sim.parties, travelers, sim.travelers)
  for (const party of sim.parties.values()) {
    const leader = sim.travelers.get(party.members[0])!
    const origin = leader.progress
    const slots = partySlots(party.id, false, length, party.members.length, sim.time * GAME_DAY_SECONDS)
    for (let slot = 0; slot < party.members.length; slot++) {
      const member = sim.travelers.get(party.members[slot])!
      const place = slots[slot]
      member.progress = ((origin - party.direction * place.behind) % length + length) % length
      member.direction = party.direction
      member.laneOffset = (map.mainRoadWidth ?? 1) > 1 ? .28 + place.lane * .28 : place.lane
      member.lane = party.direction * member.laneOffset
      Object.assign(member, roadWorldPoint(map, member.progress, member.lane))
    }
    party.formed = true
  }
  for (const resident of townResidents(map)) {
    const actor = sim.travelers.get(resident.traveler.id)
    if (actor) placeResident(actor, map, resident)
  }
  return sim
}

/**
 * Bring the simulation in line with the cast: everyone new gets a life, anyone
 * no longer in it is dropped, and those who walked off the map stay gone while
 * the cast catches up. Newcomers from beyond the map walk on at its edge.
 * `prepare` sees each new person before they join (the staffed demo places its
 * residents there).
 */
export function admitCast(sim: SimState, travelers: readonly Traveler[], map: GameMap,
  relic: RelicStats, prepare?: (state: SimTraveler) => void): void {
  const present = new Set(travelers.map(t => t.id))
  for (const id of sim.leaving) if (!present.has(id)) sim.leaving.delete(id)
  const missing = travelers.filter(t => !sim.travelers.has(t.id) && !sim.joinedMonks.has(t.id) && !sim.leaving.has(t.id))
  if (missing.length) {
    const fresh = createSim(missing, map, [], relic)
    for (const [id, traveler] of fresh.travelers) { prepare?.(traveler); sim.travelers.set(id, traveler) }
    // Companies formed for the new cast travel on, already in formation.
    for (const [id, party] of fresh.parties) if (!sim.parties.has(id)) sim.parties.set(id, party)
    enterFromMapEdge(fresh, map)
  }
  for (const [id, s] of sim.travelers) if (!present.has(id)) { s.buildingTask = undefined; sim.travelers.delete(id) }
}

/** Newcomers step onto the road at the edge they come from (a lone walker's
 * offset already puts them there). A company files in behind its first member
 * rather than appearing already strung out across the edge. */
function enterFromMapEdge(fresh: SimState, map: GameMap) {
  const length = map.road!.length - 1
  const edge = (direction: 1 | -1) => direction === 1 ? 0 : length - 1e-6
  const place = (s: SimTraveler, progress: number) => {
    s.progress = progress
    Object.assign(s, roadWorldPoint(map, progress, s.lane))
  }
  for (const party of fresh.parties.values()) {
    if (party.members[0] < ARRIVAL_ID_BASE) continue
    party.progress = edge(party.direction); party.headTile = Math.floor(party.progress); party.formed = false
    for (const id of party.members) place(fresh.travelers.get(id)!, party.progress)
  }
}

/**
 * Nearest open tile to a world point: grass, dirt, or a forest-floor clearing —
 * never solid woods or the road itself.
 */
function findNearbySpot(
  sim: SimState,
  selfId: number,
  wx: number,
  wz: number,
  activities: readonly Activity[],
): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null
  let bestDist = CAMP_JOIN_RADIUS
  for (const other of sim.travelers.values()) {
    if (other.id === selfId || !other.spot) continue
    if (!activities.includes(other.activity)) continue
    const dist = Math.hypot(other.spot.x - wx, other.spot.z - wz)
    if (dist < bestDist) {
      bestDist = dist
      best = other.spot
    }
  }
  return best
}

const STALL_ACTIVITIES: readonly Activity[] = ["toShop", "openingShop", "vending", "packingShop"]
/** Activities that hold someone in place; their speed stays at zero. */
const STILL_ACTIVITIES: readonly Activity[] = ["offering", "working", "building", "browsing", "performing", "listening", "begging", "givingAlms",
  "openingShop", "packingShop", "vending", "idle", "posted", "sleeping", "buying", "sitting", "receivingBread", "drinking", "drinkingLow"]

function startOffRoadWalk(s: SimTraveler, activity: Activity): void {
  s.walkFrom = { x: s.x, y: s.y, z: s.z }
  s.walkT = 0
  s.offRoadRoute = null
  if (s.offRoadFailures) s.offRoadFailures = 0
  s.activity = activity
  s.targetId = null
}

/** Reserve reachable open ground beside the road, keeping the performers and
 * their audience apart from each other, camps, and deployed stalls. */
function roadsideSpot(sim: SimState, s: SimTraveler, map: GameMap, reservations: RoadsideReservations, performer?: SimTraveler): WorldPoint | null {
  const anchor = performer ?? s
  const cx = worldToTileX(map, anchor.x), cz = worldToTileZ(map, anchor.z)
  const start = { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }
  const candidates: WorldPoint[] = []
  const roads = performer ? [] : map.road!.filter(tile => Math.abs(tile.x - cx) <= 4 && Math.abs(tile.z - cz) <= 4)
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    const x = cx + dx, z = cz + dz
    if (!["grass", "dirt", "clearing"].includes(tileAt(map, x, z) ?? "") || buildingAt(map, x, z)) continue
    const point = { x: tileToWorldX(map, x), y: surfaceHeight(map, x, z), z: tileToWorldZ(map, z) }
    const distance = Math.hypot(point.x - anchor.x, point.z - anchor.z)
    if (performer && (distance < 0.9 || distance > 2.3)) continue
    if (!performer && !roads.some(tile => (tile.x - x) ** 2 + (tile.z - z) ** 2 <= 4)) continue
    if (treeSpatialIndex(sim.trees).firstWithin(point.x, point.z, .8, (_, index) => !sim.felled.has(index))) continue
    if (reservations.occupied(point, s.id)) continue
    candidates.push(point)
  }
  candidates.sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))
  return candidates.find(point => settlementRoute(map, map.buildings, start,
    { x: worldToTileX(map, point.x), z: worldToTileZ(map, point.z) })) ?? null
}

function availableBeggar(sim: SimState, s: SimTraveler): SimTraveler | undefined {
  const visit = s.almsVisit, beggar = visit && sim.travelers.get(visit.beggarId)
  return beggar?.beggar && beggar.activity === "begging" && !beggar.praying && beggar.cycle === visit?.cycle ? beggar : undefined
}

function recoverFromBegging(s: SimTraveler): void {
  if (!s.beggar || s.gold < BEGGAR_RECOVERY_GOLD) return
  s.beggar = false
  s.goldlessSeconds = 0
  if (s.activity === "toBegging" || s.activity === "begging") {
    s.cycle++
    startOffRoadWalk(s, "fromBegging")
  }
}

function stepPoverty(s: SimTraveler, t: Traveler, dt: number): void {
  recoverFromBegging(s)
  if (s.beggar) {
    // Also covers beggars restored from saves made before companies shed them.
    if (t.party) s.leftParty = true
    return
  }
  if (t.type.id !== "peasant" && t.type.id !== "pilgrim") return
  s.goldlessSeconds = s.gold > 0 ? 0 : (s.goldlessSeconds ?? 0) + Math.max(0, dt)
  if (s.goldlessSeconds >= BEGGAR_DELAY_SECONDS) {
    s.beggar = true
    // A company shares one purse, so its members fall into begging together.
    // Each leaves the company and walks a while of their own before sitting down,
    // so they drift apart instead of begging side by side.
    const company = t.party !== undefined
    if (company) s.leftParty = true
    // Do not overwrite a rest, work or visit timer. Begging starts back on the road.
    if (s.activity === "walking" || s.activity === "seeking") {
      s.activity = "walking"
      s.targetId = null
      s.timer = company ? beggarWalkSeconds(s.id, s.cycle) : 0
    }
  }
}

/**
 * Wages fall due at the turn of each game day. The settlement pays its own
 * workers out of the treasury, so a settler's coin is the player's coin moved
 * into a purse — part of it comes back over the counter. An empty treasury
 * pays what it can and the day still passes; independent town households are
 * paid by their own town and never touch these books.
 */
function payWage(sim: SimState, s: SimTraveler): void {
  const day = Math.floor(sim.time)
  if (s.wageDay === day) return
  const workplace = sim.buildings.find(b => b.id === s.employer)
  if (!workplace) return
  if (s.wageDay === undefined) { s.wageDay = day; return }
  const independent = workplace.owner === "independent"
  const wage = Math.max(0, independent ? sim.balance.rules.dailyWage : Math.min(sim.balance.rules.dailyWage, sim.treasuryGold))
  s.gold += wage
  s.wageDay = day
  if (!independent) {
    sim.wagesPaid += wage
    sim.treasuryGold -= wage
  }
}

function donate(sim: SimState, giver: SimTraveler, recipient: SimTraveler): void {
  if (giver.gold < 1) return
  pay(giver, recipient, 1)
  recipient.donationUntil = sim.time * GAME_DAY_SECONDS + 1.5
}

function finishPerformance(s: SimTraveler): void {
  s.cycle++
  startOffRoadWalk(s, "fromPerformance")
}

function availablePerformance(sim: SimState, s: SimTraveler): SimTraveler | undefined {
  const visit = s.musicVisit
  const performer = visit && sim.travelers.get(visit.performerId)
  return performer?.activity === "performing" && !performer.praying && performer.cycle === visit?.cycle ? performer : undefined
}

/** Keep the exact departure point and return route, including a track's lane. */
function startNaturalWaterTrip(s: SimTraveler, map: GameMap): boolean {
  if (s.thirst > WATER_THIRST_THRESHOLD || (s.naturalWaterRetry ?? 0) > 0) return false
  s.naturalWaterRetry = 2
  const stop = naturalWaterStop(map, s)
  if (!stop) return false
  const back = { x: s.x, y: s.y, z: s.z }
  const bank = stop.route.at(-2) ?? s
  s.naturalWaterVisit = { heading: Math.atan2(stop.spot.x - bank.x, stop.spot.z - bank.z), spot: stop.spot, back, route: [back, ...stop.route].reverse(), buildings: map.buildings }
  startOffRoadWalk(s, "toWater")
  s.offRoadRoute = stop.route
  return true
}

/** Failed route searches before someone with no way back is set on the road. */
const STRANDED_ATTEMPTS = 20

/** A footprint may be laid over someone already standing off the road. Let them
 * step out of that site before it counts as a wall, as road diversions do. */
function footprintEscapeRoute(map: GameMap, start: TilePos, goal: TilePos, limit = Infinity): TilePos[] | null {
  const buildings = map.buildings.filter(b =>
    !(start.x >= b.x && start.x < b.x + b.w && start.z >= b.z && start.z < b.z + b.d))
  return buildings.length === map.buildings.length ? null : settlementRoute(map, buildings, start, goal, false, false, undefined, limit)
}

/** True once the walk back has failed to find any route often enough; the
 * caller then finishes the errand and the road walk puts them back in place. */
function strandedOffRoad(s: SimTraveler): boolean {
  if ((s.offRoadFailures ?? 0) < STRANDED_ATTEMPTS) return false
  s.offRoadFailures = 0
  s.offRoadRoute = null; s.walkFrom = null; s.spot = null
  return true
}

/** Camps and stalls use the same four-neighbour routing as settlement work. */
function stepOffRoadWalk(
  s: SimTraveler,
  to: WorldPoint,
  worldSpeed: number,
  dt: number,
  map: GameMap,
): boolean {
  if (!s.offRoadRoute && s.convoy && !s.shrineParking?.walking) {
    if (s.cartRouteBlocked?.x === to.x && s.cartRouteBlocked.z === to.z && s.cartRouteBlocked.buildings === map.buildings) return false
    const puller = cartLoadout(s.id).puller, scale = s.convoyScale
    const initial = s.cartPose ?? roadCartPose(map, s.progress, s.direction, -cartOffset(puller) * scale, scale)
    const drive = cartPath(map, initial, to, puller, scale, { trees: [] })
    if (!drive) { s.cartRouteBlocked = { ...to, buildings: map.buildings }; return false }
    s.cartRouteBlocked = undefined
    s.offRoadRoute = drive.entry.slice(1).map(p => ({ ...p, y: walkingSurface(map, p.x, p.z).height }))
  }
  if (!s.offRoadRoute) {
    const start = { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }
    const goal = { x: worldToTileX(map, to.x), z: worldToTileZ(map, to.z) }
    const route = settlementRoute(map, map.buildings, start, goal) ?? footprintEscapeRoute(map, start, goal)
    // No way there: counted, so a caller headed back to the road can give up.
    if (!route) { s.offRoadFailures = (s.offRoadFailures ?? 0) + 1; return false }
    if (s.offRoadFailures) s.offRoadFailures = 0
    const points = route.map(p => ({ x: tileToWorldX(map, p.x), y: surfaceHeight(map, p.x, p.z), z: tileToWorldZ(map, p.z) }))
    // Align to/from the road lane inside its tile; never take a diagonal shortcut.
    const first = points[0], last = points.at(-1)!
    s.offRoadRoute = [
      { x: first.x, y: s.y, z: s.z }, ...points,
      { x: to.x, y: last.y, z: last.z }, { ...to },
    ]
  }
  let distance = worldSpeed * dt
  while (s.offRoadRoute.length) {
    const target = s.offRoadRoute[0]
    const dx = target.x - s.x, dz = target.z - s.z, length = Math.hypot(dx, dz)
    if (length > distance) {
      const t = distance / length
      s.x += dx * t; s.y += (target.y - s.y) * t; s.z += dz * t
      return false
    }
    s.x = target.x; s.y = target.y; s.z = target.z
    distance -= length
    s.offRoadRoute.shift()
    // Render the corner before continuing, so a frame cannot cut across furniture.
    if (length > 1e-6 && s.offRoadRoute.length && (s.activity === "toTavern" || s.activity === "fromTavern")) return false
  }
  s.walkT = 1
  return true
}

/** Customers have already aligned with the entrance on the road. Their final
 * axis-aligned leg stops at the frontage, before the display tile's centre. */
function startCustomerWalk(s: SimTraveler, activity: "toStall" | "fromStall"): void {
  startOffRoadWalk(s, activity)
  s.offRoadRoute = [{ ...s.customerVisit![activity === "toStall" ? "frontage" : "road"] }]
}

function stepStallWalk(map: GameMap, s: SimTraveler, leaving: boolean, distance: number): boolean {
  if (!s.stallRoute) return stepOffRoadWalk(s, leaving ? currentRoutePoint(map, s) : s.spot!, distance, 1, map)
  const route = leaving ? s.stallRoute.exit : s.stallRoute.entry
  s.walkT = Math.min(routeLength(route), s.walkT + distance)
  const p = routePoint(route, s.walkT)
  s.x = p.x; s.z = p.z; s.y = surfaceHeight(map, worldToTileX(map, p.x), worldToTileZ(map, p.z))
  return s.walkT >= routeLength(route)
}

function routeState(t: Traveler, s: SimTraveler): RouteState {
  return { type: s.beggar ? "beggar" : t.type.id, piety: s.piety, stamina: s.stamina }
}

function nextRoll(s: SimTraveler): number {
  return roll(s.id, s.rolls++)
}

/**
 * Walking off either end of the road is leaving the world: these people (one
 * walker, or a whole company at once) are gone for good, and the cast records
 * the newcomers who will walk on in their place. See {@link admitCast}.
 */
function leaveMap(sim: SimState, people: readonly SimTraveler[], identities: ReadonlyMap<number, Traveler>, party?: TravelParty) {
  const leaving = people.flatMap(s => identities.get(s.id) ?? [])
  sim.roadCast = replaceDepartures(sim.roadCast, leaving, sim.seed)
  for (const s of people) { sim.travelers.delete(s.id); sim.leaving.add(s.id) }
  if (party) sim.parties.delete(party.id)
}

/** Only those still on their way somewhere leave; settlers keep to the map. */
function canLeaveMap(sim: SimState, s: SimTraveler) {
  return !sim.loopingRoad && !s.home && !s.employer
}

/**
 * Arriving on a new tile: roll for trouble against its danger, and on trouble
 * roll against nerve. Lose it and they turn back the way they came.
 */
function meetTrouble(
  sim: SimState,
  s: SimTraveler,
  t: Traveler,
  map: GameMap,
  tile: { x: number; z: number },
): void {
  const danger = sim.danger[tile.z * map.width + tile.x]
  if (danger <= 0) return
  if (nextRoll(s) >= encounterChance(danger)) return
  if (holdsNerve(routeState(t, s), nextRoll(s))) return
  s.direction = s.direction === 1 ? -1 : 1
  s.fled++
  s.activity = "fleeing"
  s.fleeTimer = FLEE_HOURS * GAME_HOUR_SECONDS
  s.targetId = null
}

function pay(buyer: SimTraveler, vendor: SimTraveler, price: number): void {
  // The penniless still get served — nobody starves on the road for now.
  const paid = Math.min(price, buyer.gold)
  buyer.gold -= paid
  vendor.gold += paid
  if (paid > 0) vendor.goldlessSeconds = 0
  recoverFromBegging(vendor)
}

function staffOf(sim: SimState, buildingId: string): SimTraveler[] {
  return [...sim.travelers.values()].filter(worker => worker.employer === buildingId)
}

/** The lowest work slot nobody holds, or null when the place is fully manned. */
function openSlot(sim: SimState, building: PlacedBuilding): number | null {
  const taken = new Set(staffOf(sim, building.id).map(worker => worker.jobSlot))
  for (let slot = 0; slot < BUILDING_KINDS[building.kind].jobs; slot++) if (!taken.has(slot)) return slot
  return null
}

/** Unskilled applicants can fill any open slot; only a vendor keeps a stall. */
function findJob(sim: SimState, s: SimTraveler, map: GameMap): { building: PlacedBuilding; slot: number } | undefined {
  if (s.employer) return undefined
  for (const building of sim.buildings) {
    if (building.owner === "independent") continue
    const def = BUILDING_KINDS[building.kind]
    if (def.vendorKept) continue
    const slot = openSlot(sim, building)
    if (slot === null) continue
    if (def.workRadius > 0) {
      const centre = buildingCentre(map, building)
      if (!sim.trees.some((tree, index) => (sim.treeResources.get(index)?.remainingWood ?? 1) > 0 &&
        Math.hypot(tree.x - centre.x, tree.z - centre.z) <= def.workRadius)) continue
    }
    return { building, slot }
  }
  return undefined
}

/** A new settler moves into the nearest house that still has room for another resident. */
function findHome(sim: SimState, s: SimTraveler, map: GameMap, residents = 1): string | null {
  const houses = map.buildings.filter(b => b.owner !== "independent" && isHouse(b) && isComplete(b))
    .sort((a, b) => Math.hypot(tileToWorldX(map, a.x) - s.x, tileToWorldZ(map, a.z) - s.z)
      - Math.hypot(tileToWorldX(map, b.x) - s.x, tileToWorldZ(map, b.z) - s.z))
  for (const house of houses) {
    if ([...sim.travelers.values()].filter(other => other.home === house.id).length + residents <= housingCapacity(house)) return house.id
  }
  return null
}

/**
 * Whether a settler belongs to the shrine's own settlement rather than to a
 * roadside town, which keeps its founding household to itself. Someone with no
 * place of their own is loose at the enclave and counts as one of its hands.
 */
function ofTheEnclave(map: GameMap, workplace: PlacedBuilding | undefined, home: string | null): boolean {
  if (workplace) return workplace.owner !== "independent"
  return !home || map.buildings.find(b => b.id === home)?.owner !== "independent"
}

/** Keep the head keeper at work while other rested citizens help raise new sites. */
function startCitizenBuild(sim: SimState, s: SimTraveler, t: Traveler, map: GameMap): boolean {
  const workplace = sim.buildings.find(b => b.id === s.employer)
  if (t.type.id === "vendor" || (workplace && isPostedWork(workplace.kind) && s.jobSlot === 0)
    || !ofTheEnclave(map, workplace, s.home) || (s.happiness < HAPPINESS_THRESHOLD && s.gold >= DRINK_PRICE)
    || Math.min(s.hunger, s.thirst) < SERVING_THRESHOLD || s.stamina < SETTLER_FED_AT) return false
  s.workSlot = s.id
  s.buildRate = builderRate(t.attributes.skills)
  if (!assignBuildingTask(s, map, "build")) return false
  s.activity = "toBuild"
  return true
}

/** Complete counters with a keeper working, including patrols inside a tavern. */
export function openCounters(sim: SimState, map: GameMap) {
  const staffed = new Set<string>()
  for (const worker of sim.travelers.values()) if (worker.employer !== null && (worker.activity === "posted" ||
    (worker.activity === "toPost" && worker.buildingTask?.purpose === "work" && map.buildings.some(b =>
      b.id === worker.employer && b.buildType === "tavern" &&
      worker.x >= tileToWorldX(map, b.x) - .5 && worker.x < tileToWorldX(map, b.x) + b.w - .5 &&
      worker.z >= tileToWorldZ(map, b.z) - .5 && worker.z < tileToWorldZ(map, b.z) + b.d - .5)))) staffed.add(worker.employer)
  return servingHouses(map, building => staffed.has(building.id))
}

/** Walk a pre-planned tile route, keeping the off-road walker's tile alignment. */
function routeWalk(s: SimTraveler, map: GameMap, route: readonly TilePos[], to: WorldPoint): void {
  const points = route.map(p => ({ x: tileToWorldX(map, p.x), y: surfaceHeight(map, p.x, p.z), z: tileToWorldZ(map, p.z) }))
  s.walkFrom = { x: s.x, y: s.y, z: s.z }
  s.walkT = 0
  s.targetId = null
  s.offRoadRoute = [{ x: points[0].x, y: s.y, z: s.z }, ...points, { ...to }]
}

/**
 * Set out for the nearest reachable counter. `returnTo` is where they
 * belong afterwards — a settler's workplace, or null for their place on the road.
 */
function startTavernTrip(sim: SimState, s: SimTraveler, map: GameMap,
  counters: readonly { id: string; x: number; z: number; w: number; d: number }[], returnTo: WorldPoint | null): boolean {
  if (!counters.length || !((s.hunger < SERVING_THRESHOLD && s.gold >= MEAL_PRICE)
    || ((s.thirst < SERVING_THRESHOLD || s.happiness < HAPPINESS_THRESHOLD) && s.gold >= DRINK_PRICE))) return false
  const occupied = tavernReservations(sim)
  const physicalNeed = (s.hunger < SERVING_THRESHOLD && s.gold >= MEAL_PRICE)
    || (s.thirst < SERVING_THRESHOLD && s.gold >= DRINK_PRICE)
  const candidates = counters.flatMap(house => {
    const building = map.buildings.find(b => b.id === house.id)
    return building && (physicalNeed || building.buildType === "tavern") ? [building] : []
  })
  const ranked = servicePlans(map, s, candidates, (building, origin) => {
    const originTile = { x: worldToTileX(map, origin.x), z: worldToTileZ(map, origin.z) }
    const plan = tavernVisitPlan(map, building, originTile, occupied, origin)
    return plan && { ...plan, route: [...plan.route, plan.counter.point] }
  })
  for (const { plan } of ranked) {
    if (!s.employer && s.partyId === undefined && map.buildings.find(b => b.id === plan.buildingId)?.owner !== "independent") s.enclaveVisitPending = true
    s.tavernVisit = { plan, navigation: workerNavigationVersion(map), served: false, returnTo }
    occupied.update(s)
    s.walkFrom = { x: s.x, y: s.y, z: s.z }; s.walkT = 0; s.targetId = null
    s.offRoadRoute = plan.route
    s.activity = "toTavern"
    return true
  }
  return false
}

/** Reserve the furniture while walking there, resting, and leaving. */
function startSeatRest(sim: SimState, s: SimTraveler, map: GameMap, returnTo: WorldPoint | null): boolean {
  if (s.stamina > SEAT_REST_THRESHOLD || s.visitCooldown > 0 || (s.seatRestRetry ?? 0) > 0) return false
  s.seatRestRetry = 5
  const nearby = map.buildings.filter(b => ["tavern", "house", "shelter", "monk-shelter", "hall"].includes(b.buildType ?? "") &&
    Math.hypot(tileToWorldX(map, b.x) - s.x, tileToWorldZ(map, b.z) - s.z) < 6)
    .sort((a, b) => Math.hypot(tileToWorldX(map, a.x) - s.x, tileToWorldZ(map, a.z) - s.z)
      - Math.hypot(tileToWorldX(map, b.x) - s.x, tileToWorldZ(map, b.z) - s.z))
  if (!nearby.length) return false
  const occupied = tavernReservations(sim)
  for (const building of nearby) {
    const plan = seatRestPlan(map, building, s, occupied)
    if (!plan) continue
    s.tavernVisit = { plan, navigation: workerNavigationVersion(map), served: true, returnTo }
    occupied.update(s)
    s.walkFrom = { x: s.x, y: s.y, z: s.z }; s.walkT = 0; s.targetId = null
    s.offRoadRoute = plan.route
    s.activity = "toTavern"
    return true
  }
  return false
}

/** A single free serving per day, shared across every charity table. */
function startBreadTrip(sim: SimState, s: SimTraveler, map: GameMap, tables: readonly import("./map/types").BuildingDef[], back: WorldPoint): boolean {
  if (s.hunger >= ALMS_HUNGER_CAP || s.breadRetry || s.lastBreadDay === Math.floor(sim.time) || s.convoy || s.carrying > 0 || !tables.length) return false
  s.breadRetry = 5
  // Only someone actually on a bread trip holds the table; a stale visit left by
  // an interrupted errand, or the caller's own, never does.
  const reserved = new Set([...sim.travelers.values()].flatMap(other => other !== s && other.breadVisit
    && (other.activity === "toBread" || other.activity === "receivingBread" || other.activity === "fromBread") ? [other.breadVisit.tableId] : []))
  const nearby = tables.filter(b => !reserved.has(b.id) && almsStaffed(map, b.id))
  for (const { plan } of servicePlans(map, s, nearby, (table, origin) => breadVisitPlan(map, table, origin, back))) {
    if (s.activity === "toRelic" || s.activity === "fromRelic") plan.visit.resumeActivity = s.activity
    if (!s.employer && s.partyId === undefined && s.activity === "walking") s.enclaveVisitPending = true
    s.breadVisit = plan.visit; s.offRoadRoute = plan.route; s.walkT = 0; s.targetId = null
    s.activity = "toBread"
    return true
  }
  return false
}

function leaveBread(s: SimTraveler, map: GameMap): void {
  // If service closes mid-visit, retrace the walked part through real doors.
  const visit = s.breadVisit
  s.offRoadRoute = s.activity === "toBread" && visit && s.offRoadRoute
    ? [...visit.arrival.slice(0, visit.arrival.length - s.offRoadRoute.length).reverse(), visit.returnTo] : null
  if (visit) visit.buildings = map.buildings
  s.activity = "fromBread"
}

/** Thirsty pedestrians reserve one source; failed searches retry on a bounded timer. */
function startWaterTrip(sim: SimState, s: SimTraveler, map: GameMap,
  sources: readonly import("./map/types").BuildingDef[], back: WorldPoint): boolean {
  if (s.thirst >= WATER_SEEK_THRESHOLD || s.waterRetry || s.convoy || s.carrying > 0 || !sources.length) return false
  s.waterRetry = 5
  const reserved = new Set([...sim.travelers.values()].flatMap(other =>
    other.waterVisit && (other.activity !== "fromWater" || !other.waterVisit.exitCleared) ? [other.waterVisit.sourceId] : []))
  const nearby = sources.filter(b => !reserved.has(b.id))
  for (const { building: source, plan } of servicePlans(map, s, nearby, (source, origin) => waterVisitPlan(map, source, origin, back))) {
    if (s.activity === "toRelic" || s.activity === "fromRelic") plan.visit.resumeActivity = s.activity
    if (!s.employer && s.partyId === undefined && s.activity === "walking" && source.owner !== "independent") s.enclaveVisitPending = true
    s.waterVisit = plan.visit; s.offRoadRoute = plan.route; s.walkT = 0; s.targetId = null
    s.activity = "toWater"
    return true
  }
  return false
}

function refillWater(sim: SimState, s: SimTraveler): void {
  s.thirst = 100
  const party = s.partyId === undefined ? undefined : sim.parties.get(s.partyId)
  if (!party) return
  party.thirst = 100
  for (const id of party.members) {
    const member = sim.travelers.get(id)
    if (member) member.thirst = 100
  }
}

function leaveWater(s: SimTraveler) {
  // Retrace the clear strip before asking the ordinary router to return home.
  const visit = s.waterVisit
  if (visit && ["drinking", "drinkingLow"].includes(s.activity)) s.offRoadRoute = [...visit.approach].reverse()
  else if (visit && s.activity === "toWater" && s.offRoadRoute && s.offRoadRoute.length <= visit.approach.length) {
    // Already inside the reserved front strip: leave along its clear segments,
    // instead of asking the tile router to start inside a closed footprint.
    s.offRoadRoute = s.offRoadRoute.length === 1 ? [visit.approach[1], visit.approach[0]] : [visit.approach[0]]
  } else s.offRoadRoute = null
  s.activity = "fromWater"
}

/** Only player counters credit the settlement; independent towns keep their takings. */
function buyRefreshment(sim: SimState, s: SimTraveler, map: GameMap): void {
  const independent = map.buildings.find(b => b.id === s.tavernVisit?.plan.buildingId)?.owner === "independent"
  const take = (price: number) => {
    s.gold -= price
    if (!independent) sim.tradeGold += price
  }
  const socialDrink = !!s.tavernVisit?.plan.seat && s.happiness < HAPPINESS_THRESHOLD
  let purchased = false
  // When coin cannot cover both, answer the most urgent need first.
  const needs = s.thirst <= s.hunger ? ["thirst", "hunger"] as const : ["hunger", "thirst"] as const
  for (const need of needs) {
    const price = need === "thirst" ? DRINK_PRICE : MEAL_PRICE
    if (s[need] < SERVING_THRESHOLD && s.gold >= price) {
      take(price); s[need] = 100; purchased = true
      if (s.tavernVisit) s.tavernVisit[need === "hunger" ? "meal" : "drink"] = true
    }
  }
  if (!purchased && socialDrink && s.gold >= DRINK_PRICE) {
    take(DRINK_PRICE); s.thirst = 100
    if (s.tavernVisit) s.tavernVisit.drink = true
  }
}

/** A settler's own doorstep: where they wait for work between errands. */
function workplaceReturn(sim: SimState, s: SimTraveler, map: GameMap): WorldPoint | null {
  const workplace = sim.buildings.find(b => b.id === s.employer)
  if (!workplace) return null
  const entry = buildingEntry(workplace)
  return { x: tileToWorldX(map, entry.x), y: surfaceHeight(map, entry.x, entry.z), z: tileToWorldZ(map, entry.z) }
}

/** Rest and meals return settlers to work and passing travelers to their journey. */
function finishErrand(s: SimTraveler): void {
  s.walkFrom = null
  s.offRoadRoute = null
  s.diversionCheck = undefined
  s.activity = s.employer || s.home ? "idle" : "walking"
  if (s.employer || s.home) s.timer = GAME_HOUR_SECONDS
}

function finishWaterTrip(s: SimTraveler): void {
  const resume = s.waterVisit?.resumeActivity
  s.waterVisit = undefined
  s.waterRetry = 5
  finishErrand(s)
  if (resume) s.activity = resume
}

/** Head back out of the door to the road, or to the work they left. */
function leaveTavern(s: SimTraveler, map: GameMap, back: WorldPoint): void {
  const fine = tavernWalkingRoute(map, s, back)
  const route = fine !== undefined ? fine : settlementRoute(map, map.buildings, { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) },
    { x: worldToTileX(map, back.x), z: worldToTileZ(map, back.z) }, false, true)
  if (!route) {
    // Try again next step; after a bounded number of failures leave anyway and
    // let the walk back step out of whatever was built around them.
    s.offRoadFailures = (s.offRoadFailures ?? 0) + 1
    if (!strandedOffRoad(s)) return
  } else if (fine !== undefined) s.offRoadRoute = fine
  else routeWalk(s, map, route, back)
  s.activity = "fromTavern"
}

function startWorkRoute(s: SimTraveler, route: TilePos[], activity: Activity): void {
  s.workRoute = route
  s.workProgress = 0
  s.activity = activity
}

function stepWorkRoute(s: SimTraveler, map: GameMap, speed: number, dt: number): boolean {
  const route = s.workRoute!
  s.workProgress = Math.min(route.length - 1, s.workProgress + speed * dt)
  const at = routeWorldPoint(map, route, s.workProgress)
  if (s.workTarget) {
    const last = route.length - 1
    const inbound = s.activity === "toWork"
    if (inbound && s.workProgress >= Math.max(0, last - 1) || s.activity === "hauling" && s.workProgress <= 1) {
      const a = inbound ? routeWorldPoint(map, route, Math.max(0, last - 1)) : s.workTarget
      const b = inbound ? s.workTarget : routeWorldPoint(map, route, Math.min(1, last))
      const blend = last === 0 ? 1 : inbound ? s.workProgress - (last - 1) : s.workProgress
      at.x = a.x + (b.x - a.x) * blend
      at.y = a.y + (b.y - a.y) * blend
      at.z = a.z + (b.z - a.z) * blend
    }
  }
  s.x = at.x
  s.y = at.y
  s.z = at.z
  return s.workProgress >= route.length - 1
}

function chooseTree(sim: SimState, s: SimTraveler, map: GameMap): boolean {
  const camp = sim.buildings.find((b) => b.id === s.employer)
  if (!camp) return false
  const centre = buildingCentre(map, camp)
  const reserved = new Set(Array.from(sim.travelers.values()).map((w) => w.tree))
  const candidates = sim.trees.map((tree, index) => ({ tree, index }))
    .filter(({ tree, index }) => !tree.walking && (sim.treeResources.get(index)?.remainingWood ?? 1) > 0 && !reserved.has(index) &&
      Math.hypot(tree.x - centre.x, tree.z - centre.z) <= BUILDING_KINDS[camp.kind].workRadius)
    .sort((a, b) => Number(sim.felled.has(b.index)) - Number(sim.felled.has(a.index)) ||
      Math.hypot(a.tree.x - s.x, a.tree.z - s.z) - Math.hypot(b.tree.x - s.x, b.tree.z - s.z))
  const start = { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }
  for (const { tree, index } of candidates) {
    const route = settlementRoute(map, [...map.buildings, ...sim.buildings], start,
      { x: worldToTileX(map, tree.x), z: worldToTileZ(map, tree.z) }, true)
    if (!route) continue
    s.tree = index
    // Approach from the route's last step, leaving room for the waist-height axe stroke.
    const approach = routeWorldPoint(map, route, Math.max(0, route.length - 2))
    const dx = approach.x - tree.x, dz = approach.z - tree.z
    const distance = Math.hypot(dx, dz)
    const radius = TREE_SPECIES[tree.species].trunk.radius
    const standOff = (tree.shape?.trunkRadius ?? (radius.min + radius.max) / 2) * (tree.scale ?? 1) + 0.31
    s.workTarget = {
      x: tree.x + (distance > 1e-6 ? dx / distance : 0) * standOff,
      y: tree.y,
      z: tree.z + (distance > 1e-6 ? dz / distance : 1) * standOff,
    }
    if (!sim.treeResources.has(index)) sim.treeResources.set(index, treeResource(tree, index, map.seed))
    startWorkRoute(s, route, "toWork")
    return true
  }
  return false
}

function finishVisit(sim: SimState, s: SimTraveler, map: GameMap): void {
  const exit = shrineExitPlan(map, s.shrineRoute?.at(-1) ?? { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }, s.shrineRoute ?? map.site!.branch)
  if (!exit) return
  s.hoursSinceChurch = 0
  s.visits++
  sim.visits++
  s.piety = Math.min(100, s.piety + 4 + sim.relic.sanctity / 25)
  s.happiness = Math.min(100, s.happiness + RELIC_HAPPINESS_GAIN)
  s.shrineRoute = exit.route
  s.branchProgress = exit.route.length - 1
  s.offeringProgress = exit.offeringProgress
  s.activity = "fromRelic"
}

function settleAfterVisit(sim: SimState, s: SimTraveler, t: Traveler, map: GameMap): void {
  // Nuns retain their religious calling instead of taking settlement jobs.
  if (t.type.id === "nun") return
  if (t.type.id === "friar") {
    const bed = vacantMonkBed(map, sim.joinedMonks.values())
    if (bed && nextRoll(s) < MONK_JOIN_CHANCE) {
      sim.joinedMonks.set(t.id, {
        id: MONK_COUNT + t.id, name: t.name, duty: "Brother of the enclave",
        complexion: travelerAppearance(map.seed ?? 0, t.id).complexion,
        attributes: { age: t.attributes.age, piety: s.piety, happiness: s.happiness, skills: [...t.attributes.skills] },
        home: bed.home, bedSlot: bed.slot,
        arrival: { x: s.x, y: s.y, z: s.z, stamina: s.stamina },
      })
      s.shrineSeat = undefined
      s.moveSpeed = 0
      sim.travelers.delete(t.id)
      return
    }
    return
  }
  const home = s.home ?? findHome(sim, s, map)
  const job = s.shrineParking || !home ? undefined : findJob(sim, s, map)
  // Someone out of work has every reason to stay: the place is open, the bed is
  // free and they are already standing in the enclave. A traveler who holds a
  // trade elsewhere rarely gives it up.
  if (job && nextRoll(s) < (s.jobless ? sim.balance.rules.joblessHireChance : sim.balance.rules.employedHireChance)) {
    const route = settlementRoute(map, [...map.buildings, ...sim.buildings],
      { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) },
      buildingEntry(job.building), false, true, s.shrineSeat)
    if (route) {
      s.employer = job.building.id
      s.jobSlot = job.slot
      s.shrineSeat = undefined
      s.jobless = false
      s.home = home
      startWorkRoute(s, route, "hauling")
      return
    }
  }
}

/** Formation places within this much of their target count as taken. */
const FORMATION_TOLERANCE = .05
/** A formed company beyond the focus refreshes its followers' positions this often, in steps. */
const FAR_POSITION_STEPS = 4
/** Bound each person's camp or seat route; a stranded companion keeps the company on the road. */
const PARTY_ROUTE_LIMIT = 1500
/** Seconds between attempts to find room for a waiting company. */
const GATHERING_RETRY = 3
const gatheringBuildings = new WeakMap<TravelParty, GameMap["buildings"]>()

/** Keep one meeting place for the whole stop, including companions still on
 * errands. Public yards are preferred; open ground is always a fallback. */
function gatheringGround(sim: SimState, map: GameMap, party: TravelParty, head: SimTraveler, scale: number,
  reservations: RoadsideReservations): WorldPoint[] {
  if (party.gathering?.spots.some(spot => !reservations.occupied(spot, -1))) return party.gathering.spots
  const road = map.road!
  const near = party.stage === "visiting" && map.site ? map.site.junction : Math.floor(party.progress)
  const junction = road[near]
  if (!junction) return []
  const length = road.length - 1
  const before = road[((near - party.direction) % length + length) % length] ?? junction
  const along = { x: Math.sign(junction.x - before.x), z: Math.sign(junction.z - before.z) }
  const first = party.stage === "visiting" ? map.site?.branch[1] : undefined
  const aside = first ? { x: Math.sign(first.x - junction.x), z: Math.sign(first.z - junction.z) }
    : { x: -along.z, z: along.x }
  const rng = makeRng(deriveSeed(party.id ^ 0x47415448, party.decisions))
  const cart = party.transport, parking = cart?.parking
  const fallback = parking?.parked.hitch ?? { x: tileToWorldX(map, junction.x) + (aside.x - along.x) * 1.5 + (rng() - .5) * .8,
    z: tileToWorldZ(map, junction.z) + (aside.z - along.z) * 1.5 + (rng() - .5) * .8 }
  const blocked = new Set<number>()
  if (parking) for (const p of currentStanding(sim, map)?.lane ?? []) blocked.add(p.z * map.width + p.x)
  const wagons = [...parkingContext(sim, head, scale, false, fallback).obstacles ?? []]
  if (parking && cart) wagons.push(...convoyBounds(parking.parked, cart.animal, scale))
  const trees = treeSpatialIndex(sim.trees)
  const remaining = party.members.filter(id => !sim.travelers.get(id)?.partyGathering).length
  const extra = findGatheringPlace(map, head, party.gathering?.spots[0] ?? fallback, Math.max(1, remaining), point =>
    blocked.has(worldToTileZ(map, point.z) * map.width + worldToTileX(map, point.x))
      || (parking && Math.hypot(point.x - fallback.x, point.z - fallback.z) > 3.5)
      || reservations.occupied(point, -1) || !!trees.firstWithin(point.x, point.z, .8, (_, index) => !sim.felled.has(index))
      || wagons.some(box => Math.hypot(box.x - point.x, box.z - point.z) < Math.max(box.halfWidth, box.halfLength) + .5))
  if (extra) {
    if (party.gathering) party.gathering.spots.push(...extra.spots)
    else party.gathering = extra
  }
  return party.gathering?.spots ?? []
}

/** Take the nearest free place on the ground that can be walked to, and set out for it. */
function joinGathering(s: SimTraveler, map: GameMap, ground: readonly WorldPoint[], reservations: RoadsideReservations, parking?: ShrineParking): boolean {
  const start = { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }
  // Use the wagon's validated approach corridor, joining at the nearest point
  // and leaving it beside the bay. Connect its tile centres with pedestrian
  // navigation so bends, walls and terrain obey the same rules as other walks.
  const corridor: TilePos[] = []
  for (const p of parking?.entry ?? []) {
    const tile = { x: worldToTileX(map, p.x), z: worldToTileZ(map, p.z) }, last = corridor.at(-1)
    if (!last || tile.x !== last.x || tile.z !== last.z) corridor.push(tile)
  }
  const nearest = (point: TilePos) => corridor.reduce((best, p, i) =>
    Math.hypot(p.x - point.x, p.z - point.z) < Math.hypot(corridor[best].x - point.x, corridor[best].z - point.z) ? i : best, 0)
  for (const spot of ground) {
    if (reservations.occupied(spot, s.id)) continue
    const goal = { x: worldToTileX(map, spot.x), z: worldToTileZ(map, spot.z) }
    const via = corridor.length ? corridor.slice(nearest(start), nearest(goal) + 1) : []
    const route: TilePos[] = [start]
    let reachable = true
    for (const next of [...via, goal]) {
      const leg = settlementRoute(map, map.buildings, route.at(-1)!, next, false, false, undefined, GATHERING_ROUTE_LIMIT)
      if (!leg) { reachable = false; break }
      route.push(...leg.slice(1))
    }
    if (!reachable) continue
    routeWalk(s, map, route, spot)
    s.partyGathering = { spot, arrived: false, waited: 0 }
    reservations.update(s)
    return true
  }
  return false
}

/** Walk the rest of the way to the place; someone back from the relic before
 * reaching it plans the remainder from where they stand. */
function stepGathering(s: SimTraveler, map: GameMap, speed: number, dt: number): void {
  const gathering = s.partyGathering!
  if (gathering.arrived) { gathering.waited = (gathering.waited ?? 0) + dt; return }
  if (!s.offRoadRoute?.length) {
    const route = settlementRoute(map, map.buildings, { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) },
      { x: worldToTileX(map, gathering.spot.x), z: worldToTileZ(map, gathering.spot.z) }, false, false, undefined, PARTY_ROUTE_LIMIT)
    if (!route) { s.partyGathering = undefined; return }
    routeWalk(s, map, route, gathering.spot)
  }
  if (stepOffRoadWalk(s, gathering.spot, speed, dt, map)) { gathering.arrived = true; s.offRoadRoute = null; s.walkFrom = null }
}

/** The road position nearest a point, to half a tile, searched around `near`. */
function nearestRoadProgress(map: GameMap, point: { x: number; z: number }, near: number): number {
  const length = map.road!.length - 1
  const wrap = (p: number) => ((p % length) + length) % length
  let best = near, bestDistance = Infinity
  for (let i = -30; i <= 30; i++) for (const half of [0, .5]) {
    const progress = wrap(near + i + half)
    const at = roadWorldPoint(map, progress, 0)
    const distance = (at.x - point.x) ** 2 + (at.z - point.z) ** 2
    if (distance < bestDistance) { bestDistance = distance; best = progress }
  }
  return best
}

/** Leave the gathering for the road beside it, ready to fall into formation.
 * True once they stand on the road; someone who never left it is there already. */
function leaveGathering(s: SimTraveler, map: GameMap, speed: number, dt: number, near: number): boolean {
  const gathering = s.partyGathering
  if (!gathering) return true
  if (!gathering.back) {
    gathering.retry = Math.max(0, (gathering.retry ?? 0) - dt)
    if (gathering.retry > 0) return false
    const progress = nearestRoadProgress(map, s, near)
    const lane = s.direction * s.laneOffset
    const point = roadWorldPoint(map, progress, lane)
    const start = { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }, goal = { x: worldToTileX(map, point.x), z: worldToTileZ(map, point.z) }
    const route = settlementRoute(map, map.buildings, start, goal, false, false, undefined, PARTY_ROUTE_LIMIT)
      ?? footprintEscapeRoute(map, start, goal, PARTY_ROUTE_LIMIT)
    if (!route) {
      // Boxed in: after a bounded number of tries take the place on the road
      // instead of holding the whole company here.
      s.offRoadFailures = (s.offRoadFailures ?? 0) + 1
      if (!strandedOffRoad(s)) { gathering.retry = GATHERING_RETRY; return false }
      s.progress = progress
      s.lane = s.direction * s.laneOffset
      s.partyGathering = undefined
      return true
    }
    if (s.offRoadFailures) s.offRoadFailures = 0
    routeWalk(s, map, route, point)
    gathering.back = { point, progress }
    gathering.arrived = false
  }
  if (!stepOffRoadWalk(s, gathering.back.point, speed, dt, map)) return false
  s.progress = gathering.back.progress
  s.lane = s.direction * s.laneOffset
  s.offRoadRoute = null; s.walkFrom = null; s.partyGathering = undefined
  return true
}

// Identities keyed by ID, reused across steps while the cast is unchanged.
const identityIndexes = new WeakMap<readonly Traveler[], Map<number, Traveler>>()
const syncedCasts = new WeakSet<readonly Traveler[]>()
function travelerIdentities(travelers: readonly Traveler[]): Map<number, Traveler> {
  let index = identityIndexes.get(travelers)
  if (!index) { index = new Map(travelers.map(t => [t.id, t])); identityIndexes.set(travelers, index) }
  return index
}

/** Road progress to a world point on the company's shared path: the road lane, or
 * the shared detour while the road ahead is covered by a footprint. */
function partyPathPoint(map: GameMap, party: TravelParty, progress: number, lane: number, length: number): WorldPoint {
  const cut = party.diversion
  if (cut) {
    const span = party.direction * (cut.end - cut.start)
    const t = span > 0 ? party.direction * partyRoadDelta(progress, cut.start, length) / span : -1
    if (t >= 0 && t <= 1) {
      const at = routePoint(diversionPoints(cut), t * cut.length)
      return { x: at.x, y: walkingSurface(map, at.x, at.z).height, z: at.z }
    }
  }
  return roadWorldPoint(map, progress, lane)
}

/** Collapse before narrow river crossings; expand once the tail has cleared. */
function bridgeInColumn(map: GameMap, head: number, direction: 1 | -1, span: number, length: number): boolean {
  for (let d = -Math.ceil(span) - 2; d <= 5; d++) {
    const p = map.road![Math.round(((head + direction * d) % length + length) % length)]
    if (p && (tileAt(map, p.x, p.z) === "bridge" || tileAt(map, p.x, p.z) === "ford")) return true
  }
  return false
}

/** The slowest walker or animal sets the pace; riders rest. Members are re-read a
 * few times per game second; the eased company speed hides the steps. */
function companyPace(party: TravelParty, members: readonly SimTraveler[], naturalSpeed: (s: SimTraveler) => number, scale: number, seconds = -Infinity): number {
  if (seconds - party.paceAt < .25) return party.pace
  let pace = Infinity
  for (const s of members) if (!s.partyRiding) pace = Math.min(pace, naturalSpeed(s))
  if (party.transport) pace = Math.min(pace, animalWalkSpeed(party.transport.animal, scale))
  for (const pack of party.packs ?? []) pace = Math.min(pace, animalWalkSpeed(pack.kind, scale))
  party.pace = Number.isFinite(pace) ? pace * .85 : 0
  party.paceAt = seconds
  return party.pace
}

/** Shared decisions and shared movement run before the personal update. A company
 * has one path and one pace: only the head's road progress moves, and every
 * walker, rider, wagon and pack animal takes its place from it. Visits,
 * boarding and regrouping after a stop still walk each person through the
 * existing individual systems, with bounded route planning. */
function stepTravelParties(sim: SimState, travelers: Traveler[], map: GameMap, dt: number,
  counters: ReturnType<typeof openCounters>, naturalSpeed: (s: SimTraveler) => number, characterScale: number, movement: MovementTuning) {
  // The game adds its cast to an empty simulation and restores saves after
  // creation, so companies are formed once per cast here, not only in createSim.
  if (!syncedCasts.has(travelers)) { syncedCasts.add(travelers); syncTravelParties(sim.parties, travelers, sim.travelers) }
  pruneTravelParties(sim.parties, sim.travelers, sim.joinedMonks)
  if (dt <= 0) return
  const identities = travelerIdentities(travelers)
  const length = map.road!.length - 1
  const seconds = sim.time * GAME_DAY_SECONDS
  const wrap = (p: number) => ((p % length) + length) % length
  // Standing on the road for the company this step: no personal errands, no movement.
  const hold = (s: SimTraveler) => { s.partyWaiting = true; s.partyCarried = true; s.partySpeed = 0 }
  // Vendors at their stalls, read once and only when a camping company is hungry.
  let vending: SimTraveler[] | undefined
  // Standing room already taken beside the road, read once and only when a company needs places.
  let reservations: RoadsideReservations | undefined
  const gatherMembers = (party: TravelParty, members: SimTraveler[], leaving = false, allowed = true, busy?: ReadonlySet<number>) => {
    if (gatheringBuildings.get(party) !== map.buildings) {
      gatheringBuildings.set(party, map.buildings)
      const displaced = !leaving && party.gathering && !gatheringPlaceOpen(map, party.gathering)
      if (displaced) { party.gathering = undefined; party.gatherRetry = 0 }
      for (const s of members) if (s.partyGathering && !busy?.has(s.id)) {
        // Personal errands own their own routes. Only replan the company walk.
        if (s.activity === "walking") { s.offRoadRoute = null; s.walkFrom = null }
        s.partyGathering.back = undefined; s.partyGathering.retry = 0
        if (displaced) s.partyGathering = undefined
      }
    }
    party.gatherRetry = Math.max(0, (party.gatherRetry ?? 0) - dt)
    let ground: WorldPoint[] | undefined, returned = true
    for (const s of members) {
      if (busy?.has(s.id)) continue
      if (s.activity !== "walking" || s.track || s.roadShortcut) {
        if (s.partyGathering) {
          s.partyGathering.arrived = false; s.partyGathering.waited = 0; s.partyGathering.heading = undefined
          s.partyGathering.back = undefined
        }
        continue
      }
      hold(s)
      if (leaving) {
        if (!leaveGathering(s, map, naturalSpeed(s), dt, party.progress)) returned = false
        continue
      }
      if (s.partyRiding || s.partyBoarding || !allowed) continue
      if (!s.partyGathering) {
        if (party.gatherRetry > 0) continue
        reservations ??= new RoadsideReservations(sim.travelers.values())
        ground ??= gatheringGround(sim, map, party, s, characterScale, reservations)
        if (!joinGathering(s, map, ground, reservations, party.transport?.parking)) continue
      }
      stepGathering(s, map, naturalSpeed(s), dt)
    }
    if (ground) party.gatherRetry = GATHERING_RETRY
    // Keep places for companions still on errands, so a second company cannot
    // fill their meeting place before they return. Their current routes continue.
    if (!leaving && ground?.length) for (const s of members) {
      if (s.partyGathering || s.activity === "walking" || s.partyRiding || busy?.has(s.id)) continue
      const spot = ground.find(point => !reservations!.occupied(point, s.id))
      if (spot) { s.partyGathering = { spot, arrived: false, waited: 0 }; reservations!.update(s) }
    }
    const entrance = party.stage === "visiting" && map.site
      ? { x: tileToWorldX(map, map.site.door.x), z: tileToWorldZ(map, map.site.door.z) }
      : members.find(s => s.activity !== "walking") ?? roadWorldPoint(map, party.progress, 0)
    for (const s of members) if (s.partyGathering) s.partyGathering.heading = gatheringHeading(s, members, entrance)
    if (leaving && returned) { party.gathering = undefined; party.gatherRetry = 0 }
    return returned
  }
  for (const party of sim.parties.values()) {
    const members: SimTraveler[] = []
    for (const id of party.members) { const s = sim.travelers.get(id); if (s) members.push(s) }
    if (!members.length) continue
    party.cooldown = Math.max(0, party.cooldown - dt)
    party.retry = Math.max(0, party.retry - dt)
    party.elapsed += dt
    party.carried = 0
    for (const s of members) { s.partyCarried = false; s.partyWaiting = false; s.partySpeed = 0 }
    sharePartyNeeds(party, members, sim.balance.rules.hungerDecay, sim.balance.rules.thirstDecay, 1, dt / GAME_HOUR_SECONDS)
    if (!party.transportInitialized) {
      ensurePartyTransport(party, members, map, characterScale)
      // A wagon or pack animal changes everyone's place; walk into the new formation.
      if (party.transport || party.packs?.length) party.formed = false
    }
    // Pack animals on their way to or from the standing hold the whole company:
    // their handlers walk the lead, everyone else gathers clear of the road.
    if (party.packs?.some(p => p.phase === "parking" || p.phase === "leaving")) {
      for (const s of members) hold(s)
      const handlers = new Set(party.packs.filter(p => p.phase === "parking" || p.phase === "leaving").map(p => p.handler))
      gatherMembers(party, members, false, true, handlers)
      party.reason = party.packs.some(p => p.phase === "leaving") ? "Leading the animals back to the road" : "Leading the animals to the standing"
      party.elapsed = 0
      // Led animals wear the ground like a rider's horse: a path to the standing emerges from use.
      const wore = (from: { x: number; z: number }, to: { x: number; z: number }) => recordWalkingPath(sim.footpaths, map, from, to, HEAVY_PATH_WEAR)
      if (stepPackParking(party, sim.travelers, map, characterScale, dt, wore) && party.packs.every(p => !p.phase) && (!party.transport || party.transport.phase === "road")) {
        regroupParty(party, members, length, seconds, characterScale)
      }
      continue
    }
    const cart = party.transport
    if (cart) {
      cart.distance = cart.animalDistance = 0
      cart.retry = Math.max(0, cart.retry - dt)
      cart.recoveryRetry = Math.max(0, (cart.recoveryRetry ?? 0) - dt)
      if (cart.recovery && !cart.recoveryRetry && dt > 0) {
        cart.recoveryRetry = 3
        const context = parkingContext(sim, members[0], characterScale, true)
        const recovery = recoverCart(map, cart.pose, cart.progress, party.direction, cart.animal, characterScale, context)
        if (recovery) {
          cart.pose = recovery.pose; cart.progress = recovery.progress; cart.phase = "road"
          cart.parking = undefined; cart.intent = undefined; cart.recovery = false
          party.progress = recovery.progress; party.diversion = recovery.route; party.formed = false
        }
      }
      if (cart.phase === "road" && !party.diversion && dt > 0) {
        const check = Math.floor(cart.progress) * 2 + (party.direction === 1 ? 1 : 0)
        if (cart.diversionCheck !== check || cart.diversionBuildings !== map.buildings) {
          cart.diversionCheck = check; cart.diversionBuildings = map.buildings
          party.diversion = cartRoadDiversion(map, cart.pose, cart.progress, party.direction, cart.animal, characterScale,
            () => parkingContext(sim, members[0], characterScale)) ?? undefined
        }
      }
      if (cart.seats.some(id => !party.members.includes(id))) cart.seats = cart.seats.filter(id => party.members.includes(id))
      if (!cart.seats.length) cart.seats = [members[0].id]
      if (cart.phase === "parking" || cart.phase === "leaving") {
        const parking = cart.phase === "parking"
        for (const s of members) hold(s)
        const done = movePartyCart(party, map, characterScale, companyPace(party, members, naturalSpeed, characterScale), dt)
        seatParty(party, members, characterScale)
        if (parking) gatherMembers(party, members, false, true, new Set(cart.seats))
        if (done && parking) for (const s of members) s.partyRiding = false
        if (done && !parking) regroupParty(party, members, length, seconds, characterScale)
        continue
      }
      if (cart.phase === "parked" && cart.intent) {
        party.stage = "visiting"; party.elapsed = 0; party.retry = 0
        party.visitPending = [...party.members]; party.visitStarted = []; cart.intent = undefined
      }
      if ((cart.phase === "parked" && !cart.intent && party.stage === "traveling") || cart.phase === "boarding") {
        if (cart.phase === "parked" && party.retry <= 0) {
          party.retry = 4
          const plans = cart.seats.map((id, seat) => {
            const s = sim.travelers.get(id)!, target = seatPoint(seat, cart.pose, characterScale)
            const route = settlementRoute(map, map.buildings, { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) },
              { x: worldToTileX(map, target.x), z: worldToTileZ(map, target.z) }, false, false, undefined, PARTY_ROUTE_LIMIT)
            return { s, target: { ...target, y: walkingSurface(map, target.x, target.z).height }, route }
          })
          if (plans.every(p => p.route)) {
            for (const p of plans) { routeWalk(p.s, map, p.route!, p.target); p.s.partyBoarding = true }
            cart.phase = "boarding"
          }
        }
        for (const s of members) hold(s)
        // The visit already walked companions back to the road. Keep them
        // there while riders board, rather than sending them back to the bay.
        if (cart.phase === "boarding") {
          for (const [seat, id] of cart.seats.entries()) {
            const s = sim.travelers.get(id)!
            if (!s.partyBoarding) continue
            const target = seatPoint(seat, cart.pose, characterScale)
            if (stepOffRoadWalk(s, { ...target, y: walkingSurface(map, target.x, target.z).height }, naturalSpeed(s), dt, map)) {
              s.partyBoarding = false; s.partyRiding = true; s.offRoadRoute = null; s.walkFrom = null
            }
          }
          seatParty(party, members, characterScale)
          if (cart.seats.every(id => sim.travelers.get(id)!.partyRiding)) { cart.phase = "leaving"; cart.parking!.distance = 0 }
        }
        party.reason = "Waiting for companions to board"
        continue
      }
    }
    if (party.stage === "visiting") {
      if (party.visitPending.some(id => !party.members.includes(id))) party.visitPending = party.visitPending.filter(id => party.members.includes(id))
      // Reserve the whole company in one pass, then wait for everyone at the relic.
      if (party.retry <= 0 && party.visitPending.length) {
        party.retry = 2
        for (const id of [...party.visitPending]) {
          const s = sim.travelers.get(id)!
          if (tryRoadVisit(sim, s, identities.get(id)!, map, counters, s.direction, s.progress, characterScale,
            { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }, true)) {
            party.visitPending = party.visitPending.filter(other => other !== id)
            party.visitStarted.push(id)
            party.elapsed = 0
            // Their place on the grass stays theirs; anyone still walking to it finishes the walk after the relic.
            if (s.partyGathering) {
              s.partyGathering.arrived = false; s.partyGathering.waited = 0; s.partyGathering.heading = undefined
              s.offRoadRoute = null; s.walkFrom = null
            }
          }
        }
      }
      // Members in the line, at the relic or fetching water on the way are on
      // their errand, not waiting: the line moves as the keeper shows the relic.
      // Only companions who could not get a place count as waiting.
      if (members.some(s => ["toRelic", "visiting", "offering", "fromRelic", "toWater", "drinking", "drinkingLow", "fromWater", "toBread", "receivingBread", "fromBread"].includes(s.activity))) party.elapsed = 0
      // A closed or saturated enclave cannot keep unadmitted companions forever.
      if (party.elapsed > 120) party.visitPending = []
      const done = !party.visitPending.length && members.every(s => s.activity === "walking")
      const returned = gatherMembers(party, members, done, !!map.site)
      if (done && returned) {
        for (const s of members) {
          if (s.home || s.employer || s.partyVisitAborted || !party.visitStarted.includes(s.id)) continue
          const t = identities.get(s.id)!
          settleAfterVisit(sim, s, t, map)
        }
        // Recruitment removes each new resident from the departing company.
        syncTravelParties(sim.parties, travelers, sim.travelers)
        if (!sim.parties.has(party.id)) continue
        // Rebuild from the live roster: anyone who settled or joined the enclave is gone.
        const remaining: SimTraveler[] = []
        for (const id of party.members) { const s = sim.travelers.get(id); if (s) remaining.push(s) }
        party.stage = "traveling"; party.cooldown = 45; party.elapsed = 0
        party.reason = "Regrouping after the visit"
        for (const s of remaining) { s.visitCooldown = 45; s.partyWaiting = false }
        // The handlers fetch the animals from the standing before the column forms again.
        let leaving = false
        for (const pack of party.packs ?? []) if (pack.phase === "parked" && pack.parking) {
          pack.phase = "leaving"; pack.parking.walking = false; pack.parking.distance = 0; leaving = true
        }
        if (!leaving) regroupParty(party, remaining, length, seconds, characterScale)
        continue
      } else {
        party.reason = done ? "Walking back to the road" : party.visitPending.length ? "Waiting for room at the enclave" : "Waiting for companions to finish visiting"
        continue
      }
    }
    if (party.waterCarrier !== undefined) {
      const carrier = sim.travelers.get(party.waterCarrier)
      if (carrier && carrier.activity !== "walking") {
        gatherMembers(party, members)
        party.reason = "Refilling the company’s water"
        continue
      }
      if (carrier && carrier.thirst > party.thirst) {
        party.thirst = carrier.thirst
        for (const s of members) s.thirst = party.thirst
      }
      party.waterCarrier = undefined
      regroupParty(party, members, length, seconds, characterScale)
    }
    party.waterRetry = Math.max(0, (party.waterRetry ?? 0) - dt)
    if (party.thirst < WATER_SEEK_THRESHOLD && !party.waterRetry && members.every(s => s.activity === "walking")) {
      party.waterRetry = 5
      const carrier = members.find(s => !s.partyRiding)
      const sources = map.buildings.filter(isWaterSource)
      if (carrier && (startWaterTrip(sim, carrier, map, sources, { x: carrier.x, y: carrier.y, z: carrier.z }) || startNaturalWaterTrip(carrier, map))) {
        party.waterCarrier = carrier.id
        gatherMembers(party, members)
        party.reason = "Refilling the company’s water"
        continue
      }
    }
    const onRoad = members.every(s => s.partyRiding || (s.activity === "walking" && !s.roadShortcut && !s.track))
    if (!onRoad) {
      // A companion is on an errand; share the same gathering behavior as a shrine visit.
      gatherMembers(party, members)
      party.reason = "Regrouping with companions"
      continue
    }
    if (party.gathering || members.some(s => s.partyGathering)) {
      party.reason = "Walking back to the road"
      if (gatherMembers(party, members, true)) regroupParty(party, members, length, seconds, characterScale)
      continue
    }
    const head = members[0]
    const ahead = map.site ? party.direction * partyRoadDelta(map.site.junction, party.progress, length) : Infinity
    if (party.formed && party.cooldown <= 0 && ahead >= 0 && ahead <= 7) {
      party.cooldown = 45; party.decisions++
      const renown = sim.shrineRenown + sim.visits * sim.balance.rules.visitRenown
      const shrineCounters = counters.filter(b => b.owner !== "independent")
      const faithDraw = shrineFaithDraw(map, sim.balance)
      const chance = members.reduce((sum, s) => sum + visitChance({ ...identities.get(s.id)!.attributes,
        piety: s.piety, hunger: shrineCounters.length ? s.hunger : 100, thirst: s.thirst, stamina: s.stamina },
        sim.relic, renown, sim.balance, 0, identities.get(s.id)!.type.id, faithDraw), 0) / members.length
      const rng = makeRng(deriveSeed(sim.seed ^ party.id, 0x56495349 + party.decisions))
      const persuaded = chance + (1 - chance) * roadsideEvangelism(map)
      if (rng() < persuaded) {
        if (cart && cart.phase === "road") {
          const occupied = [...sim.parties.values()].filter(p => p.id !== party.id && p.transport).map(p => p.transport!.pose)
          const driver = members.find(s => s.id === cart.seats[0]) ?? head
          // Companions walking behind the wagon are not obstacles to its own parking.
          const context = parkingContext(sim, driver, characterScale), standing = currentStanding(sim, map)
          const yard = standing ? parkingContext(sim, driver, characterScale, false, standingCentre(map, standing)) : context
          for (const c of [context, yard]) c.people = c.people?.filter(person => !party.members.includes((person as { id?: number }).id ?? -1))
          if (!parkParty(party, map, characterScale, context, occupied, "visit", standing, yard)) party.cooldown = 8
          for (const s of members) hold(s)
          continue
        }
        // The pack animals are led to the standing first; a company that can
        // find no stand for them keeps to the road, as a wagon does.
        if (party.packs?.length) {
          const occupied = [...sim.travelers.values()].flatMap(other => other.shrineParking ? [other.shrineParking.parked] : [])
          const context = parkingContext(sim, head, characterScale), standing = currentStanding(sim, map)
          const yard = standing ? parkingContext(sim, head, characterScale, false, standingCentre(map, standing)) : context
          for (const c of [context, yard]) c.people = c.people?.filter(person => !party.members.includes((person as { id?: number }).id ?? -1))
          if (!parkPartyPacks(party, map, characterScale, context, occupied, standing, yard)) { party.cooldown = 8; for (const s of members) hold(s); continue }
        }
        party.stage = "visiting"; party.elapsed = 0; party.retry = 0
        party.visitPending = [...party.members]; party.visitStarted = []
        party.reason = "Visiting the enclave together"
        for (const s of members) hold(s)
        continue
      }
    }
    // --- Shared movement: the head advances, everyone else derives from it. ---
    // Riders take no place in the column; the wagon's driver stands for its head.
    const column = cart ? [members.find(s => s.id === cart.seats[0]) ?? head, ...members.filter(s => !s.partyRiding && s.id !== cart.seats[0])] : members
    const slots = cachedFormation(party, column.map(s => s.id), length, seconds, characterScale)
    const span = slots[slots.length - 1].behind
    // After a stop the head waits while anyone is behind their place, then
    // advances past those standing ahead of theirs, until everyone is in formation.
    let lagging = false, passing = false
    if (!party.formed) {
      for (let i = 0; i < column.length; i++) {
        if (column[i].partyRiding) continue
        const gap = party.direction * partyRoadDelta(wrap(party.progress - party.direction * slots[i].behind), column[i].progress, length)
        if (gap > FORMATION_TOLERANCE) lagging = true
        else if (gap < -FORMATION_TOLERANCE) passing = true
      }
      if (!lagging && !passing) party.formed = true
    }
    const tail = column[column.length - 1]
    const paused = nearProcession(sim.procession, head, false) || nearProcession(sim.procession, tail, false)
    const fordPoint = roadWorldPoint(map, party.progress, 0)
    const target = paused || lagging ? 0 : companyPace(party, members, naturalSpeed, characterScale, seconds) * fordSpeedAt(map, fordPoint.x, fordPoint.z)
    party.speed = easeSpeed(party.speed, target, dt, movement.acceleration)
    if (party.speed < 1e-6) party.speed = 0
    let blocked = false
    const headBefore = cart ? cart.progress : party.progress
    if (cart) {
      if (party.speed > 0 && !movePartyCart(party, map, characterScale, party.speed, dt)) { blocked = true; party.speed = 0 }
      party.progress = cart.progress
    } else party.progress = wrap(party.progress + party.direction * party.speed * dt)
    // The head walking off the map takes the whole company with it.
    if (Math.abs(party.progress - headBefore) > length / 2 && members.every(s => canLeaveMap(sim, s))) { leaveMap(sim, members, identities, party); continue }
    // Once per road tile: trouble for the head, bridges along the column, and a
    // footprint covering the road ahead, which the whole company walks around.
    const tile = Math.floor(party.progress)
    if (tile !== party.headTile) {
      party.headTile = tile
      if (!party.diversion && map.road![tile]) meetTrouble(sim, head, identities.get(head.id)!, map, map.road![tile])
      if (head.activity === "fleeing") {
        // The old tail leads the way back; a wagon turns where it stands.
        head.activity = "walking"; head.fleeTimer = 0
        const previous = party.direction
        party.direction = head.direction
        for (const s of members) s.direction = party.direction
        party.progress = cart ? cart.progress : wrap(party.progress - previous * span)
        party.formed = false; party.speed = 0; party.diversion = undefined
        party.headTile = Math.floor(party.progress)
        turnPartyCart(party, map, characterScale)
        party.reason = "Turning back together"
      }
      party.singleFile = bridgeInColumn(map, party.progress, party.direction, span, length)
      if (!party.diversion) party.diversion = findRoadDiversion(map, blockedRoad(map), head, party.progress, party.direction,
        p => roadWorldPoint(map, p, 0)) ?? undefined
    }
    const direction = party.direction, travel = party.speed * dt
    for (const s of members) if (s.partyRiding) { s.partyCarried = true; s.partySpeed = party.speed; party.carried++ }
    // Out of the player's sight, a formed column only needs its head placed every
    // step; the followers' world positions catch up every few steps, while their
    // road progress stays exact. Nothing on screen is ever stale.
    const focus = sim.focus
    const far = !!focus && party.formed && Math.hypot(head.x - focus.x, head.z - focus.z) > focus.radius
    party.positionAge = far ? party.positionAge + 1 : 0
    const refreshFollowers = !far || party.positionAge >= FAR_POSITION_STEPS
    if (refreshFollowers) party.positionAge = 0
    for (let i = 0; i < column.length; i++) {
      const s = column[i]
      if (s.partyRiding) continue
      s.partyCarried = true; party.carried++
      const place = wrap(party.progress - direction * slots[i].behind)
      let moved = 0
      if (party.formed) { moved = Math.abs(partyRoadDelta(place, s.progress, length)); s.progress = place }
      else {
        const gap = direction * partyRoadDelta(place, s.progress, length)
        if (gap > 0) { moved = Math.min(gap, naturalSpeed(s) * dt); s.progress = gap - moved <= 1e-9 ? place : wrap(s.progress + direction * moved) }
      }
      s.direction = direction
      s.laneOffset = (map.mainRoadWidth ?? 1) > 1 && !party.singleFile && !(cart && i === 0)
        ? .28 + slots[i].lane * .28 : slots[i].lane
      s.partySpeed = moved / dt
      s.partyWaiting = !party.formed && moved <= 1e-9
      if (i > 0 && !refreshFollowers) continue
      stepLane(s, direction, Math.max(moved, travel) * (refreshFollowers && far ? FAR_POSITION_STEPS : 1))
      const at = partyPathPoint(map, party, s.progress, s.lane, length)
      s.x = at.x; s.y = at.y; s.z = at.z
    }
    if (cart) seatParty(party, members, characterScale)
    stepPartyPacks(party, sim.travelers, map, characterScale, dt)
    // The detour is over once the last walker has rejoined the road behind it.
    if (party.diversion && direction * partyRoadDelta(wrap(party.progress - direction * span), party.diversion.end, length) >= 0) party.diversion = undefined
    party.reason = blocked ? "Waiting for the road to clear" : party.formed ? "Traveling together" : "Regrouping with companions"
  }
}

// Reuse position snapshots instead of allocating several objects and Map entries
// per traveler and simulation tick. Paths only read the scratch point.
const tickPositions = new WeakMap<SimState, Float64Array>()
/** Offer one shrine or meal visit before crossing its junction, including a diversion across it. */
function tryRoadVisit(sim: SimState, s: SimTraveler, t: Traveler, map: GameMap,
  counters: ReturnType<typeof openCounters>, direction: 1 | -1, parkingProgress: number,
  characterScale: number, from?: TilePos, partyVisit = false): boolean {
  const isVendor = t.type.id === "vendor", needsParking = (isVendor && s.convoy) || t.type.id === "knight"
  // Cart vendors enter for an available market, then visit on foot from its bay.
  if (isVendor && s.convoy) return false
  const renown = sim.shrineRenown + sim.visits * sim.balance.rules.visitRenown
  // Thirst draws travelers to the church even without an open counter.
  // Hunger only draws them when food service is available.
  const shrineCounters = counters.filter(b => b.owner !== "independent")
  const served = shrineCounters.length > 0
  const socialNeed = !needsParking && shrineCounters.some(b => b.buildType === "tavern") && s.gold >= DRINK_PRICE
    && s.happiness < HAPPINESS_THRESHOLD
  const socialChance = socialNeed ? (HAPPINESS_THRESHOLD - s.happiness) / HAPPINESS_THRESHOLD : 0
  const ordinaryChance = visitChance({ ...t.attributes, piety: s.piety,
    hunger: served ? s.hunger : 100, thirst: s.thirst, stamina: s.stamina },
    sim.relic, renown, sim.balance, 0, t.type.id, shrineFaithDraw(map, sim.balance))
  s.visitCooldown = 5
  const decision = nextRoll(s)
  const ordinaryVisit = partyVisit || decision < Math.max(socialChance, ordinaryChance)
  const evangelism = ordinaryVisit ? 0 : roadsideEvangelism(map)
  const persuaded = evangelism > 0 && nextRoll(s) < evangelism
  // A traveler drawn by need heads for the counter, not the relic.
  // Wagons and horses stay on the road; only walkers turn aside for a meal.
  if (!partyVisit && (ordinaryVisit || persuaded) && served && !needsParking &&
    (socialNeed || Math.min(s.hunger, s.thirst) < hospitalityNeedThreshold(renown, sim.balance)) &&
    startTavernTrip(sim, s, map, shrineCounters, null)) {
    s.partyVisitAborted = false
    return true
  }
  const wantsVisit = partyVisit || decision < ordinaryChance || persuaded
  const occupiedSeats = new Set([...sim.travelers.values()].flatMap(other =>
    other.shrineSeat && (["toParking","toRelic","visiting","fromRelic","offering"].includes(other.activity) ||
      other.waterVisit?.resumeActivity || other.breadVisit?.resumeActivity) ? [other.shrineSeat] : []))
  // Companies share the nave: each member takes any free place, and a company
  // still waiting for places gives up after its bounded wait. Nobody else's
  // lingering place may bar the door.
  const marketBay = isVendor && s.marketParking?.walking ? {
    x: worldToTileX(map, s.marketParking.parked.hitch.x), z: worldToTileZ(map, s.marketParking.parked.hitch.z),
  } : undefined
  const visit = wantsVisit ? shrineVisitPlan(map, s.id, s.visits, occupiedSeats, marketBay ?? from, undefined, sim.shrineKeeperReady) : null
  let visitRoute = visit?.route ?? null
  if (visitRoute && marketBay && from) {
    // A keeper already at the counter leaves through the stall's entrance.
    const toBay = settlementRoute(map, map.buildings, from, marketBay, false, true)
    visitRoute = toBay ? [...toBay, ...visitRoute.slice(1)] : null
  }
  let parking: ShrineParking | null = null
  if (visitRoute && needsParking) {
    const puller = isVendor ? cartLoadout(s.id).puller : "horse"
    const wheelbase = isVendor ? -cartOffset(puller) * characterScale : 0
    const occupied = [...sim.travelers.values()].flatMap(other => other.shrineParking ? [other.shrineParking.parked] : [])
    // Ride up to the horse-standing below the shrine and leave the horse or
    // wagon beside its lane. Only when the standing is full does a rider settle
    // for the verge at the fork.
    const standing = currentStanding(sim, map)
    parking = (standing && enclaveParking(map, standing, parkingProgress, direction, wheelbase, puller, characterScale, occupied,
      parkingContext(sim, s, characterScale, false, standingCentre(map, standing))))
      ?? shrineParking(map, parkingProgress, direction, wheelbase, puller, characterScale, occupied, parkingContext(sim, s, characterScale))
    // From the horse or wagon, walk to the tail of the line on the track and
    // follow the shared approach with everyone else, instead of cutting across
    // the field to stand about beside the church.
    let footRoute: TilePos[] | null = null
    if (parking) {
      const hitch = { x: worldToTileX(map, parking.parked.hitch.x), z: worldToTileZ(map, parking.parked.hitch.z) }
      const waiting = [...sim.travelers.values()].filter(other => other !== s && isRelicViewingSeat(other.shrineSeat)
        && other.activity === "toRelic" && !insideShrine(map, other)).length
      const join = Math.max(0, shrineDoorIndex(map, visitRoute) - Math.ceil(waiting * relicQueueSpacing(characterScale)))
      const toLine = settlementRoute(map, map.buildings, hitch, visitRoute[join], false, true)
      if (toLine) footRoute = [...toLine, ...visitRoute.slice(join + 1)]
    }
    visitRoute = footRoute
  }
  if (visitRoute) {
    s.progress = parkingProgress
    s.branchProgress = 0
    s.shrineRoute = visitRoute
    s.shrineDoor = shrineDoorIndex(map, visitRoute)
    s.shrineSeat = visit!.seat
    s.shrinePlace = undefined
    s.admissionPaid = 0
    s.offeringMade = false
    s.offeringProgress = undefined
    s.shrineQueueOrder = ++sim.shrineQueueSequence
    if (parking) s.direction = direction
    s.shrineParking = parking ?? undefined
    // Someone called up from the grass by the entrance starts where they stand
    // and comes back to that place; everyone else joins from their road lane.
    s.shrineOrigin = s.partyGathering ? { x: s.x, y: s.y, z: s.z } : undefined
    s.activity = parking ? "toParking" : "toRelic"
    s.partyVisitAborted = false
    s.targetId = null
    s.branchEntryLane = s.lane
    s.lane = s.laneOffset
    const at = parking ? { ...parking.entry[0], y: s.y } : shrineWorldPoint(map, s)
    s.x = at.x
    s.y = at.y
    s.z = at.z
    return true
  }
  return false
}

// Build occupancy only when someone actually asks for a seat. Every step starts
// fresh, including after saves/editor changes; callers update new reservations.
const tavernSeatIndexes = new WeakMap<SimState, TavernReservations>()
function tavernReservations(sim: SimState): TavernReservations {
  let index = tavernSeatIndexes.get(sim)
  if (!index) { index = new TavernReservations(sim.travelers); tavernSeatIndexes.set(sim, index) }
  return index
}

export function stepSim(
  sim: SimState,
  travelers: Traveler[],
  map: GameMap,
  baseSpeed: number,
  dt: number,
  movement: MovementTuning = LINEAR_MOVEMENT,
  /** Rendered stride relative to the reference person, keyed by traveler ID. */
  speedScales?: ReadonlyMap<number, number>,
  characterScale = BASE_CHARACTER_SCALE,
  /** Strides of the beggar outfits, using the same rendered scale and rig. */
  beggarSpeedScales?: ReadonlyMap<number, number>,
): void {
  return withTerrainCornerQueries(map, () => {
  if (!map.road || map.road.length < 2) return
  tavernSeatIndexes.delete(sim)
  if (dt > 0) for (const animal of sim.wildlife?.animals ?? []) {
    const shepherd = animal.fold?.shepherd == null ? undefined : sim.travelers.get(animal.fold.shepherd)
    if (animal.fold && !animal.fold.arrived && (!shepherd || shepherd.herding?.animalId !== animal.id)) {
      animal.fold = undefined; animal.target = null; animal.rest = 0
    }
    if(animal.fold?.tendedBy !== undefined && sim.travelers.get(animal.fold.tendedBy)?.penCare?.animalId !== animal.id) {
      animal.fold.tendedBy=undefined;animal.fold.escort=undefined;animal.fold.slaughter=undefined;animal.fold.route=[]
    }
  }
  if(dt>0) for(const [id,care] of sim.wildlife?.penCare ?? []) {
    if(care.caretaker!==undefined && sim.travelers.get(care.caretaker)?.penCare?.penId!==id)care.caretaker=undefined
  }
  if (dt > 0) for (const [id, keeper] of sim.wildlife?.coopKeepers ?? []) {
    if (sim.travelers.get(keeper)?.coopEggs?.coopId !== id) sim.wildlife!.coopKeepers!.delete(id)
  }
  const length = map.road.length - 1
  sim.time += dt / GAME_DAY_SECONDS
  const hours = dt / GAME_HOUR_SECONDS
  let previousPositions = tickPositions.get(sim)
  if (!previousPositions || previousPositions.length < travelers.length * 3) {
    previousPositions = new Float64Array(travelers.length * 3)
    tickPositions.set(sim, previousPositions)
  }
  if (dt > 0) for (let i = 0; i < travelers.length; i++) {
    const state = sim.travelers.get(travelers[i].id)
    previousPositions[i * 3] = state?.x ?? 0
    previousPositions[i * 3 + 1] = state?.z ?? 0
    previousPositions[i * 3 + 2] = state?.cycle ?? NaN
  }
  regrowFootpaths(sim.footpaths, dt / GAME_DAY_SECONDS)
  // One reading of the settlement's open counters, shared by everyone this step.
  const counters = openCounters(sim, map)
  const partyIdentities = travelerIdentities(travelers)
  stepTravelParties(sim, travelers, map, dt, counters, state => {
    const t = partyIdentities.get(state.id)!
    const rigSpeed = t.type.id === "knight" ? (knightMounted(state.activity, state.horseRest)
      ? knightTravelSpeed(characterScale, knightLoadout(t.id).squire)
      : knightWalkStride(travelerAppearance(map.seed ?? 0, t.id).variant) * characterScale * DEFAULT_WALK_CADENCE)
      : t.type.id === "squire" ? squireWalkSpeed(characterScale)
      : t.type.id === "friar" ? monkWalkSpeed(characterScale) : undefined
    return t.pace * baseSpeed * wearySpeedScale(state)
      * (rigSpeed === undefined ? speedScales?.get(t.id) ?? 1 : rigSpeed / DEFAULT_WALK_SPEED)
      * paceVariation(t.id, sim.time * GAME_DAY_SECONDS, movement.variation)
  }, characterScale, movement)
  const almsTables = map.buildings.filter(b => b.buildType === "alms-table" && b.owner !== "independent" && isComplete(b))
  const waterSources = map.buildings.filter(b => isWaterSource(b) && isComplete(b))
  const roadWalkerCount = travelers.reduce((count, t) => count + (t.type.id !== "vendor" && t.type.id !== "knight" ? 1 : 0), 0)
  let explorerRank = 0
  // Inspect only potential performers and vendors inside each traveler's step.
  // Keep live state references: someone can start/stop performing earlier in
  // this same tick, and insertion order still decides equally near encounters.
  const musicians = new SpatialPoints([...sim.travelers.values()]
    .filter(s => s.activity === "toPerformance" || s.activity === "performing")
    .map(state => {
      // A performer is stationary; someone arriving this tick finishes at their
      // reserved spot. Index that destination while retaining live activity.
      const point = state.activity === "toPerformance" ? state.spot ?? state : state
      return { x: point.x, z: point.z, state }
    }))
  const beggars = new SpatialPoints([...sim.travelers.values()]
    .filter(state => state.activity === "begging" || state.activity === "toBegging")
    .map(state => { const point = state.activity === "toBegging" ? state.spot ?? state : state; return { x: point.x, z: point.z, state } }))
  const reservations = new RoadsideReservations(sim.travelers.values())
  const queueSpacing = relicQueueSpacing(characterScale)
  // Everyone holding a place for the relic, read once: where they stand relative
  // to the church door decides who lines up behind whom.
  // Squires reserve their own place, just like every other companion.
  const relicLine = [...sim.travelers.values()].flatMap(other => {
    if (!isRelicViewingSeat(other.shrineSeat) || !other.shrineRoute) return []
    if (other.activity !== "toRelic" && other.activity !== "visiting") return []
    other.shrineDoor ??= shrineDoorIndex(map, other.shrineRoute)
    return [{ s: other, remaining: other.shrineDoor - other.branchProgress, space: queueSpacing }]
  })
  const shrine = map.buildings.find(b => b.id === map.site?.hovelId)
  const singleVisitor = !!shrine && isChapel(shrine)
  const viewingPlaces = shrine ? shrineViewingPlaces(shrine, map.site?.door) : []
  const occupiedPlaces = new Map<number, number>()
  for (const s of sim.travelers.values()) {
    const entering = s.activity === "toRelic" && s.shrinePlace !== undefined
    const leaving = (s.activity === "fromRelic" || s.activity === "offering") && s.shrineRoute && (singleVisitor
      ? s.branchProgress > s.shrineRoute.findLastIndex(p => p.x === map.site!.door.x && p.z === map.site!.door.z)
      : insideShrine(map, s))
    if (!entering && s.activity !== "visiting" && !leaving) continue
    if (!isRelicViewingSeat(s.shrineSeat)) continue
    // Also recover the reservation when resuming a visitor already at the altar.
    s.shrinePlace ??= Math.max(0, viewingPlaces.findIndex(p => {
      const end = s.shrineRoute?.at(-1)
      return end && p.x === end.x && p.z === end.z
    }))
    occupiedPlaces.set(s.shrinePlace, s.id)
  }
  const listeners = new Map<number, number>()
  for (const state of sim.travelers.values()) if (state.musicVisit) {
    const id = state.musicVisit.performerId
    listeners.set(id, (listeners.get(id) ?? 0) + 1)
  }
  const vendors = travelers.filter(t => t.type.id === "vendor").flatMap(t => {
    const state = sim.travelers.get(t.id)
    return state ? [state] : []
  })
  const deployedStall = (state: SimTraveler) => state.stallRoute &&
    (state.activity === "openingShop" || state.activity === "vending" || state.activity === "packingShop") ? state.stallRoute : undefined
  let pastureObstacles: StallRoute["obstacles"] | undefined
  // Open taverns, read once: the per-person check below must not allocate.
  const tavernCounters = counters.filter(b => b.buildType === "tavern")
  const identities = travelerIdentities(travelers)

  for (const t of travelers) {
    const ordinal = t.type.id !== "vendor" && t.type.id !== "knight" ? explorerRank++ : -1
    const s = sim.travelers.get(t.id)
    if (!s || sim.joinedMonks.has(t.id)) continue
    if (dt > 0 && s.employer) payWage(sim, s)
    stepPoverty(s, t, dt)
    const previousStall = deployedStall(s)
    if (s.coopEggs && !["collectingEggs", "deliveringEggs"].includes(s.activity)) releaseCoopEggs(s, sim.wildlife)
    if (s.herding && !["toSheep", "herding"].includes(s.activity)) releaseSheep(s, sim.wildlife)
    if (s.penCare && s.activity !== s.penCare.chore) releasePenCare(s, sim.wildlife)
    s.herdingRetry = Math.max(0, (s.herdingRetry ?? 0) - dt)
    s.convoyScale = characterScale
    s.cartRecoveryRetry = Math.max(0, (s.cartRecoveryRetry ?? 0) - dt)
    if (s.convoy && dt > 0 && (s.cartRecovery || s.pasture?.stranded) && !s.cartRecoveryRetry) {
      s.cartRecoveryRetry = 3
      const puller = cartLoadout(s.id).puller
      const initial = s.cartPose ?? roadCartPose(map, s.progress, s.direction, -cartOffset(puller) * characterScale, characterScale)
      const recovery = recoverCart(map, initial, s.progress, s.direction, puller, characterScale, parkingContext(sim, s, characterScale, true))
      if (recovery) {
        // Release the invalid stop and its reservations before taking the new route.
        if (s.marketParking) { s.employer = null; s.buildingTask = undefined; s.home = null }
        s.cartPose = recovery.pose; s.progress = recovery.progress
        s.x = recovery.pose.hitch.x; s.z = recovery.pose.hitch.z
        s.y = walkingSurface(map, s.x, s.z).height
        s.roadShortcut = recovery.route; s.cartRecovery = false
        pastureObstacles = undefined
        s.shrineParking = undefined; s.marketParking = undefined; s.stallRoute = undefined; s.pasture = undefined
        s.shrineRoute = null; s.shrineSeat = undefined; s.spot = null; s.walkFrom = null; s.offRoadRoute = null; s.track = null
        s.diversionCheck = undefined; s.cartRouteBlocked = undefined
        s.activity = "walking"; s.timer = 30; s.visitCooldown = 30
      }
    }
    // Riders wait for a passing procession; prayer poses begin once on foot.
    // A vendor who has taken over a stall has left the wagon for good.
    const riding = s.partyRiding || (t.type.id === "knight" ? knightMounted(s.activity, s.horseRest) :
      t.type.id === "vendor" && s.convoy && cartLoadout(s.id).puller !== "hand" && !s.shrineParking?.walking && !s.marketParking?.walking &&
      !["openingShop", "vending", "packingShop"].includes(s.activity))
    const processionNearby = nearProcession(sim.procession, s, s.praying)
    s.praying = !riding && processionNearby
    const socialBreak = s.happiness < HAPPINESS_THRESHOLD && s.gold >= DRINK_PRICE
      && (tavernCounters.length > 1 || (tavernCounters.length === 1 && tavernCounters[0].id !== s.employer))
    const inChurch = s.activity === "visiting" || s.activity === "offering"
    stepDevotion(s, dt, inChurch, !processionNearby && s.activity === "visiting" && !!s.shrineSeat?.startsWith("prayer-"), sim.balance)
    const socializing = s.activity === "sitting" && (s.tavernVisit?.meal || s.tavernVisit?.drink)
    stepHappiness(s, hours, !!s.employer, !!socializing, sim.balance)
    if (processionNearby) {
      if (dt > 0 && sim.procession) blessByProcession(sim.procession, `traveler:${s.id}`, s)
      s.moveSpeed = 0; continue
    }
    s.foodRetry=Math.max(0,(s.foodRetry ?? 0)-dt)
    if(dt>0 && !s.foodRetry && !riding && t.type.id !== "vendor" && ["walking","idle"].includes(s.activity)) {
      s.foodRetry=5
      seekPenFood(s,map,sim.foodStores,characterScale)
    }
    s.naturalWaterRetry = Math.max(0, (s.naturalWaterRetry ?? 0) - dt)
    s.seatRestRetry = Math.max(0, (s.seatRestRetry ?? 0) - dt)
    s.visitCooldown = Math.max(0, s.visitCooldown - dt)
    s.breadRetry = Math.max(0, (s.breadRetry ?? 0) - dt)
    s.waterRetry = Math.max(0, (s.waterRetry ?? 0) - dt)
    s.musicCooldown = Math.max(0, (s.musicCooldown ?? 0) - dt)
    // Kneeling in the shrine is a rest; bread is served separately at the alms table.
    const sheltered = s.activity === "visiting"
    const abed = s.activity === "sleeping"
    const isVendor = t.type.id === "vendor", needsParking = isVendor || t.type.id === "knight"

    // --- Needs march on ------------------------------------------------------
    const needFactor = abed ? CAMP_NEED_FACTOR : 1
    // A company eats and drinks from one shared store, drained by its party step.
    if (s.partyId === undefined) {
      s.hunger = Math.max(0, s.hunger - sim.balance.rules.hungerDecay * needFactor * hours)
      s.thirst = Math.max(0, s.thirst - sim.balance.rules.thirstDecay * needFactor * hours)
    }
    if (abed) s.stamina = Math.min(100, s.stamina + CAMP_STAMINA_REGEN * hours)
    // Travelling on the road costs no stamina, and standing at a stall, a post
    // or a performance neither drains nor restores the legs.
    else if (!s.partyCarried && !s.partyWaiting && !TRAVEL_ACTIVITIES.includes(s.activity) &&
      !["vending", "performing", "listening", "begging", "givingAlms", "posted", "sitting", "buying", "receivingBread", "drinking", "drinkingLow"].includes(s.activity)) {
      s.stamina = Math.max(0, s.stamina - sim.balance.rules.staminaDecay * hours)
    }

    if (sheltered) s.stamina = Math.min(100, s.stamina + 65 * hours)
    // A household keeps its own hearth, bread and small beer, and an hour abed
    // is worth `hearthHours` of both. Nights are short, so the larder stretches
    // what a settler buys rather than replacing it: a working resident still
    // comes to the counter for supper every week or so. The counter is the
    // quick answer, and the only one open to a traveler off the road — for coin.
    if (abed) {
      const larder = sim.balance.rules.hearthHours * hours
      s.hunger = Math.min(100, s.hunger + sim.balance.rules.hungerDecay * larder)
      s.thirst = Math.min(100, s.thirst + sim.balance.rules.thirstDecay * larder)
    }

    // Vendors eat and drink from their own stock, on the move.
    if (isVendor) {
      if (s.hunger <= 0) s.hunger = 100
      if (s.thirst <= 0) {
        s.thirst = 100
      }
    }

    // A company sets its members' pace; only everyone else eases toward their own.
    let targetSpeed = 0
    if (s.partyCarried) s.moveSpeed = s.partySpeed ?? 0
    else {
      const rigSpeedScale = t.type.id === "knight" ? (knightMounted(s.activity, s.horseRest)
        ? knightTravelSpeed(characterScale, knightLoadout(t.id).squire)
        : knightWalkStride(travelerAppearance(map.seed ?? 0, t.id).variant) * characterScale * DEFAULT_WALK_CADENCE) / DEFAULT_WALK_SPEED : t.type.id === "squire" ? squireWalkSpeed(characterScale) / DEFAULT_WALK_SPEED : undefined
      const job = settlementJob(s.employer, sim.buildings)
      const residentSpeed = job ? jobSpeedScale(job, travelerAppearance(map.seed ?? 0, t.id).variant, characterScale) : undefined
      const pace = s.beggar ? TRAVELER_TYPES.beggar.paceMin + roll(t.id, 901) * (TRAVELER_TYPES.beggar.paceMax - TRAVELER_TYPES.beggar.paceMin) : t.pace
      const beggarSpeed = s.beggar ? beggarSpeedScales?.get(t.id) ?? 1 : undefined
      targetSpeed = pace * baseSpeed * (riding ? 1 : wearySpeedScale(s)) * (beggarSpeed ?? residentSpeed ?? rigSpeedScale ?? (t.type.id === "friar" ? monkWalkSpeed(characterScale) / DEFAULT_WALK_SPEED : speedScales?.get(t.id) ?? 1)) * paceVariation(t.id, sim.time * GAME_DAY_SECONDS, movement.variation)
      targetSpeed *= fordSpeedAt(map, s.x, s.z)
      s.moveSpeed = sheltered || STILL_ACTIVITIES.includes(s.activity) ? 0 :
        easeSpeed(s.moveSpeed, targetSpeed, dt, movement.acceleration)
    }
    if (s.partyRiding || s.partyBoarding) continue
    const penRoute=s.herding?.route ?? s.penCare?.route ?? s.penFoodVisit?.route ?? s.buildingTask?.route ?? s.constructionReturn ?? s.offRoadRoute
    if(penRoute?.length && sim.wildlife) for(const pen of map.buildings) {
      if(pen.buildType === "sheep-pen" && !penGatePassage(sim.wildlife,map,pen,s,penRoute,dt)) {targetSpeed=0;s.moveSpeed=0;break}
    }
    const worldSpeed = s.moveSpeed
    const transportBefore = isVendor && s.convoy && !s.shrineParking?.walking ? {
      ...s, offRoadRoute: s.offRoadRoute ? [...s.offRoadRoute] : null,
      roadShortcut: s.roadShortcut ? { ...s.roadShortcut } : undefined,
      shrineParking: s.shrineParking ? { ...s.shrineParking } : undefined,
      marketParking: s.marketParking ? { ...s.marketParking } : undefined,
    } : null
    if (s.roadShortcut) {
      stepRoadShortcut(s, map, worldSpeed * dt)
      finishConvoyMove(s, transportBefore, map, characterScale)
      continue
    }

    if (s.pasture && (s.activity === "openingShop" || s.activity === "vending" || s.activity === "packingShop")) {
      if (!s.pasture.tether) {
        if (!pastureObstacles) {
          pastureObstacles = []
          for (const other of sim.travelers.values()) {
            const stall = deployedStall(other)
            if (stall) pastureObstacles.push(...stall.obstacles)
          }
        }
        s.pasture.obstacles = [...pastureObstacles]
        for (const other of vendors) {
          if (other === s || !other.pasture) continue
          const animal = other.pasture
          s.pasture.obstacles.push({ x: animal.x, z: animal.z, heading: 0,
            halfWidth: animal.clearance, halfLength: animal.clearance })
        }
      }
      stepPasture(map, s.pasture, dt, Math.max(0.01, targetSpeed), s.activity === "packingShop")
    }
    if (shrine && !isComplete(shrine) && (s.activity === "toRelic" || s.activity === "visiting")) {
      // Retrace the arrival path when an upgrade closes the shrine. Neither a
      // cancelled viewing nor leaving a building site counts as a donation.
      s.activity = "fromRelic"; s.shrinePlace = undefined
      s.offeringMade = true; s.offeringProgress = undefined
    }
    switch (s.activity) {
      case "toParking":
      case "fromParking": {
        const parking = (s.marketParking ?? s.shrineParking)!, inbound = s.activity === "toParking"
        const route = inbound ? parking.entry : parking.exit, length = routeLength(route)
        const wheelbase = isVendor ? -cartOffset(cartLoadout(s.id).puller) * characterScale : 0
        // Follow every bend even when the simulation advances several frames.
        const end = Math.min(length, parking.distance + worldSpeed * dt)
        while (parking.distance < end) {
          parking.distance = Math.min(end, parking.distance + .04)
          const next = followCart(parking.pose, routePoint(route, parking.distance), wheelbase)
          if (isVendor && !convoyBuildingsClear(map, next, cartLoadout(s.id).puller, characterScale)) {
            parking.distance = -1
            break
          }
          parking.pose = next
        }
        if (parking.distance < 0) { Object.assign(s, transportBefore); s.moveSpeed = 0; s.cartRecovery = true; break }
        const point = parking.pose.hitch
        s.x = point.x; s.z = point.z; s.y = surfaceHeight(map, worldToTileX(map, s.x), worldToTileZ(map, s.z))
        if (parking.distance >= length) {
          if (inbound) {
            if (s.marketParking) parking.parked = parking.pose
            parking.pose = parking.parked; parking.walking = true
            if (t.type.id === "knight") s.horseRest = { ...parking.parked.hitch, y: s.y, heading: parking.parked.heading, tree: parking.tree, progress: 0, lane: s.lane }
            if (s.marketParking) {
              s.convoy = false
              s.activity = "toPost"
              if (s.visits === 0) tryRoadVisit(sim, s, t, map, [], s.direction, s.progress, characterScale,
                { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }, true)
            } else { s.activity = "toRelic"; s.branchProgress = 0 }
          } else {
            s.progress = parking.returnProgress; s.shrineParking = undefined; s.shrineRoute = null
            s.activity = "walking"; s.visitCooldown = 30
          }
        }
        break
      }
      case "toRelic":
      case "fromRelic": {
        // Detour on the outdoor approach; finish crossing the chapel gate first.
        if (dt > 0 && !buildingAt(map, worldToTileX(map, s.x), worldToTileZ(map, s.z)) &&
          (startBreadTrip(sim, s, map, almsTables, { x: s.x, y: s.y, z: s.z }) ||
          startWaterTrip(sim, s, map, waterSources, { x: s.x, y: s.y, z: s.z }))) break
        let branch = s.shrineRoute ?? map.site!.branch
        const inbound = s.activity === "toRelic"
        let limit = branch.length - 1
        if (inbound && isRelicViewingSeat(s.shrineSeat)) {
          // A real line: places go by where people stand, never by who decided
          // first. Everyone keeps a short step behind whoever is directly ahead
          // on the way to the door, whether on the track or walking in from the
          // parking field. Nobody waits for someone still on the road or at
          // their horse.
          const door = s.shrineDoor ?? shrineDoorIndex(map, branch)
          const remaining = door - s.branchProgress, order = s.shrineQueueOrder ?? 0
          let ahead = -Infinity, space = queueSpacing
          for (const other of relicLine) {
            if (other.s === s || other.s.shrinePlace !== undefined) continue
            const closer = other.remaining < remaining || (other.remaining === remaining && (other.s.shrineQueueOrder ?? 0) < order)
            if (closer && other.remaining > ahead) { ahead = other.remaining; space = other.space }
          }
          if (s.shrinePlace === undefined) {
            if (ahead > -Infinity) limit = Math.min(limit, shrineRouteBehind(branch, door - ahead, space))
            const stop = shrineQueueStop(map, branch, door, characterScale)
            const place = viewingPlaces.findIndex((_, i) => !occupiedPlaces.has(i))
            if (place < 0 || ahead > -Infinity || !sim.shrineKeeperReady || (sim.procession && sim.procession.stage !== "idle")) {
              limit = Math.min(limit, stop)
            } else if (Math.min(limit, s.branchProgress + worldSpeed * dt) > stop) {
              const interior = shrineViewingRoute(map, place)
              if (interior) {
                s.shrinePlace = place
                occupiedPlaces.set(place, s.id)
                branch = s.shrineRoute = [...branch.slice(0, door + 1), ...interior]
                limit = branch.length - 1
              } else limit = Math.min(limit, stop)
            }
          }
        }
        const previous = s.branchProgress
        s.branchProgress = inbound ? Math.max(previous, Math.min(Math.max(0, limit), previous + worldSpeed * dt))
          : Math.max(!s.offeringMade && s.offeringProgress !== undefined ? s.offeringProgress : 0, previous - worldSpeed * dt)
        if (inbound && s.branchProgress === previous) s.moveSpeed = 0
        stepLane(s, inbound ? 1 : -1, worldSpeed * dt)
        const at = shrineWorldPoint(map, s)
        s.x = at.x
        s.y = at.y
        s.z = at.z
        if (inbound && s.branchProgress >= branch.length - 1) {
          if (s.shrineSeat?.startsWith("prayer-") || (sim.shrineKeeperReady && (!sim.procession || sim.procession.stage === "idle"))) {
            s.activity = "visiting"
            s.timer = s.shrineSeat?.startsWith("prayer-") ? 2 * GAME_HOUR_SECONDS : 6
          }
        } else if (!inbound && !s.offeringMade && s.offeringProgress !== undefined && s.branchProgress <= s.offeringProgress) {
          s.activity = "offering"
          s.timer = 1.5
        } else if (!inbound && s.branchProgress <= 0) {
          s.lane = s.direction * s.laneOffset
          s.horseRest = undefined
          s.shrineSeat = undefined
          s.shrinePlace = undefined
          s.shrineDoor = undefined
          if (s.shrineParking) {
            s.shrineParking.walking = false; s.shrineParking.distance = 0
            s.activity = "fromParking"
          } else if (s.marketParking && s.employer) {
            s.shrineRoute = null; s.visitCooldown = 30
            s.activity = assignBuildingTask(s, map, "work", s.employer) ? "toPost" : "idle"
          } else {
            s.activity = "walking"; s.shrineRoute = null; s.visitCooldown = 30; s.diversionCheck = undefined
            if (!s.partyVisitAborted && s.partyId === undefined) settleAfterVisit(sim, s, t, map)
          }
        }
        break
      }
      case "visiting": {
        if (!s.shrineSeat?.startsWith("prayer-") && (!sim.shrineKeeperReady || (sim.procession && sim.procession.stage !== "idle"))) break
        s.timer -= dt
        if (s.timer <= 0) finishVisit(sim, s, map)
        break
      }
      case "offering": {
        if (dt <= 0) break
        s.timer -= dt
        if (s.timer > 0) break
        if (!s.offeringMade) {
          const amount = shrineDonation(s.piety, s.gold, () => nextRoll(s), shrineDonationMultiplier(map))
          s.gold -= amount
          sim.shrineGold += amount
          s.admissionPaid = amount
          s.offeringMade = true
          if (amount > 0) {
            sim.admissionPayments.push({ id: ++sim.admissionSequence, travelerId: s.id, amount, x: s.x, y: s.y, z: s.z })
            if (sim.admissionPayments.length > 64) sim.admissionPayments.shift()
          }
        }
        s.activity = "fromRelic"
        break
      }
      case "toWork": {
        if (stepWorkRoute(s, map, worldSpeed, dt)) {
          const tree = sim.treeResources.get(s.tree!)!
          s.activity = tree.health > 0 ? "working" : "gathering"
          s.timer = GAME_HOUR_SECONDS
        }
        break
      }
      case "working": {
        const tree = sim.treeResources.get(s.tree!)!
        tree.health = Math.max(0, tree.health - AXE_DAMAGE_PER_HOUR * hours)
        if (tree.health <= 0) {
          tree.felledAt = sim.time
          tree.stumpUntil = sim.time + STUMP_LIFETIME_DAYS
          sim.felled.add(s.tree!)
          sim.resourceRevision++
          s.activity = "gathering"
          s.timer = GAME_HOUR_SECONDS
        }
        break
      }
      case "gathering": {
        s.timer -= dt
        if (s.timer <= 0) {
          const tree = sim.treeResources.get(s.tree!)!
          const destination = s.employer && timberDestination(map, [...map.buildings, ...sim.buildings], s.employer, s)
          if (!destination) { s.timer = GAME_HOUR_SECONDS; break }
          s.carrying = Math.min(TIMBER_LOAD, tree.remainingWood)
          tree.remainingWood -= s.carrying
          sim.resourceRevision++
          s.tree = null
          s.deliveryBuilding = destination.building.id
          startWorkRoute(s, destination.route, "hauling")
        }
        break
      }
      case "hauling": {
        if (stepWorkRoute(s, map, worldSpeed, dt)) {
          if (s.employer && s.carrying > 0) {
            stackWood(sim.piles, s.deliveryBuilding ?? s.employer, s.carrying)
            sim.wood += s.carrying
            sim.resourceRevision++
            s.gold++
          }
          s.carrying = 0
          s.deliveryBuilding = null
          if (Math.min(s.hunger, s.thirst, s.stamina) > 40 && chooseTree(sim, s, map)) break
          s.activity = "idle"
          s.timer = GAME_HOUR_SECONDS
        }
        break
      }
      case "toBuild":
      case "building": {
        if (dt <= 0) break
        // Finish the assigned site before returning to camp to recover needs.
        const state = stepBuildingTask(s, map, targetSpeed, dt)
        if (!state) {
          const camp = sim.buildings.find(b => b.id === s.employer)
          s.constructionReturn = camp ? workerRoute(map, s, buildingEntrance(camp)) ?? [] : []
          s.activity = "fromBuild"
        } else s.activity = state === "walking" ? "toBuild" : "building"
        break
      }
      case "fromBuild": {
        if (walkWorker(s, s.constructionReturn ?? [], targetSpeed, dt)) {
          s.activity = "idle"; s.timer = GAME_HOUR_SECONDS; s.constructionReturn = undefined
        }
        break
      }
      case "idle": {
        s.workScale = characterScale
        if (dt > 0 && s.home && !s.employer && s.jobless && s.timer <= 0) {
          settleAfterVisit(sim, s, t, map)
          if (s.employer) break
          s.timer = GAME_HOUR_SECONDS
        }
        const hungry = Math.min(s.hunger, s.thirst) < SERVING_THRESHOLD
        // Fed enough not to want supper, and rested enough for a day's work.
        const fitForWork = !hungry && s.stamina >= SETTLER_FED_AT
        const unhappy = socialBreak
        const workplace = sim.buildings.find(b => b.id === s.employer)
        if (dt > 0 && startCitizenBuild(sim, s, t, map)) break
        if (workplace?.kind === "chicken-coop" && dt > 0 && fitForWork && !unhappy && !s.herdingRetry) {
          s.herdingRetry = 5
          if (seekCoopEggs(s, sim.wildlife, map, sim.foodStores)) break
        }
        // Standing behind a counter or in a fold asks little; a settler keeps
        // that post until they are genuinely hungry or tired.
        if (workplace && isPostedWork(workplace.kind) && !hungry && !unhappy && s.stamina > SETTLER_TIRED_AT) {
          if (workplace.kind === "sheep-pen" && dt > 0 && !s.herdingRetry) {
            s.herdingRetry = 5
            if (seekPenCare(s, sim.wildlife, map, characterScale,sim.foodStores) || seekSheep(s, sim.wildlife, map, characterScale)) break
          }
          s.workSlot = s.jobSlot
          if (assignBuildingTask(s, map, "work", workplace.id)) { s.activity = "toPost"; break }
        }
        // Company makes a tavern worth paying for; thirst alone favors free water.
        if (unhappy && startTavernTrip(sim, s, map, counters.filter(b => b.buildType === "tavern"), workplaceReturn(sim, s, map))) break
        if (dt > 0 && !isVendor && (startWaterTrip(sim, s, map, waterSources, workplaceReturn(sim, s, map) ?? s) ||
          startNaturalWaterTrip(s, map))) break
        if (dt > 0 && !isVendor && startBreadTrip(sim, s, map, almsTables, workplaceReturn(sim, s, map) ?? s)) break
        if (hungry && startTavernTrip(sim, s, map, counters, workplaceReturn(sim, s, map))) break
        if (!hungry && startSeatRest(sim, s, map, workplaceReturn(sim, s, map))) break
        // Home covers both errands: a tired settler sleeps, and one who could
        // not buy supper makes do with the household's own bread and beer.
        if (s.stamina < SETTLER_FED_AT || hungry) {
          if (!s.home) s.home = findHome(sim, s, map)
          const home = map.buildings.find(b => b.id === s.home)
          const bunk = home ? vacantHouseBunk(home, sim.travelers.values(), s) : null
          if (bunk !== null) s.workSlot = bunk
          if (bunk !== null && s.home && assignBuildingTask(s, map, "rest", s.home)) {
            s.homeLarder = hungry
            s.activity = "toHome"
            break
          }
        }
        s.timer -= dt
        if (s.timer <= 0 && fitForWork) {
          if (!chooseTree(sim, s, map)) s.timer = GAME_HOUR_SECONDS
        }
        break
      }
      case "toHome":
      case "sleeping": {
        if (dt <= 0) break
        const task = s.buildingTask
        const house = map.buildings.find(b => b.id === task?.buildingId && isHouse(b))
        if (house && task?.purpose === "rest") {
          // Reconcile old saves and changed layouts against the four real bunks.
          const bunk = vacantHouseBunk(house, sim.travelers.values(), s)
          if (bunk !== task.slot) {
            s.buildingTask = undefined
            if (bunk !== null) s.workSlot = bunk
            if (bunk === null || !assignBuildingTask(s, map, "rest", house.id)) {
              s.constructionReturn = workerRoute(map, s, buildingEntrance(house)) ?? []
              s.activity = "fromHome"
              break
            }
            s.activity = "toHome"
          }
        }
        const state = stepBuildingTask(s, map, targetSpeed, dt)
        if (!state) { s.activity = "idle"; s.timer = GAME_HOUR_SECONDS; break }
        s.activity = state === "walking" ? "toHome" : "sleeping"
        // Rise rested, so a night at home is worth the walk. Anyone who came
        // home hungry stays until the larder has fed them back to work.
        // Step outside before looking for work: routes to a tree or a site
        // cannot cross the house wall.
        if (state === "sleeping" && s.stamina >= SETTLER_WAKE_AT
          && (!s.homeLarder || Math.min(s.hunger, s.thirst) >= SETTLER_FED_AT)) {
          const home = map.buildings.find(b => b.id === s.buildingTask!.buildingId)
          s.homeLarder = false
          s.buildingTask = undefined
          s.constructionReturn = home ? workerRoute(map, s, buildingEntrance(home)) ?? [] : []
          s.activity = "fromHome"
        }
        break
      }
      case "fromHome": {
        if (walkWorker(s, s.constructionReturn ?? [], targetSpeed, dt)) {
          s.activity = "idle"; s.timer = 0; s.constructionReturn = undefined
        }
        break
      }
      case "collectingEggs": case "deliveringEggs": {
        if (!stepCoopKeeper(s, sim.wildlife, map, targetSpeed, dt, sim.foodStores)) {
          s.activity = "idle"; s.timer = 0; sim.resourceRevision++
        }
        break
      }
      case "collectingFood": {
        if(!stepPenFood(s,map,sim.foodStores,targetSpeed,dt,sim.wildlife))finishErrand(s)
        break
      }
      case "toSheep":
      case "herding": {
        if (dt <= 0) break
        if (s.stamina <= SETTLER_TIRED_AT || Math.min(s.hunger, s.thirst) < SERVING_THRESHOLD
          || socialBreak) {
          releaseSheep(s, sim.wildlife); s.activity = "idle"; s.timer = 0
        } else if (!stepShepherd(s, sim.wildlife, map, targetSpeed, dt, characterScale)) {
          s.activity = "idle"; s.timer = 0
        }
        break
      }
      case "tendingSheep": case "feedingSheep": case "wateringSheep": case "slaughteringSheep": case "deliveringMeat": case "replacingSheep": case "milkingSheep": case "deliveringMilk": {
        if(dt<=0)break
        if(s.stamina<=SETTLER_TIRED_AT || Math.min(s.hunger,s.thirst)<SERVING_THRESHOLD || socialBreak) {
          releasePenCare(s,sim.wildlife);s.activity="idle";s.timer=0
        } else if(!stepShepherdCare(s,sim.wildlife,map,targetSpeed,dt,characterScale,sim.foodStores)) {
          s.activity="idle";s.timer=0
        }
        break
      }
      case "toPost":
      case "posted": {
        if (dt <= 0) break
        const state = stepBuildingTask(s, map, targetSpeed, dt)
        if (!state) { s.activity = "idle"; s.timer = GAME_HOUR_SECONDS; break }
        s.activity = state === "walking" ? "toPost" : "posted"
        // If the relic was unavailable on arrival, keep trading and try again.
        if (state === "posted" && s.marketParking && s.visits === 0 && s.visitCooldown <= 0 &&
          tryRoadVisit(sim, s, t, map, [], s.direction, s.progress, characterScale,
            { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }, true)) break
        // Step away to sleep or eat; the slot stays theirs while they are gone.
        if (state === "posted" && (s.stamina <= SETTLER_TIRED_AT || Math.min(s.hunger, s.thirst) < SERVING_THRESHOLD
          || socialBreak)) {
          s.buildingTask = undefined
          s.activity = "idle"
          s.timer = 0
        } else if (state === "posted" && !s.herdingRetry) {
          s.herdingRetry = 5
          // A staffed counter may predate the site. Reconsider construction on
          // the existing work poll instead of waiting for hunger or exhaustion.
          if (startCitizenBuild(sim, s, t, map)) break
          if(!seekPenCare(s, sim.wildlife, map, characterScale,sim.foodStores)) seekSheep(s, sim.wildlife, map, characterScale)
        }
        break
      }
      case "toBread": {
        const visit = s.breadVisit
        const table = almsTables.find(b => b.id === visit?.tableId)
        if (!visit || !table || !destinationEnabled(table.id) || !almsStaffed(map, table.id)) { leaveBread(s, map); break }
        if (visit.navigation !== workerNavigationVersion(map)) {
          const plan = breadVisitPlan(map, table, s, visit.returnTo)
          if (!plan) { leaveBread(s, map); break }
          plan.visit.resumeActivity = visit.resumeActivity
          plan.visit.arrival = [...visit.arrival.slice(0, visit.arrival.length - (s.offRoadRoute?.length ?? 0)), ...plan.visit.arrival]
          s.breadVisit = plan.visit; s.offRoadRoute = plan.route
        }
        if (stepOffRoadWalk(s, visit.stand, worldSpeed, dt, map)) {
          s.activity = "receivingBread"; s.timer = ALMS_SERVING_SECONDS
        }
        break
      }
      case "receivingBread": {
        const visit = s.breadVisit
        if (!visit || !almsTables.some(b => b.id === visit.tableId) || !almsStaffed(map, visit.tableId)) { leaveBread(s, map); break }
        s.timer = Math.max(0, s.timer - dt)
        if (dt > 0 && s.timer < 1e-8) {
          if (s.lastBreadDay !== Math.floor(sim.time)) {
            const gain = Math.max(0, Math.min(ALMS_HUNGER_GAIN, ALMS_HUNGER_CAP - s.hunger))
            const party = s.partyId === undefined ? undefined : sim.parties.get(s.partyId)
            if (party) {
              party.hunger = Math.min(ALMS_HUNGER_CAP, party.hunger + gain / Math.max(1, party.members.length))
              for (const id of party.members) { const member = sim.travelers.get(id); if (member) member.hunger = party.hunger }
            } else s.hunger += gain
            s.lastBreadDay = Math.floor(sim.time)
          }
          leaveBread(s, map)
        }
        break
      }
      case "fromBread": {
        const visit = s.breadVisit
        if (!visit) { finishErrand(s); break }
        if (visit.buildings !== map.buildings) { s.offRoadRoute = null; visit.buildings = map.buildings }
        if (stepOffRoadWalk(s, visit.returnTo, worldSpeed, dt, map) || strandedOffRoad(s)) {
          const resume = visit.resumeActivity
          s.breadVisit = undefined; s.breadRetry = 5
          finishErrand(s)
          if (resume) s.activity = resume
        }
        break
      }
      case "toWater": {
        if (s.naturalWaterVisit) {
          const visit = s.naturalWaterVisit
          if (visit.buildings !== map.buildings) {
            // A new construction site may close the bank during the detour.
            startOffRoadWalk(s, "fromWater")
            break
          }
          if (stepOffRoadWalk(s, visit.spot, worldSpeed, dt, map)) {
            s.activity = "drinkingLow"
            s.timer = WATER_DRINK_SECONDS
          }
          break
        }
        const visit = s.waterVisit
        const source = waterSources.find(b => b.id === visit?.sourceId)
        if (!visit || !source || !destinationEnabled(source.id)) { leaveWater(s); break }
        if (visit.navigation !== workerNavigationVersion(map) && s.offRoadRoute && s.offRoadRoute.length <= visit.approach.length) {
          // Placement protects this source's footprint and approach. Finish the
          // reserved strip rather than routing from inside a closed building.
          visit.buildings = map.buildings; visit.navigation = workerNavigationVersion(map)
        }
        if (visit.navigation !== workerNavigationVersion(map)) {
          // Replan before entering the footprint after a construction change.
          const plan = waterVisitPlan(map, source, s, visit.returnTo)
          if (!plan) { leaveWater(s); break }
          plan.visit.resumeActivity = visit.resumeActivity
          s.waterVisit = plan.visit; s.offRoadRoute = plan.route
        }
        if (stepOffRoadWalk(s, visit.stand, worldSpeed, dt, map)) {
          s.activity = visit.kind === "well" ? "drinking" : "drinkingLow"
          s.timer = WATER_VISIT_SECONDS
        }
        break
      }
      case "drinking":
      case "drinkingLow": {
        if (s.naturalWaterVisit) {
          s.timer -= dt
          if (s.timer < 1e-8) {
            refillWater(sim, s)
            const visit = s.naturalWaterVisit
            startOffRoadWalk(s, "fromWater")
            if (visit.buildings === map.buildings) s.offRoadRoute = [...visit.route]
          }
          break
        }
        const visit = s.waterVisit
        if (!visit || !waterSources.some(b => b.id === visit.sourceId)) { leaveWater(s); break }
        // Water answers thirst only; no money, food or stamina changes hands.
        s.thirst = Math.min(100, s.thirst + 100 * Math.min(dt, s.timer) / WATER_VISIT_SECONDS)
        s.timer = Math.max(0, s.timer - dt)
        if (s.timer < 1e-8) { s.timer = 0; refillWater(sim, s); leaveWater(s) }
        break
      }
      case "fromWater": {
        if (s.naturalWaterVisit) {
          const visit = s.naturalWaterVisit
          if (visit.buildings !== map.buildings) {
            s.offRoadRoute = null
            visit.buildings = map.buildings
          }
          if (stepOffRoadWalk(s, visit.back, worldSpeed, dt, map) || strandedOffRoad(s)) {
            s.naturalWaterVisit = undefined
            finishErrand(s)
          }
          break
        }
        const visit = s.waterVisit
        if (!visit) { finishErrand(s); break }
        if (visit.exitCleared && visit.buildings !== map.buildings) {
          s.offRoadRoute = null; visit.buildings = map.buildings
        }
        if (s.offRoadRoute?.length) {
          if (!stepOffRoadWalk(s, s.offRoadRoute.at(-1)!, worldSpeed, dt, map)) break
          s.offRoadRoute = null
          visit.exitCleared = true
          if (Math.hypot(s.x - visit.returnTo.x, s.z - visit.returnTo.z) < 1e-6) {
            finishWaterTrip(s); break
          }
          break
        }
        if (stepOffRoadWalk(s, visit.returnTo, worldSpeed, dt, map) || strandedOffRoad(s)) {
          finishWaterTrip(s)
        }
        break
      }
      case "toTavern": {
        const visit = s.tavernVisit!
        const goal = visit.served ? visit.plan.seat!.point : visit.plan.counter.point
        const building = map.buildings.find(b => b.id === visit.plan.buildingId)
        if (!building || !isComplete(building) || !destinationEnabled(building.id)) {
          leaveTavern(s, map, visit.returnTo ?? currentRoutePoint(map, s)); break
        }
        const navigation = workerNavigationVersion(map)
        if (visit.navigation !== navigation) {
          const fine = tavernWalkingRoute(map, s, goal, visit.served ? visit.plan.seat?.id : undefined)
          const route = fine === undefined ? workerRoute(map, s, { x: worldToTileX(map, goal.x), z: worldToTileZ(map, goal.z) }) : fine
          if (!route) { leaveTavern(s, map, visit.returnTo ?? currentRoutePoint(map, s)); break }
          s.offRoadRoute = [...route, goal]; visit.navigation = navigation
        }
        if (stepOffRoadWalk(s, goal, worldSpeed, dt, map)) {
          s.activity = visit.served ? "sitting" : "buying"
          s.timer = visit.served ? TABLE_HOURS * GAME_HOUR_SECONDS : 2
        }
        break
      }
      case "buying": {
        s.timer -= dt
        if (s.timer > 0) break
        const visit = s.tavernVisit!
        // Pay once: a customer who cannot leave yet stays here and retries the way out.
        if (!visit.served) buyRefreshment(sim, s, map)
        visit.served = true
        const seat = visit.plan.seat
        const onward = seat && tavernWalkingRoute(map, s, seat.point, seat.id)
        if (seat && onward) { s.offRoadRoute = onward; s.walkT = 0; s.activity = "toTavern" }
        else leaveTavern(s, map, visit.returnTo ?? currentRoutePoint(map, s))
        break
      }
      case "sitting": {
        // Cap both rewards at the remaining break; free seats restore only stamina.
        const seatedHours = Math.min(dt, Math.max(0, s.timer)) / GAME_HOUR_SECONDS
        if (s.tavernVisit?.meal || s.tavernVisit?.drink)
          s.happiness = Math.min(100, s.happiness + TAVERN_HAPPINESS_GAIN * seatedHours / TABLE_HOURS)
        s.stamina = Math.min(100, s.stamina + SEAT_STAMINA_PER_HOUR * seatedHours)
        s.timer -= dt
        if (s.timer <= 0) leaveTavern(s, map, s.tavernVisit!.returnTo ?? currentRoutePoint(map, s))
        break
      }
      case "fromTavern": {
        const back = s.tavernVisit?.returnTo ?? currentRoutePoint(map, s)
        if (stepOffRoadWalk(s, back, worldSpeed, dt, map) || strandedOffRoad(s)) {
          const restOnly = !s.tavernVisit?.meal && !s.tavernVisit?.drink
          s.tavernVisit = undefined
          finishErrand(s)
          if (restOnly) s.visitCooldown = 60
          else if (!s.employer) s.visitCooldown = 30
        }
        break
      }
      case "walking":
      case "seeking":
      case "fleeing": {
        // The company already placed them on its shared path this step.
        if (s.partyCarried) break
        if (s.enclaveVisitPending) {
          s.enclaveVisitPending = false
          if (map.site && nextRoll(s) < .95 && tryRoadVisit(sim, s, t, map, [], s.direction, s.progress, characterScale,
            { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) }, true)) break
        }
        const grouped = s.partyId !== undefined
        // A hungry traveler may consider a shrine ahead on their own route.
        // Never turn them back toward a junction they have already passed.
        const renown = sim.shrineRenown + sim.visits * sim.balance.rules.visitRenown
        const ahead = map.site ? s.direction * (map.site.junction - s.progress) : -1
        const shelter = !grouped && !!map.site && !s.track && s.activity !== "fleeing" && s.visitCooldown <= 0 &&
          Math.min(s.hunger, s.thirst) < hospitalityNeedThreshold(renown, sim.balance) && ahead >= 0 && ahead <= 12
        if (!grouped && (s.activity === "walking" || s.activity === "seeking") && !needsParking && !s.track && !s.roadShortcut &&
          s.stamina > CAMP_STAMINA_THRESHOLD && Math.min(s.hunger, s.thirst) >= SERVING_THRESHOLD &&
          startSeatRest(sim, s, map, null)) break
        if (s.activity === "fleeing") {
          s.fleeTimer -= dt
          if (s.fleeTimer <= 0) s.activity = "walking"
        }
        const roadCustomer = (s.activity === "walking" || s.activity === "seeking") && !s.track && !s.roadShortcut &&
          !isVendor && t.type.id !== "knight" && s.visitCooldown <= 0
        const nearbyTown = roadCustomer ? map.towns?.find(town => Math.abs(town.junction - s.progress) <= 3) : undefined
        const townCounter = nearbyTown ? counters.find(b => b.id === nearbyTown.tavernId) : undefined
        // An unhappy walker chooses company over the bank, even when thirsty.
        // Keep the same local town reach and only approach a shrine still ahead.
        if (roadCustomer && s.happiness < HAPPINESS_THRESHOLD && s.gold >= DRINK_PRICE) {
          const taverns = counters.filter(b => b.buildType === "tavern" &&
            (b.id === townCounter?.id || (b.owner !== "independent" && ahead >= 0 && ahead <= 3)))
          if (startTavernTrip(sim, s, map, taverns, null)) break
        }
        if (dt > 0 && !needsParking && (s.activity === "walking" || s.activity === "seeking") &&
          startBreadTrip(sim, s, map, almsTables, currentRoutePoint(map, s))) break
        // If content, penniless, or unable to get a table, use reachable free water.
        if (dt > 0 && !needsParking && s.activity !== "fleeing" &&
          startWaterTrip(sim, s, map, waterSources, currentRoutePoint(map, s))) break
        if (dt > 0 && (s.activity === "walking" || s.activity === "seeking") && !isVendor && startNaturalWaterTrip(s, map)) break
        if (townCounter && Math.min(s.hunger, s.thirst) < SERVING_THRESHOLD &&
          startTavernTrip(sim, s, map, [townCounter], null)) break
        // A completed, unclaimed stall draws a vendor even before the shrine
        // has a reputation or the enclave has houses. Reserve its cart bay and
        // counter together, then let the keeper visit the shrine on foot.
        if (isVendor && s.activity !== "fleeing" && !s.employer && !s.track && ahead >= 0 && ahead <= 6 && !s.shrineParking &&
          s.marketCheck !== Math.floor(s.progress)) {
          s.marketCheck = Math.floor(s.progress)
          const home = findHome(sim, s, map)
          const puller = cartLoadout(s.id).puller
          const initial = s.cartPose ?? roadCartPose(map, s.progress, s.direction, -cartOffset(puller) * characterScale, characterScale)
          for (const stall of sim.buildings.filter(b => b.owner !== "independent" && BUILDING_KINDS[b.kind].vendorKept && isComplete(b) && staffOf(sim, b.id).length === 0)) {
            const parking = marketParking(map, stall, initial, puller, characterScale, parkingContext(sim, s, characterScale))
            if (!parking) continue
            // Reserve the walking job only after both the drive and the walk
            // from the bay to the counter are known to be possible.
            const keeper = { ...s, ...parking.parked.hitch, workSlot: 0 }
            if (!assignBuildingTask(keeper, map, "work", stall.id)) continue
            s.buildingTask = keeper.buildingTask
            s.workSlot = 0
            s.home = home
            s.employer = stall.id
            s.jobSlot = 0
            s.jobless = false
            s.marketParking = parking
            s.stallRoute = undefined
            s.pasture = undefined
            s.spot = null
            s.activity = "toParking"
            break
          }
          if (s.marketParking) break
        }
        // A vendor whose walking stint is up pulls off to the side of the path.
        if (isVendor && !shelter && !s.track) {
          s.timer -= dt
          if (s.timer <= 0) {
            const puller = cartLoadout(s.id).puller
            const pitch = stallParking(map, s, s.progress, s.direction, -cartOffset(puller) * characterScale, characterScale, puller, parkingContext(sim, s, characterScale))
            if (pitch) {
              s.stallRoute = pitch
              s.spot = { ...pitch.park, y: surfaceHeight(map, worldToTileX(map, pitch.park.x), worldToTileZ(map, pitch.park.z)) }
              startOffRoadWalk(s, "toShop")
              break
            }
            s.timer = 5
          }
        }
        if (!grouped && s.activity === "walking" && !shelter && !s.track && !isVendor && (s.beggar ? s.stamina > CAMP_STAMINA_THRESHOLD : Math.min(s.hunger, s.thirst, s.stamina) > 20)) {
          if (s.beggar) {
            s.timer -= dt
            if (s.timer <= 0) {
              const spot = roadsideSpot(sim, s, map, reservations)
              if (spot) { s.spot = spot; startOffRoadWalk(s, "toBegging"); break }
              s.timer = GAME_HOUR_SECONDS
            }
          } else if (t.type.id === "minstrel") {
            s.timer -= dt
            if (s.timer <= 0) {
              const spot = roadsideSpot(sim, s, map, reservations)
              if (spot) { s.spot = spot; startOffRoadWalk(s, "toPerformance"); break }
              s.timer = GAME_HOUR_SECONDS
            }
          } else if (s.musicCooldown === 0) {
            const performer = musicians.firstWithin(s.x, s.z, 4, ({ state }) =>
              state.activity === "performing" && !state.praying && (listeners.get(state.id) ?? 0) < 6)?.state
            if (performer) {
              s.musicCooldown = 2 * GAME_HOUR_SECONDS
              if (nextRoll(s) < 0.65) {
                const spot = roadsideSpot(sim, s, map, reservations, performer)
                if (spot) {
                  if (s.musicVisit) listeners.set(s.musicVisit.performerId, (listeners.get(s.musicVisit.performerId) ?? 1) - 1)
                  s.musicVisit = { performerId: performer.id, cycle: performer.cycle, spot }
                  listeners.set(performer.id, (listeners.get(performer.id) ?? 0) + 1)
                  startOffRoadWalk(s, "toListen")
                  break
                }
              }
            }
          }
        }
        if (!grouped && s.activity === "walking" && !shelter && !s.track && !isVendor && !s.beggar && s.gold >= 1 &&
          Math.min(s.hunger, s.thirst, s.stamina) > 20) {
          const beggar = beggars.firstWithin(s.x, s.z, 3, ({ state }) => state.beggar === true && state.activity === "begging" && !state.praying &&
            s.almsEncounters?.[state.id] !== state.cycle)?.state
          if (beggar) {
            // One choice per pitch: standing nearby must not reroll generosity every frame.
            ;(s.almsEncounters ??= {})[beggar.id] = beggar.cycle
            if (nextRoll(s) < 0.05 + 0.85 * Math.max(0, Math.min(100, s.piety)) / 100) {
              const spot = roadsideSpot(sim, s, map, reservations, beggar)
              if (spot) {
                s.almsVisit = { beggarId: beggar.id, cycle: beggar.cycle, spot }
                startOffRoadWalk(s, "toAlms")
                break
              }
            }
          }
        }
        // Nobody goes shopping from the middle of the dark forest: on a track
        // they trudge on hungry until they rejoin the road.
        if (!grouped && s.activity === "walking" && !shelter && !isVendor && !s.track && (s.hunger <= 0 || s.thirst <= 0)) {
          s.activity = "seeking"
          s.targetId = null
        }

        let direction = s.direction
        let haste = s.activity === "fleeing" ? FLEE_HASTE : 1
        if (s.activity === "seeking" && !shelter) {
          // Only pursue road traders or an open roadside stall. Settled keepers
          // and shrine visitors retain their old road progress while off-road;
          // chasing it leaves customers pacing at the enclave entrance forever.
          // Settled counters are reached through startTavernTrip instead.
          let vendor: SimTraveler | undefined
          let nearestDistance = Infinity
          for (const candidate of vendors) {
            if (candidate.employer || candidate.track || candidate.roadShortcut || candidate.praying ||
              (candidate.activity !== "walking" && candidate.activity !== "vending")) continue
            const distance = Math.abs(candidate.progress - s.progress)
            if (distance < nearestDistance) { nearestDistance = distance; vendor = candidate }
          }

          if (vendor) {
            s.targetId = vendor.id
            if (vendor.activity === "vending" && vendor.stallRoute && !s.track) {
              const entrance = vendor.stallRoute.entranceProgress
              const remaining = entrance - s.progress, step = worldSpeed * SEEK_HASTE * dt
              s.progress += Math.sign(remaining) * Math.min(Math.abs(remaining), step)
              const at = currentRoutePoint(map, s)
              s.x = at.x; s.y = at.y; s.z = at.z
              if (Math.abs(remaining) <= step) {
                const front = vendor.stallRoute.frontage
                s.customerVisit = { vendorId: vendor.id, road: at, frontage: { ...front, y: surfaceHeight(map, worldToTileX(map, front.x), worldToTileZ(map, front.z)) } }
                startCustomerWalk(s, "toStall")
              }
              break
            }
            const range = vendor.activity === "vending" ? STALL_TRADE_RANGE : TRADE_RANGE
            if (Math.hypot(vendor.x - s.x, vendor.z - s.z) <= range) {
              if (s.hunger <= BUY_THRESHOLD) {
                pay(s, vendor, FOOD_PRICE)
                s.hunger = 100
              }
              if (s.thirst <= BUY_THRESHOLD) {
                pay(s, vendor, WINE_PRICE)
                s.thirst = 100
              }
              s.activity = "walking"
              s.targetId = null
              break
            }
            direction = vendor.progress >= s.progress ? 1 : -1
            haste = SEEK_HASTE
          } else {
            // Resume the journey, including wrapping at the map edge. Empty
            // needs will prompt another look for an available vendor next step.
            s.activity = "walking"
            s.targetId = null
          }
        }

        if (s.track) {
          // On a track: walk it to the far end, then rejoin the road there.
          const track = map.shortcuts![s.track.index]
          const last = track.tiles.length - 1
          const before = Math.floor(s.track.progress)
          const next = s.track.progress + direction * worldSpeed * haste * dt
          if (next >= last || next <= 0) {
            s.progress = direction === 1 ? track.exit : track.entry
            s.track = null
          } else {
            s.track.progress = next
            const tile = Math.floor(next)
            if (tile !== before && s.activity === "walking") {
              meetTrouble(sim, s, t, map, track.tiles[tile])
            }
          }
          stepLane(s, s.activity === "fleeing" ? s.direction : direction, worldSpeed * haste * dt)
          const at = currentRoutePoint(map, s)
          s.x = at.x
          s.y = at.y
          s.z = at.z
          break
        }

        // Plan before offering a visit: a diversion can cross the shrine's
        // junction without ever standing on that now-covered road tile.
        let diversion: WalkingShortcut | null = null
        if (dt > 0) {
          const check = Math.floor(s.progress) * 2 + (direction === 1 ? 1 : 0)
          if (s.diversionCheck !== check || s.diversionBuildings !== map.buildings) {
            s.diversionCheck = check
            s.diversionBuildings = map.buildings
            if (s.convoy) {
              const puller = cartLoadout(s.id).puller
              const initial = s.cartPose ?? roadCartPose(map, s.progress, direction, -cartOffset(puller) * characterScale, characterScale)
              diversion = cartRoadDiversion(map, initial, s.progress, direction, puller, characterScale, () => parkingContext(sim, s, characterScale))
            } else diversion = findRoadDiversion(map, blockedRoad(map), { x: s.x, z: s.z }, s.progress, direction,
              p => roadWorldPoint(map, p, s.lane))
          }
        }
        const site = map.site
        if (!grouped && site && site.branch.length >= 2 && s.activity !== "fleeing" && s.visitCooldown <= 0) {
          const distance = ((direction * (site.junction - s.progress)) % length + length) % length
          const crossingTile = Math.floor(s.progress) !== Math.floor(s.progress + direction * worldSpeed * haste * dt)
          const bypassesJunction = diversion !== null && direction * (site.junction - s.progress) >= 0
            && direction * (site.junction - diversion.end) < 0
          // Riders and convoys plan their stop in advance: the field by the shrine
          // first, else a verge before the fork. Pedestrians whose detour bypasses
          // the turning leave from this clear road tile and return here.
          if (distance <= worldSpeed * haste * dt || bypassesJunction || (needsParking && distance <= 12 && crossingTile)) {
            const leaveHere = needsParking || bypassesJunction
            const from = leaveHere ? { x: worldToTileX(map, s.x), z: worldToTileZ(map, s.z) } : undefined
            if (tryRoadVisit(sim, s, t, map, counters, direction, leaveHere ? s.progress : site.junction,
              characterScale, from)) break
          }
        }
        if (diversion) {
          s.roadShortcut = diversion
          stepRoadShortcut(s, map, worldSpeed * dt)
          break
        }
        if (!grouped && dt > 0 && s.activity === "walking" && !needsParking && map.footpaths) {
          const check = Math.floor(s.progress) * 2 + (direction === 1 ? 1 : 0)
          if (s.shortcutCheck !== check) {
            s.shortcutCheck = check
            s.roadShortcut = takeRoadShortcut(map, s.progress, direction, s.lane,
              (p, lane) => roadWorldPoint(map, p, lane),
              exploresRoadShortcut(ordinal, s.cycle, map.seed ?? 0, roadWalkerCount), sim.time * GAME_DAY_SECONDS) ?? undefined
            if (s.roadShortcut) { stepRoadShortcut(s, map, worldSpeed * dt); break }
          }
        }
        const next = s.convoy ? advanceCartProgress(map, s.progress, direction * worldSpeed * haste * dt)
          : s.progress + direction * worldSpeed * haste * dt
        // Walkers wrap at the map edges (leave east, arrive west); seekers
        // clamp — their target is on the road, never beyond it.
        const before = Math.floor(s.progress)
        s.progress =
          s.activity === "seeking"
            ? Math.max(0, Math.min(length, next))
            : ((next % length) + length) % length
        if (s.activity !== "seeking" && (next < 0 || next >= length) && canLeaveMap(sim, s)) { leaveMap(sim, [s], identities); continue }
        const after = Math.floor(s.progress)
        if (after !== before && s.activity === "walking") {
          // A new road tile: a track mouth to consider, or trouble to meet.
          const mouth = (map.shortcuts ?? []).findIndex(
            (sc) => (direction === 1 ? sc.entry : sc.exit) === after,
          )
          if (!grouped && mouth >= 0 && takesTrack(routeState(t, s), nextRoll(s))) {
            s.track = {
              index: mouth,
              progress: direction === 1 ? 0 : map.shortcuts![mouth].tiles.length - 1,
            }
          } else {
            meetTrouble(sim, s, t, map, map.road[after])
          }
        }
        stepLane(s, s.activity === "fleeing" ? s.direction : direction, worldSpeed * haste * dt)
        const at = currentRoutePoint(map, s)
        s.x = at.x
        s.y = at.y
        s.z = at.z
        break
      }

      case "toBegging": {
        if (stepOffRoadWalk(s, s.spot!, worldSpeed, dt, map)) {
          s.activity = "begging"
          s.timer = (6 + roll(s.id, s.cycle + 950) * 4) * GAME_HOUR_SECONDS
        }
        break
      }
      case "begging": {
        s.timer -= dt
        if (s.timer <= 0 || s.stamina <= CAMP_STAMINA_THRESHOLD) {
          s.cycle++
          startOffRoadWalk(s, "fromBegging")
        }
        break
      }
      case "toAlms": {
        if (!availableBeggar(sim, s) || Math.min(s.hunger, s.thirst, s.stamina) <= 10) {
          startOffRoadWalk(s, "fromAlms"); break
        }
        if (stepOffRoadWalk(s, s.almsVisit!.spot, worldSpeed, dt, map)) {
          s.activity = "givingAlms"; s.timer = 1
        }
        break
      }
      case "givingAlms": {
        s.timer -= dt
        const beggar = availableBeggar(sim, s)
        if (s.timer <= 0 || !beggar) {
          if (beggar) donate(sim, s, beggar)
          startOffRoadWalk(s, "fromAlms")
        }
        break
      }
      case "fromBegging":
      case "fromAlms": {
        if (stepOffRoadWalk(s, currentRoutePoint(map, s), worldSpeed, dt, map) || strandedOffRoad(s)) {
          if (s.activity === "fromBegging") s.timer = beggarWalkSeconds(s.id, s.cycle)
          s.activity = "walking"; s.spot = null; s.walkFrom = null; s.almsVisit = undefined
        }
        break
      }
      case "toPerformance": {
        if (stepOffRoadWalk(s, s.spot!, worldSpeed, dt, map)) {
          s.activity = "performing"
          s.timer = (2 + roll(s.id, s.cycle + 500) * 2) * GAME_HOUR_SECONDS
        }
        break
      }
      case "performing": {
        s.timer -= dt
        if (s.timer <= 0 || Math.min(s.hunger, s.thirst, s.stamina) <= 10) finishPerformance(s)
        break
      }
      case "toListen": {
        if (!availablePerformance(sim, s) || Math.min(s.hunger, s.thirst, s.stamina) <= 10) {
          startOffRoadWalk(s, "fromListening"); break
        }
        if (stepOffRoadWalk(s, s.musicVisit!.spot, worldSpeed, dt, map)) {
          s.activity = "listening"; s.timer = 1 + roll(s.id, s.rolls + 700)
        }
        break
      }
      case "listening": {
        s.timer -= dt
        const performer = availablePerformance(sim, s)
        if (s.timer <= 0 || !performer || Math.min(s.hunger, s.thirst, s.stamina) <= 10) {
          if (s.timer <= 0 && performer && nextRoll(s) < 0.4) donate(sim, s, performer)
          startOffRoadWalk(s, "fromListening")
        }
        break
      }
      case "fromPerformance":
      case "fromListening": {
        if (stepOffRoadWalk(s, currentRoutePoint(map, s), worldSpeed, dt, map) || strandedOffRoad(s)) {
          if (s.activity === "fromPerformance") s.timer = minstrelWalkSeconds(s.id, s.cycle)
          if (s.musicVisit) listeners.set(s.musicVisit.performerId, (listeners.get(s.musicVisit.performerId) ?? 1) - 1)
          s.activity = "walking"; s.spot = null; s.walkFrom = null; s.musicVisit = undefined
          s.musicCooldown = 2 * GAME_HOUR_SECONDS
        }
        break
      }

      case "toStall": {
        const visit = s.customerVisit!, vendor = sim.travelers.get(visit.vendorId)
        if (!vendor || vendor.activity !== "vending") { startCustomerWalk(s, "fromStall"); break }
        if (stepOffRoadWalk(s, visit.frontage, worldSpeed, dt, map)) { s.activity = "browsing"; s.timer = 2 }
        break
      }
      case "browsing": {
        const vendor = sim.travelers.get(s.customerVisit!.vendorId)
        s.timer = Math.max(0, s.timer - dt)
        if (s.timer === 0 || !vendor || vendor.activity !== "vending") {
          if (vendor?.activity === "vending") {
            if (s.hunger <= BUY_THRESHOLD) { pay(s, vendor, FOOD_PRICE); s.hunger = 100 }
            if (s.thirst <= BUY_THRESHOLD) { pay(s, vendor, WINE_PRICE); s.thirst = 100 }
          }
          startCustomerWalk(s, "fromStall")
        }
        break
      }
      case "fromStall": {
        if (stepOffRoadWalk(s, s.customerVisit!.road, worldSpeed, dt, map) || strandedOffRoad(s)) {
          s.activity = "walking"; s.customerVisit = undefined; s.walkFrom = null
        }
        break
      }

      case "toShop": {
        if (stepStallWalk(map, s, false, worldSpeed * dt)) {
          s.activity = "openingShop"
          s.timer = SHOP_SECONDS
          if (cartLoadout(s.id).puller !== "hand") {
            s.pasture = createPasture(s, s.stallRoute?.obstacles, animalClearance(cartLoadout(s.id).puller, characterScale), s.stallRoute?.heading ?? 0)
          }

        }
        break
      }

      case "openingShop": {
        s.timer = Math.max(0, s.timer - dt)
        if (s.timer === 0) { s.activity = "vending"; s.keeperTime = 0; s.timer = vendShopSeconds(s.id, s.cycle) }
        break
      }
      case "packingShop": {
        s.timer = Math.max(0, s.timer - dt)
        if (s.timer === 0 && (!s.pasture || s.pasture.ready)) {
          s.pasture = undefined
          startOffRoadWalk(s, "fromShop")
        }
        break
      }
      case "vending": {
        // Finish the keeper's short return walk before unloading the site.
        s.keeperTime = (s.keeperTime ?? 0) + dt
        s.timer -= dt
        const keeperHome = keeperRoutine(s.keeperTime, cartLoadout(s.id).puller, characterScale, personWalkStride(populationDesign(t.type, travelerAppearance(map.seed ?? 0, t.id).variant)) * characterScale).atHome
        if (s.timer <= 0 && keeperHome) {
          s.cycle++
          if (s.spot) {
            s.activity = "packingShop"
            s.timer = SHOP_SECONDS
          } else {
            s.timer = vendWalkSeconds(s.id, s.cycle)
            s.activity = "walking"
          }
        }
        break
      }

      case "fromShop": {
        if (stepStallWalk(map, s, true, worldSpeed * dt)) {
          if (s.stallRoute) s.progress = s.stallRoute.returnProgress
          s.stallRoute = undefined
          s.activity = "walking"
          s.spot = null
          s.walkFrom = null
          s.timer = vendWalkSeconds(s.id, s.cycle)
        }
        break
      }

    }
    finishConvoyMove(s, transportBefore, map, characterScale)
    reservations.update(s)
    // Later animals in this tick must see a stall that just opened or packed up.
    if (deployedStall(s) !== previousStall) pastureObstacles = undefined
  }
  // Catch wages and other credits even when the recipient already took their turn.
  for (const s of sim.travelers.values()) {
    if (s.gold > 0) s.goldlessSeconds = 0
    recoverFromBegging(s)
  }
  if (dt > 0) {
    const from = { x: 0, z: 0 }
    const nearbyBuildings = buildingSpatialQuery(map.buildings)
    for (let i = 0; i < travelers.length; i++) {
      const traveler = travelers[i], to = sim.travelers.get(traveler.id)
      // Vendors record their rendered driver and axle contacts separately.
      if (!to || to.convoy || to.cycle !== previousPositions[i * 3 + 2]) continue
      let weight = traveler.type.id === "knight" && knightMounted(to.activity, to.horseRest) ? HEAVY_PATH_WEAR : 1
      if (to.partyCarried) {
        // A company wears the road once, charged to its head for everyone it moved.
        const party = sim.parties.get(to.partyId!)
        if (!party || party.members[0] !== to.id) continue
        weight = party.carried
      }
      from.x = previousPositions[i * 3]; from.z = previousPositions[i * 3 + 1]
      recordWalkingPath(sim.footpaths, map, from, to, weight, nearbyBuildings)
    }
  }
  })
}
