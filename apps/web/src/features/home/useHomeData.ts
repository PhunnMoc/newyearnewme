"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import {
  COLLECTIONS,
  LOCAL_KEYS,
  createDemoGoals,
  createDemoSavings,
  readLocal,
  subscribeLocal,
  writeLocal,
} from "@/lib/data/storage";
import { rollOverGoal } from "@/lib/domain";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase/client";
import type {
  GoalCategory,
  GoalStatus,
  MonthlySavingLog,
  YearlyGoal,
} from "@/types/domain";

const EMPTY_GOALS: YearlyGoal[] = [];
const EMPTY_SAVINGS: MonthlySavingLog[] = [];

const goalsSnapshotCache = new Map<
  number,
  { raw: string | null; value: YearlyGoal[] }
>();
const savingsSnapshotCache = new Map<
  number,
  { raw: string | null; value: MonthlySavingLog[] }
>();

function sortGoals(items: YearlyGoal[]): YearlyGoal[] {
  return [...items].sort(
    (a, b) => a.month - b.month || a.order - b.order || a.title.localeCompare(b.title)
  );
}

function subscribeGoalsLocal(onStoreChange: () => void): () => void {
  return subscribeLocal(LOCAL_KEYS.goals, onStoreChange);
}

function getLocalGoalsSnapshot(year: number): YearlyGoal[] {
  if (typeof window === "undefined") return EMPTY_GOALS;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEYS.goals);
    const cached = goalsSnapshotCache.get(year);
    if (cached && cached.raw === raw) {
      return cached.value;
    }

    const parsed =
      raw === null
        ? createDemoGoals(year)
        : (JSON.parse(raw) as YearlyGoal[]).filter((g) => g.year === year);
    const sorted = sortGoals(parsed);
    goalsSnapshotCache.set(year, { raw, value: sorted });
    return sorted;
  } catch {
    return EMPTY_GOALS;
  }
}

function getServerGoalsSnapshot(): YearlyGoal[] {
  return EMPTY_GOALS;
}

function readAllLocalGoals(seedYear: number): YearlyGoal[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(LOCAL_KEYS.goals);
  if (raw === null) {
    return createDemoGoals(seedYear);
  }
  return readLocal<YearlyGoal[]>(LOCAL_KEYS.goals, []);
}

function subscribeSavingsLocal(onStoreChange: () => void): () => void {
  return subscribeLocal(LOCAL_KEYS.monthlySavings, onStoreChange);
}

function getLocalSavingsSnapshot(year: number): MonthlySavingLog[] {
  if (typeof window === "undefined") return EMPTY_SAVINGS;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEYS.monthlySavings);
    const cached = savingsSnapshotCache.get(year);
    if (cached && cached.raw === raw) {
      return cached.value;
    }

    const parsed =
      raw === null
        ? createDemoSavings(year)
        : (JSON.parse(raw) as MonthlySavingLog[]).filter(
            (s) => s.year === year
          );
    const sorted = [...parsed].sort((a, b) => a.month - b.month);
    savingsSnapshotCache.set(year, { raw, value: sorted });
    return sorted;
  } catch {
    return EMPTY_SAVINGS;
  }
}

function getServerSavingsSnapshot(): MonthlySavingLog[] {
  return EMPTY_SAVINGS;
}

export function getNextGoalStatus(status: GoalStatus): GoalStatus {
  if (status === "todo") return "in_progress";
  if (status === "in_progress") return "done";
  return "todo";
}

export interface GoalInput {
  title: string;
  month: number;
  category: GoalCategory;
  status: GoalStatus;
}

interface RemoteGoalsState {
  key: string;
  data: YearlyGoal[];
  error: string | null;
}

