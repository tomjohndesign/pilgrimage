import { isPlayerResident } from "./player-color"
import { settlementJob, SETTLEMENT_JOBS } from "./jobs/design"
import type { FoodStock } from "./storage"
import { create } from "zustand"
import { normalizeBuildingRotation, type BuildingRotation } from "./building-rotation"

import type { SimState } from "./sim"
import type { TreeResource, WoodPile } from "./trees/timber"
import type { Monk } from "./monks"
import type { Traveler } from "./travelers"
import { EMPTY_ROAD_CAST, type RoadCast } from "./road-arrivals"

/**
 * Renderer/HUD snapshots of the live sim and active construction tool.
 * Purchases and placed structures belong to useSettlement and its augmented map.
 */
interface BuildState {
  tool: string | null
  rotation: BuildingRotation
  rotateBuilding: (direction: number) => void
  /** Placement indices of trees that have been cut. */
  felled: ReadonlySet<number>
  treeResources: ReadonlyMap<number, TreeResource>
  foodStores: ReadonlyMap<string, FoodStock>
  piles: readonly WoodPile[]
  time: number
  resourceRevision: number
  simulation: SimState | null
  wood: number
  shrineGold: number
  tradeGold: number
  wagesPaid: number
  visits: number
  /** Settlers holding a job in one of the player's own places; the daily payroll. */
  workers: number
  settlers: Monk[]
  joinedMonks: Monk[]
  /** Departures and newcomers on the road; the shell rebuilds the cast from it. */
  roadCast: RoadCast
  syncResources: (sim: SimState, travelers?: readonly Traveler[]) => void
  setTool: (tool: string | null) => void
  setFelled: (felled: ReadonlySet<number>) => void
  reset: () => void
}

const emptyState = () => ({
  tool: null,
  rotation: 0 as BuildingRotation,
  felled: new Set<number>(),
  treeResources: new Map<number, TreeResource>(),
  foodStores: new Map<string, FoodStock>(),
  piles: [] as WoodPile[],
  time: 0,
  resourceRevision: -1,
  simulation: null,
  wood: 0,
  shrineGold: 0,
  tradeGold: 0,
  wagesPaid: 0,
  visits: 0,
  workers: 0,
  settlers: [] as Monk[],
  joinedMonks: [] as Monk[],
  roadCast: EMPTY_ROAD_CAST,
})

export const useBuildStore = create<BuildState>((set) => ({
  ...emptyState(),
  syncResources: (sim, travelers = []) => set((s) => {
    let workers = 0
    const settlers = travelers.flatMap((t) => {
      const live = sim.travelers.get(t.id)
      const job = settlementJob(live?.employer, sim.buildings)
      // Town households work and sleep in independent buildings; only the player's own people are settlers.
      const townResident = !!live?.employer && sim.buildings.find(b => b.id === live.employer)?.owner === "independent"
      if (live?.employer && !townResident) workers++
      return live && (isPlayerResident(live, sim.buildings) || isPlayerResident(live, sim.world.buildings)) ? [{
        id: t.id,
        name: t.name,
        duty: sim.buildings.find(b=>b.id===live.employer)?.kind === "inn" ? "Inn worker" : job ? SETTLEMENT_JOBS[job].label : "Resident",
        attributes: { age: t.attributes.age, piety: live.piety, happiness: live.happiness, skills: t.attributes.skills },
      }] : []
    })
    return {
      simulation: sim,
      joinedMonks: s.simulation === sim && s.joinedMonks.length === sim.joinedMonks.size
        && s.joinedMonks.every(monk => sim.joinedMonks.get(monk.id) === monk) ? s.joinedMonks : [...sim.joinedMonks.values()],
      roadCast: sim.roadCast,
      wood: sim.wood,
      shrineGold: sim.shrineGold,
      tradeGold: sim.tradeGold,
      wagesPaid: sim.wagesPaid,
      visits: sim.visits,
      workers,
      settlers: JSON.stringify(s.settlers) === JSON.stringify(settlers) ? s.settlers : settlers,
      time: sim.time,
      ...(s.foodStores.size !== sim.foodStores.size || Array.from(sim.foodStores).some(([id, stock]) => s.foodStores.get(id) !== stock)
        ? { foodStores: new Map(sim.foodStores) } : {}),
      ...(s.simulation !== sim || s.resourceRevision !== sim.resourceRevision ? {
        resourceRevision: sim.resourceRevision,
        felled: s.simulation === sim && s.felled.size === sim.felled.size ? s.felled : new Set(sim.felled),
        treeResources: new Map(Array.from(sim.treeResources, ([id, tree]) => [id, { ...tree }])),
        piles: Array.from(sim.piles.values(), (pile) => ({ ...pile })),
      } : {}),
    }
  }),
  setTool: (tool) => set((s) => ({ tool, rotation: s.tool === tool ? s.rotation : 0 })),
  rotateBuilding: (direction) => set((s) => s.tool ? { rotation: normalizeBuildingRotation(s.rotation + direction) } : {}),
  setFelled: (felled) => set({ felled }),
  reset: () => set(emptyState()),
}))
