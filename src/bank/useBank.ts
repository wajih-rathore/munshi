"use client";
import { useEffect, useState } from "react";
import { loadBank, type BankData } from "./api";

// Last-known data, kept across client navigations so returning to a screen shows numbers at once (no spinners).
let lastKnown: BankData | null = null;

/** Bank data for the host screens: last-known values (null on a cold load), refreshed on every mount. */
export function useBank(): BankData | null {
  const [data, setData] = useState(lastKnown);
  useEffect(() => {
    let live = true;
    loadBank().then((fresh) => {
      lastKnown = fresh;
      if (live) setData(fresh);
    });
    return () => {
      live = false;
    };
  }, []);
  return data;
}
