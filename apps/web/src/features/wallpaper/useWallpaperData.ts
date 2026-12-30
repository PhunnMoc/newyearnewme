"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { getFirebaseDb } from "@/lib/firebase/client";
import {
  COLLECTIONS,
  LOCAL_KEYS,
  createDemoGoals,
  createDemoSavings,
  readLocal,
  subscribeLocal,
} from "@/lib/data/storage";
import type { MonthlySavingLog, YearlyGoal } from "@/types/domain";

interface RemoteWallpaperSnapshot {
  uid: string;
  year: number;
  goals: YearlyGoal[];
  savings: MonthlySavingLog[];
  goalsReady: boolean;
  savingsReady: boolean;
}

export interface WallpaperDataResult {
  goals: YearlyGoal[];
  savings: MonthlySavingLog[];
  savingsByMonth: Record<number, MonthlySavingLog>;
  loading: boolean;
  source: "firestore" | "local";
}

function createLocalSnapshotStore<T>(key: string) {
  let cachedRaw: string | null | undefined = undefined;
  let cachedValue: T | null = null;

  const subscribe = (onStoreChange: () => void) =>
    subscribeLocal(key, onStoreChange);

  const getSnapshot = (): T | null => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === cachedRaw) {
        return cachedValue;
      }
      cachedRaw = raw;
      cachedValue = raw === null ? null : readLocal<T | null>(key, null);
      return cachedValue;
    } catch {
      return null;
    }
  };

  const getServerSnapshot = (): T | null => null;

  return { subscribe, getSnapshot, getServerSnapshot };
}

const localGoalsStore = createLocalSnapshotStore<YearlyGoal[]>(LOCAL_KEYS.goals);
const localSavingsStore = createLocalSnapshotStore<MonthlySavingLog[]>(
  LOCAL_KEYS.monthlySavings
);

function sortGoals(goals: YearlyGoal[]): YearlyGoal[] {
  return [...goals].sort((a, b) => {
    if (a.month !== b.month) return a.month - b.month;
    return a.order - b.order;
  });
}

/**
 * Live data hook for Wallpaper Studio.
 * - Authenticated with Firestore configured: realtime `onSnapshot` on
 *   `users/{uid}/goals` and `users/{uid}/monthlySavings` for `year`.
 * - Local Preview mode: reactive `readLocal` + `subscribeLocal` on
 *   `LOCAL_KEYS.goals` / `LOCAL_KEYS.monthlySavings`, seeded with
 *   `createDemoGoals(year)` / `createDemoSavings(year)` when uninitialized.
 */
export function useWallpaperData(year: number): WallpaperDataResult {
  const { user } = useAuth();
  const db = getFirebaseDb();
  const isRemote = Boolean(user && db);

  const localGoalsAll = useSyncExternalStore(
    localGoalsStore.subscribe,
    localGoalsStore.getSnapshot,
    localGoalsStore.getServerSnapshot
  );

  const localSavingsAll = useSyncExternalStore(
    localSavingsStore.subscribe,
    localSavingsStore.getSnapshot,
    localSavingsStore.getServerSnapshot
  );

  const [remote, setRemote] = useState<RemoteWallpaperSnapshot | null>(null);

  useEffect(() => {
    if (!user || !db) return;

    const uid = user.uid;
    const goalsQuery = query(
      collection(db, "users", uid, COLLECTIONS.goals),
      where("year", "==", year)
    );
    const savingsQuery = query(
      collection(db, "users", uid, COLLECTIONS.monthlySavings),
      where("year", "==", year)
    );

    const unsubGoals = onSnapshot(
      goalsQuery,
      (snap) => {
        const items: YearlyGoal[] = snap.docs.map((doc) => {
          const data = doc.data() as Omit<YearlyGoal, "id">;
          return { ...data, id: doc.id };
        });
        setRemote((prev) => {
          const sameScope = prev && prev.uid === uid && prev.year === year;
          return {
            uid,
            year,
            goals: sortGoals(items),
            savings: sameScope ? prev.savings : [],
            goalsReady: true,
            savingsReady: sameScope ? prev.savingsReady : false,
          };
        });
      },
      () => {
        setRemote((prev) => {
          const sameScope = prev && prev.uid === uid && prev.year === year;
          return {
            uid,
            year,
            goals: sameScope ? prev.goals : [],
            savings: sameScope ? prev.savings : [],
            goalsReady: true,
            savingsReady: sameScope ? prev.savingsReady : false,
          };
        });
      }
    );

    const unsubSavings = onSnapshot(
      savingsQuery,
      (snap) => {
        const items: MonthlySavingLog[] = snap.docs.map((doc) => {
          const data = doc.data() as MonthlySavingLog;
          return { ...data, monthKey: data.monthKey || doc.id };
        });
        setRemote((prev) => {
          const sameScope = prev && prev.uid === uid && prev.year === year;
          return {
            uid,
            year,
            goals: sameScope ? prev.goals : [],
            savings: items,
            goalsReady: sameScope ? prev.goalsReady : false,
            savingsReady: true,
          };
        });
      },
      () => {
        setRemote((prev) => {
          const sameScope = prev && prev.uid === uid && prev.year === year;
          return {
            uid,
            year,
            goals: sameScope ? prev.goals : [],
            savings: sameScope ? prev.savings : [],
            goalsReady: sameScope ? prev.goalsReady : false,
            savingsReady: true,
          };
        });
      }
    );

    return () => {
      unsubGoals();
      unsubSavings();
    };
  }, [db, user, year]);

  const demoGoals = useMemo(() => createDemoGoals(year), [year]);
  const demoSavings = useMemo(() => createDemoSavings(year), [year]);

  const goals = useMemo(() => {
    if (isRemote && user) {
      if (remote && remote.uid === user.uid && remote.year === year) {
        return remote.goals;
      }
      return [];
    }
    if (localGoalsAll === null) return sortGoals(demoGoals);
    return sortGoals(localGoalsAll.filter((g) => g.year === year));
  }, [demoGoals, isRemote, localGoalsAll, remote, user, year]);

  const savings = useMemo(() => {
    if (isRemote && user) {
      if (remote && remote.uid === user.uid && remote.year === year) {
        return remote.savings;
      }
      return [];
    }
    if (localSavingsAll === null) return demoSavings;
    return localSavingsAll.filter((s) => s.year === year);
  }, [demoSavings, isRemote, localSavingsAll, remote, user, year]);

  const savingsByMonth = useMemo(() => {
    const map: Record<number, MonthlySavingLog> = {};
    for (const log of savings) {
      map[log.month] = log;
    }
    return map;
  }, [savings]);

  const loading = Boolean(
    isRemote &&
      user &&
      (!remote ||
        remote.uid !== user.uid ||
        remote.year !== year ||
        !remote.goalsReady ||
        !remote.savingsReady)
  );

  return {
    goals,
    savings,
    savingsByMonth,
    loading,
    source: isRemote ? "firestore" : "local",
  };
}
