import { describe, expect, it } from "vitest";
import { deniedKind } from "./permission";

describe("deniedKind", () => {
  it("site blocked -> tell them to allow it for the site", () => expect(deniedKind("denied")).toBe("deniedBlocked"));
  it("prompt (never shown) -> phone settings", () => expect(deniedKind("prompt")).toBe("deniedPhone"));
  it("query unsupported -> phone settings", () => expect(deniedKind(undefined)).toBe("deniedPhone"));
});