export function useYearGoals(year: number) {
  const { user } = useAuth();
  const useFirebase = Boolean(isFirebaseConfigured && user && getFirebaseDb());
  const remoteKey = useFirebase && user ? `${user.uid}:${year}` : null;

  const getLocalSnapshot = useCallback(
    () => getLocalGoalsSnapshot(year),
    [year]
  );

  const localGoals = useSyncExternalStore(
    subscribeGoalsLocal,
    getLocalSnapshot,
    getServerGoalsSnapshot
  );

  const [remoteState, setRemoteState] = useState<RemoteGoalsState | null>(null);

  useEffect(() => {
    if (!remoteKey || !user) return;
    const db = getFirebaseDb();
    if (!db) return;

    const q = query(
      collection(db, "users", user.uid, COLLECTIONS.goals),
      where("year", "==", year)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = sortGoals(
          snap.docs.map((d) => ({
            ...(d.data() as YearlyGoal),
            id: d.id,
          }))
        );
        setRemoteState({ key: remoteKey, data: items, error: null });
      },
      (err) => {
        setRemoteState({ key: remoteKey, data: [], error: err.message });
      }
    );

    return () => unsub();
  }, [remoteKey, user, year]);

  const loading = Boolean(remoteKey && remoteState?.key !== remoteKey);
  const goals = remoteKey
    ? remoteState?.key === remoteKey
      ? remoteState.data
      : EMPTY_GOALS
    : localGoals;
  const error =
    remoteKey && remoteState?.key === remoteKey ? remoteState.error : null;

  const addGoal = useCallback(
    async (input: GoalInput): Promise<void> => {
      const trimmedTitle = input.title.trim().slice(0, 200);
      if (!trimmedTitle) return;

      const month = Math.max(1, Math.min(12, Math.round(input.month)));
      const monthGoals = goals.filter((g) => g.month === month);
      const nextOrder = Math.min(
        1_000_000,
        monthGoals.reduce((max, g) => Math.max(max, g.order), -1) + 1
      );

      const db = getFirebaseDb();
      if (isFirebaseConfigured && user && db) {
        const docRef = doc(collection(db, "users", user.uid, COLLECTIONS.goals));
        await setDoc(docRef, {
          id: docRef.id,
          year,
          month,
          title: trimmedTitle,
          category: input.category,
          status: input.status,
          order: nextOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const newGoal: YearlyGoal = {
        id: `g-${year}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        year,
        month,
        title: trimmedTitle,
        category: input.category,
        status: input.status,
        order: nextOrder,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const all = readAllLocalGoals(year);
      writeLocal(LOCAL_KEYS.goals, [...all, newGoal]);
    },
    [goals, user, year]
  );

  const updateGoal = useCallback(
    async (
      goalId: string,
      patch: Partial<
        Pick<YearlyGoal, "title" | "month" | "category" | "status" | "order">
      >
    ): Promise<void> => {
      const sanitized: Record<string, unknown> = {};
      if (patch.title !== undefined) {
        const trimmed = patch.title.trim().slice(0, 200);
        if (!trimmed) return;
        sanitized.title = trimmed;
      }
      if (patch.month !== undefined) {
        sanitized.month = Math.max(1, Math.min(12, Math.round(patch.month)));
      }
      if (patch.category !== undefined) {
        sanitized.category = patch.category;
      }
      if (patch.status !== undefined) {
        sanitized.status = patch.status;
      }
      if (patch.order !== undefined) {
        sanitized.order = Math.max(0, Math.min(1_000_000, patch.order));
      }

      const db = getFirebaseDb();
      if (isFirebaseConfigured && user && db) {
        const docRef = doc(db, "users", user.uid, COLLECTIONS.goals, goalId);
        await updateDoc(docRef, {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const all = readAllLocalGoals(year);
      const updated = all.map((g) =>
        g.id === goalId
          ? {
              ...g,
              ...sanitized,
              updatedAt: new Date().toISOString(),
            }
          : g
      );
      writeLocal(LOCAL_KEYS.goals, updated);
    },
    [user, year]
  );

  const cycleGoalStatus = useCallback(
    async (goal: YearlyGoal): Promise<void> => {
      const nextStatus = getNextGoalStatus(goal.status);
      await updateGoal(goal.id, { status: nextStatus });
    },
    [updateGoal]
  );

  const rollOverGoalItem = useCallback(
    async (goal: YearlyGoal): Promise<YearlyGoal> => {
      const rolled = rollOverGoal(goal);
      const db = getFirebaseDb();
      if (isFirebaseConfigured && user && db) {
        const docRef = doc(db, "users", user.uid, COLLECTIONS.goals, goal.id);
        await updateDoc(docRef, {
          year: rolled.year,
          month: rolled.month,
          rolledFromMonth: rolled.rolledFromMonth ?? goal.month,
          status: rolled.status,
          updatedAt: serverTimestamp(),
        });
        return rolled;
      }

      const all = readAllLocalGoals(year);
      const updated = all.map((g) =>
        g.id === goal.id
          ? {
              ...rolled,
              updatedAt: new Date().toISOString(),
            }
          : g
      );
      writeLocal(LOCAL_KEYS.goals, updated);
      return rolled;
    },
    [user, year]
  );

  const deleteGoal = useCallback(
    async (goalId: string): Promise<void> => {
      const db = getFirebaseDb();
      if (isFirebaseConfigured && user && db) {
        const docRef = doc(db, "users", user.uid, COLLECTIONS.goals, goalId);
        await deleteDoc(docRef);
        return;
      }

      const all = readAllLocalGoals(year);
      writeLocal(
        LOCAL_KEYS.goals,
        all.filter((g) => g.id !== goalId)
      );
    },
    [user, year]
  );

  return {
    goals,
    loading,
    error,
    isPreviewMode: !isFirebaseConfigured,
    addGoal,
    updateGoal,
    cycleGoalStatus,
    rollOverGoalItem,
    deleteGoal,
  };
}

interface RemoteSavingsState {
  key: string;
  data: MonthlySavingLog[];
  error: string | null;
}

export function useYearSavings(year: number) {
  const { user } = useAuth();
  const useFirebase = Boolean(isFirebaseConfigured && user && getFirebaseDb());
  const remoteKey = useFirebase && user ? `${user.uid}:${year}` : null;

  const getLocalSnapshot = useCallback(
    () => getLocalSavingsSnapshot(year),
    [year]
  );

  const localSavings = useSyncExternalStore(
    subscribeSavingsLocal,
    getLocalSnapshot,
    getServerSavingsSnapshot
  );

  const [remoteState, setRemoteState] = useState<RemoteSavingsState | null>(
    null
  );

  useEffect(() => {
    if (!remoteKey || !user) return;
    const db = getFirebaseDb();
    if (!db) return;

    const q = query(
      collection(db, "users", user.uid, COLLECTIONS.monthlySavings),
      where("year", "==", year)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as MonthlySavingLog)
          .sort((a, b) => a.month - b.month);
        setRemoteState({ key: remoteKey, data: items, error: null });
      },
      (err) => {
        setRemoteState({ key: remoteKey, data: [], error: err.message });
      }
    );

    return () => unsub();
  }, [remoteKey, user, year]);

  const loading = Boolean(remoteKey && remoteState?.key !== remoteKey);
  const savings = remoteKey
    ? remoteState?.key === remoteKey
      ? remoteState.data
      : EMPTY_SAVINGS
    : localSavings;
  const error =
    remoteKey && remoteState?.key === remoteKey ? remoteState.error : null;

  const savingsByMonth = useMemo(() => {
    const record: Record<number, MonthlySavingLog> = {};
    for (const log of savings) {
      record[log.month] = log;
    }
    return record;
  }, [savings]);

  return {
    savings,
    savingsByMonth,
    loading,
    error,
  };
}
