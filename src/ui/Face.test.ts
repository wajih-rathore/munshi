import { describe, expect, it } from "vitest";
import { faceTone, initials } from "./Face";

describe("faces", () => {
  it("takes the first letters of the first and last words", () => {
    expect(initials("Ali Aan")).toBe("AA");
    expect(initials("  wajih ")).toBe("W");
    expect(initials("MUHAMMAD ZAHID TRADERS")).toBe("MT");
    expect(initials("")).toBe("");
  });

  it("gives a name the same tone every time, within the six tones", () => {
    expect(faceTone("Ali Aan")).toBe(faceTone(" ali aan"));
    expect(faceTone("Sagar Mehmood")).toBeGreaterThanOrEqual(0);
    expect(faceTone("Sagar Mehmood")).toBeLessThan(6);
  });
});
