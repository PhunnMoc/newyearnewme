"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

const FALLBACK_YEAR = 2026;
let cachedClientNow: Date | null = null;

function subscribeNoop() {
  return () => {};
}

function getClientNow(): Date {
  if (!cachedClientNow) {
    cachedClientNow = new Date();
  }
  return cachedClientNow;
}

function getServerNow(): Date | null {
  return null;
}

export function useClientNow(): Date | null {
  return useSyncExternalStore(subscribeNoop, getClientNow, getServerNow);
}

interface YearContextValue {
  year: number;
  setYear: (year: number) => void;
  availableYears: number[];
}

const YearContext = createContext<YearContextValue | null>(null);

export function YearProvider({ children }: { children: ReactNode }) {
  const clientNow = useClientNow();
  const baseYear = clientNow ? clientNow.getFullYear() : FALLBACK_YEAR;
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const year = selectedYear ?? baseYear;
  const availableYears = [baseYear - 1, baseYear, baseYear + 1, baseYear + 2];

  return (
    <YearContext.Provider
      value={{ year, setYear: setSelectedYear, availableYears }}
    >
      {children}
    </YearContext.Provider>
  );
}

export function useYear(): YearContextValue {
  const ctx = useContext(YearContext);
  if (!ctx) throw new Error("useYear must be used inside YearProvider");
  return ctx;
}
