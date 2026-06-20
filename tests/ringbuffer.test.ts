import { describe, it, expect } from "vitest";
import { RingBuffer } from "../src/render/ringbuffer";

describe("RingBuffer", () => {
  it("retains items in order up to capacity", () => {
    const rb = new RingBuffer<number>(3);
    rb.push(1);
    rb.push(2);
    expect(rb.toArray()).toEqual([1, 2]);
  });
  it("overwrites the oldest past capacity", () => {
    const rb = new RingBuffer<number>(3);
    [1, 2, 3, 4, 5].forEach((n) => rb.push(n));
    expect(rb.toArray()).toEqual([3, 4, 5]);
  });
  it("returns undefined out of range and clears", () => {
    const rb = new RingBuffer<number>(2);
    rb.push(7);
    expect(rb.at(5)).toBeUndefined();
    rb.clear();
    expect(rb.length).toBe(0);
  });
  it("rejects a non-positive capacity", () => {
    expect(() => new RingBuffer<number>(0)).toThrow();
  });
});
