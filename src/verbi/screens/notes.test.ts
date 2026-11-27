import { describe, expect, it } from "vitest";
import { notesFor } from "./notes";

describe("notesFor", () => {
  it("breaks an amount into the fewest notes, biggest first", () => {
    expect(notesFor(11000)).toEqual([
      { note: 5000, count: 2 },
      { note: 1000, count: 1 },
    ]);
    expect(notesFor(1270)).toEqual([
      { note: 1000, count: 1 },
      { note: 100, count: 2 },
      { note: 50, count: 1 },
      { note: 20, count: 1 },
    ]);
  });

  it("drops what no note covers", () => {
    expect(notesFor(5)).toEqual([]);
    expect(notesFor(15.5)).toEqual([{ note: 10, count: 1 }]);
  });
});
