// The guardian route and phone rules (keyless: MemoryStore).
import { beforeEach, describe, expect, it } from "vitest";
import * as guardian from "@/app/api/account/guardian/route";
import * as reset from "@/app/api/demo/reset/route";
import * as events from "@/app/api/events/route";
import { normalisePhone } from "@/lib/guardian";
import { getStore } from "@/server/store/store";
import { call, get, post } from "@/server/testing/http";

beforeEach(async () => {
  await getStore().clear();
});

const save = (body: unknown) => call(guardian.POST(post("/api/account/guardian", body)));

describe("/api/account/guardian", () => {
  it("is Wajih until someone changes it", async () => {
    expect((await call(guardian.GET())).body).toEqual({ name: "Wajih", face: "f2", phone: null });
  });

  it("saves the guardian, normalises the phone and reads it back", async () => {
    const saved = await save({ name: "  Sana  ", face: "f4", phone: "0300 1234567" });
    expect(saved).toEqual({ status: 200, body: { name: "Sana", face: "f4", phone: "+923001234567" } });
    expect((await call(guardian.GET())).body).toEqual(saved.body);
  });

  it("lets the phone be cleared", async () => {
    expect((await save({ name: "Sana", face: "f4", phone: "" })).body.phone).toBeNull();
  });

  it.each(["12345", "0200-1234567", "+92 300 12345", "+1 415 555 0100", "0300abc4567"])("rejects the phone %s", async (phone) => {
    const res = await save({ name: "Sana", face: "f4", phone });
    expect(res.status).toBe(400);
    expect((await call(guardian.GET())).body.name).toBe("Wajih"); // nothing saved
  });

  it("rejects an empty name and a face that is not on the list", async () => {
    expect((await save({ name: " ", face: "f4", phone: "" })).status).toBe(400);
    expect((await save({ name: "Sana", face: "f1", phone: "" })).status).toBe(400);
    expect((await save({ name: "Sana", face: "../x", phone: "" })).status).toBe(400);
  });

  it("is put back to Wajih by the demo reset, and never reaches the bank events", async () => {
    await save({ name: "Sana", face: "f4", phone: "03001234567" });
    expect(JSON.stringify((await call(events.GET(get("/api/events")))).body)).not.toContain("3001234567");
    await call(reset.POST());
    expect((await call(guardian.GET())).body.name).toBe("Wajih");
  });
});

describe("normalisePhone", () => {
  it("accepts 03XXXXXXXXX and +923XXXXXXXXX, with spaces or dashes", () => {
    for (const p of ["03001234567", "+923001234567", "0300-123-4567", " +92 300 1234567 "]) expect(normalisePhone(p)).toBe("+923001234567");
  });
});
