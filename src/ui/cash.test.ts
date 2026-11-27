import { describe, expect, it } from "vitest";
import { addNote, groupPile, pileTotal, takeOne, type Pile } from "./cash";

describe("count it like cash", () => {
  it("builds 11,000 from 5000, 5000, 1000", () => {
    const pile = ([5000, 5000, 1000] as const).reduce<Pile>(addNote, []);
    expect(pileTotal(pile)).toBe(11000);
    expect(groupPile(pile)).toEqual([
      { note: 5000, count: 2 },
      { note: 1000, count: 1 },
    ]);
  });

  it("groups biggest note first whatever the tap order", () => {
    expect(groupPile([10, 1000, 10, 500]).map((g) => g.note)).toEqual([1000, 500, 10]);
  });

  it("takes away the last note tapped, and is safe on an empty pile", () => {
    expect(takeOne([5000, 100])).toEqual([5000]);
    expect(takeOne([])).toEqual([]);
    expect(pileTotal([])).toBe(0);
  });

  it("never mutates the pile it was given", () => {
    const pile = [100] as const;
    addNote(pile, 50);
    takeOne(pile);
    expect(pile).toEqual([100]);
  });
});
