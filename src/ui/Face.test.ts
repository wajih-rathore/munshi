import { describe, expect, it } from "vitest";
import { faceTone, initials } from "./Face";

describe("faces", () => {
  it("takes the first letters of the first and last words", () => {
    expect(initials("Ali Khan")).toBe("AK");
    expect(initials("  hamza ")).toBe("H");
    expect(initials("MUHAMMAD BILAL TRADERS")).toBe("MT");
    expect(initials("")).toBe("");
  });

  it("gives a name the same tone every time, within the six tones", () => {
    expect(faceTone("Ali Khan")).toBe(faceTone(" ali khan"));
    expect(faceTone("Ali Raza")).toBeGreaterThanOrEqual(0);
    expect(faceTone("Ali Raza")).toBeLessThan(6);
  });
});
