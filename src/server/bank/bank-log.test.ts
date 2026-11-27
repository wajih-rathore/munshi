// The QR title fetch (real parser, demo payloads from public/demo/qr/README.md) and which reads reach the bank log.
import { beforeEach, describe, expect, it } from "vitest";
import * as summary from "@/app/api/bank/summary/route";
import * as transactions from "@/app/api/bank/transactions/route";
import { listEvents } from "@/server/events";
import { getStore } from "@/server/store/store";
import { get } from "@/server/testing/http";
import { getBank, VERBI_CLIENT_HEADER } from "./adapter";
import { seed } from "./seed";

const P2P_ALI_KHAN = "0002020102110202300312Sahulat Bank0424PK98SAHL01002345000045211004E4B0";
const MERCHANT =
  "00020101021227420010A0000007360124PK69SAHL010023450000911752045411530358654071200.005802PK5915Al-Madina Store6006Lahore62120108INV-004263045CFA";

const bankEvents = async () => (await listEvents(0, "bank")).map((e) => ({ type: e.type, payload: e.payload }));

beforeEach(async () => {
  await getStore().clear();
  await seed(getStore());
});

describe("QR title fetch", () => {
  it("names a P2P code by its IBAN's account title, logging only the last 4 digits", async () => {
    const qr = await getBank().resolveQr(P2P_ALI_KHAN);
    expect(qr).toMatchObject({ valid: true, kind: "p2p", payeeName: "Ali Khan" });
    const fetch = (await bankEvents()).find((e) => e.type === "title.fetch");
    expect(fetch?.payload).toMatchObject({ accountTail: "4521", result: "found" });
    expect(JSON.stringify(await bankEvents())).not.toContain("PK98SAHL");
  });

  it("keeps a merchant code's own name and fetches nothing", async () => {
    expect(await getBank().resolveQr(MERCHANT)).toMatchObject({ valid: true, payeeName: "Al-Madina Store" });
    expect((await bankEvents()).map((e) => e.type)).toEqual(["qr.resolve"]);
  });

  it("leaves an unknown IBAN unnamed", async () => {
    await getStore().set("bank:payees", []);
    expect((await getBank().resolveQr(P2P_ALI_KHAN)).payeeName).toBeUndefined();
    expect((await bankEvents()).at(-1)?.payload).toMatchObject({ result: "not_found" });
  });
});

describe("balance and history reads", () => {
  const verbi = (path: string) => new Request(get(path), { headers: { [VERBI_CLIENT_HEADER]: "1" } });

  it("are logged for the Verbi client only, not for the host app or the console", async () => {
    await summary.GET(get("/api/bank/summary"));
    await transactions.GET(get("/api/bank/transactions"));
    expect(await bankEvents()).toEqual([]);
    await summary.GET(verbi("/api/bank/summary"));
    await transactions.GET(verbi("/api/bank/transactions?count=3"));
    expect((await bankEvents()).map((e) => e.type)).toEqual(["balance.inquiry", "history.inquiry"]);
  });
});
