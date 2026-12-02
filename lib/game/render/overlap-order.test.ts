import { describe, expect, it } from "vitest"
import { groundFront, overlapBiases, overlapDrawOrder, OVERLAP_CLEARANCE, type OverlapParticipant } from "./overlap-order"

const figure = (distance: number, order = 1, change: Partial<OverlapParticipant> = {}): OverlapParticipant =>
  ({ left: -.5, right: .5, bottom: 0, top: 1, near: distance - .3, far: distance + .2, distance, order, ...change })
const separated = (p: OverlapParticipant[], biases: Float32Array, front: number, back: number) =>
  expect(p[front].far - biases[front]).toBeLessThan(p[back].near - biases[back])

describe("projected sprite ordering", () => {
  it("leaves disjoint silhouettes and already separated depths alone", () => {
    expect([...overlapBiases([figure(10), figure(10, 2, { left: .6, right: 1 }), figure(10, 3, { bottom: 2, top: 3 })])]).toEqual([0, 0, 0])
    expect([...overlapBiases([figure(10), figure(8)])]).toEqual([0, 0])
  })
  it("uses measured pose thickness and existing separation", () => {
    const p = [figure(10), figure(9.9)]
    const b = overlapBiases(p)
    expect(b[0]).toBe(0); expect(b[1]).toBeCloseTo(.4 + OVERLAP_CLEARANCE)
    separated(p, b, 1, 0)
  })
  it("orders the end of a long animal or cart crossing a walker", () => {
    const p = [figure(10, 1, { left: -2, right: 2, near: 8.5, far: 11 }), figure(9.9, 2, { left: 1.5, right: 1.8 })]
    separated(p, overlapBiases(p), 1, 0)
  })
  it("propagates corrections to a third silhouette outside the first one's bounds", () => {
    const p = [figure(10, 1, { left: -2, right: -.2 }), figure(9.9), figure(9.8, 3, { left: .2, right: 2 })]
    const b = overlapBiases(p)
    separated(p, b, 1, 0); separated(p, b, 2, 1)
  })
  it("breaks equal anchor depths by stable draw order and ignores input order", () => {
    const p = [figure(10, 3), figure(10, 1), figure(10, 2)]
    const b = overlapBiases(p)
    separated(p, b, 0, 2); separated(p, b, 2, 1)
    expect([...overlapBiases([p[2], p[0], p[1]])]).toEqual([b[2], b[0], b[1]])
  })
  it("reuses and clears output storage", () => {
    const out = new Float32Array(4).fill(99)
    expect(overlapBiases([figure(10), figure(10, 2)], out)).toBe(out)
    overlapBiases([figure(10)], out); expect(out[0]).toBe(0)
  })
})

it("keeps one global order through overlapping chains, regardless of visitation", () => {
  const p = [figure(10, 1, { left: -2, right: 0 }), figure(9, 2, { left: -1, right: 1 }), figure(8, 3, { left: 0, right: 2 })]
  const expected = overlapBiases(p)
  for (const order of [[2, 1, 0], [1, 0, 2], [1, 2, 0]]) {
    expect([...overlapBiases(order.map(i => p[i]))]).toEqual(order.map(i => expected[i]))
  }
})

/** Screen X runs along world X and camera distance along world Z. */
const ground = (x0: number, d0: number, x1 = x0, d1 = d0, side = 0) => ({ x0, d0, x1, d1, gx0: x0, gz0: d0, gx1: x1, gz1: d1, side })
// A cart whose front end, at screen right, is a whole unit nearer than its axle.
const cart = () => figure(10, 16, { left: -1.5, right: 1.5, near: 8.6, far: 11.2, footprint: ground(-1, 11, 1, 9, .35) })

describe("long bodies sort by the ground they cover", () => {
  it("draws a cart's near end over a walker beside it whose sort point is nearer than the axle", () => {
    const p = [cart(), figure(9.8, 32, { left: .5, right: 1.1, footprint: ground(.8, 9.8) })]
    expect(groundFront(p[0], p[1])).toBe(true)
    const b = overlapBiases(p)
    separated(p, b, 0, 1)
    expect(overlapDrawOrder(p)).toEqual([1, 0])
  })
  it("leaves upright figures, one team's parts and riders inside a body in rail order", () => {
    const walker = (distance: number, order: number, x = .8) => figure(distance, order, { footprint: ground(x, distance) })
    expect(groundFront(walker(9, 32), walker(10, 48))).toBeUndefined()
    expect(groundFront(cart(), walker(9.8, 19))).toBeUndefined()
    expect(groundFront(cart(), walker(10.05, 32, 0))).toBeUndefined()
    expect(groundFront(cart(), figure(9.8, 32))).toBeUndefined()
  })
  it("compares facing ends of bodies that share no screen column", () => {
    const clear = figure(10, 32, { footprint: ground(1.4, 8.8) }), beside = figure(10, 32, { footprint: ground(1.4, 9.4) })
    expect(groundFront(cart(), clear)).toBe(false)
    expect(groundFront(cart(), beside)).toBe(true)
  })
  it("draws every figure once when a ground correction closes a cycle", () => {
    // Cart over walker by ground; walker over the cart's driver by rail; driver over its own cart by rail.
    const p = [cart(), figure(9.8, 48, { footprint: ground(.8, 9.8) }), figure(9.9, 19, { footprint: ground(.5, 9.9) })]
    expect(new Set(overlapDrawOrder(p)).size).toBe(3)
    expect([...overlapBiases(p)].every(Number.isFinite)).toBe(true)
  })
})
