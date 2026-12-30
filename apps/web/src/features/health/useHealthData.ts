"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { useClientNow, useYear } from "@/contexts/YearContext";
import {
  COLLECTIONS,
  LOCAL_KEYS,
  createDemoWeeklyHealth,
  readLocal,
  subscribeLocal,
  writeLocal,
} from "@/lib/data/storage";
import {
  formatIsoWeekKey,
  getIsoWeekDates,
  getIsoWeekInfo,
  getWeeksInIsoYear,
  parseIsoWeekKey,
} from "@/lib/domain";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase/client";
import type { WeeklyHealthLog } from "@/types/domain";

const EMPTY_LOGS: WeeklyHealthLog[] = [];
const MAX_GYM_COUNT = 50;
const MAX_EATING_OUT_COUNT = 100;
const MAX_WEIGHT_KG = 500;

const localHealthCache = new Map<
  string,
  { raw: string | null; value: WeeklyHealthLog[] }
>();

function sortHealthLogs(items: WeeklyHealthLog[]): WeeklyHealthLog[] {
  return [...items].sort((a, b) => a.weekKey.localeCompare(b.weekKey));
}

export function getNextIsoWeekKey(weekKey: string): string {
  const parsed = parseIsoWeekKey(weekKey);
  if (!parsed) {
    throw new Error(`Invalid ISO week key: ${weekKey}`);
  }
  const maxWeeks = getWeeksInIsoYear(parsed.isoYear);
  if (parsed.isoWeek < maxWeeks) {
    return formatIsoWeekKey(parsed.isoYear, parsed.isoWeek + 1);
  }
  return formatIsoWeekKey(parsed.isoYear + 1, 1);
}

export function formatWeekDateRange(weekKey: string): string {
  const parsed = parseIsoWeekKey(weekKey);
  if (!parsed) return "";
  const dates = getIsoWeekDates(weekKey);
  const start = dates[0];
  const end = dates[6];
  if (!start || !end) return "";
  const [, sm, sd] = start.split("-");
  const [, em, ed] = end.split("-");
  return `${sd}/${sm}–${ed}/${em}`;
}

export function createEmptyWeekLog(weekKey: string): WeeklyHealthLog {
  const parsed = parseIsoWeekKey(weekKey) ?? { isoYear: 2026, isoWeek: 1 };
  return {
    weekKey,
    year: parsed.isoYear,
    isoWeek: parsed.isoWeek,
    gymCount: 0,
    eatingOutCount: 0,
    isFrozen: false,
    hasCheckedIn: false,
  };
}

function normalizeHealthLog(
  raw: Partial<WeeklyHealthLog> | null | undefined,
  fallbackWeekKey?: string
): WeeklyHealthLog | null {
  if (!raw) return null;
  const weekKey =
    typeof raw.weekKey === "string" ? raw.weekKey : fallbackWeekKey ?? "";
  const parsed = parseIsoWeekKey(weekKey);
  if (!parsed) return null;

  const gymCount =
    typeof raw.gymCount === "number" && Number.isFinite(raw.gymCount)
      ? Math.max(0, Math.min(MAX_GYM_COUNT, Math.round(raw.gymCount)))
      : 0;
  const eatingOutCount =
    typeof raw.eatingOutCount === "number" && Number.isFinite(raw.eatingOutCount)
      ? Math.max(
          0,
          Math.min(MAX_EATING_OUT_COUNT, Math.round(raw.eatingOutCount))
        )
      : 0;

  const weightKg =
    typeof raw.weightKg === "number" &&
    Number.isFinite(raw.weightKg) &&
    raw.weightKg > 0 &&
    raw.weightKg <= MAX_WEIGHT_KG
      ? raw.weightKg
      : undefined;

  return {
    weekKey,
    year: parsed.isoYear,
    isoWeek: parsed.isoWeek,
    gymCount,
    eatingOutCount,
    ...(weightKg !== undefined ? { weightKg } : {}),
    isFrozen: Boolean(raw.isFrozen),
    hasCheckedIn: Boolean(raw.hasCheckedIn),
    ...(raw.updatedAt !== undefined ? { updatedAt: raw.updatedAt } : {}),
  };
}

export function validateWeeklyHealthLog(log: WeeklyHealthLog): string | null {
  const parsed = parseIsoWeekKey(log.weekKey);
  if (!parsed) {
    return "Mã tuần ISO không hợp lệ.";
  }
  if (parsed.isoYear < 2020 || parsed.isoYear > 2100) {
    return "Năm phải nằm trong khoảng 2020–2100.";
  }
  if (
    !Number.isInteger(log.gymCount) ||
    log.gymCount < 0 ||
    log.gymCount > MAX_GYM_COUNT
  ) {
    return `Số buổi Gym phải là số nguyên từ 0 đến ${MAX_GYM_COUNT}.`;
  }
  if (
    !Number.isInteger(log.eatingOutCount) ||
    log.eatingOutCount < 0 ||
    log.eatingOutCount > MAX_EATING_OUT_COUNT
  ) {
    return `Số lần ăn ngoài phải là số nguyên từ 0 đến ${MAX_EATING_OUT_COUNT}.`;
  }
  if (
    log.weightKg !== undefined &&
    (!Number.isFinite(log.weightKg) ||
      log.weightKg <= 0 ||
      log.weightKg > MAX_WEIGHT_KG)
  ) {
    return `Cân nặng phải lớn hơn 0 và tối đa ${MAX_WEIGHT_KG} kg.`;
  }
  return null;
}

function subscribeHealthLocal(onStoreChange: () => void): () => void {
  return subscribeLocal(LOCAL_KEYS.weeklyHealth, onStoreChange);
}

function getLocalHealthSnapshot(currentWeekKey: string): WeeklyHealthLog[] {
  if (typeof window === "undefined") return EMPTY_LOGS;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEYS.weeklyHealth);
    const cached = localHealthCache.get(currentWeekKey);
    if (cached && cached.raw === raw) {
      return cached.value;
    }

    const items =
      raw === null
        ? createDemoWeeklyHealth(currentWeekKey)
        : (JSON.parse(raw) as Partial<WeeklyHealthLog>[])
            .map((item) => normalizeHealthLog(item))
            .filter((item): item is WeeklyHealthLog => item !== null);

    const sorted = sortHealthLogs(items);
    localHealthCache.set(currentWeekKey, { raw, value: sorted });
    return sorted;
  } catch {
    return EMPTY_LOGS;
  }
}

function getServerHealthSnapshot(): WeeklyHealthLog[] {
  return EMPTY_LOGS;
}

function readAllLocalHealth(currentWeekKey: string): WeeklyHealthLog[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(LOCAL_KEYS.weeklyHealth);
  if (raw === null) {
    return sortHealthLogs(createDemoWeeklyHealth(currentWeekKey));
  }
  const parsed = readLocal<Partial<WeeklyHealthLog>[]>(
    LOCAL_KEYS.weeklyHealth,
    []
  );
  return sortHealthLogs(
    parsed
      .map((item) => normalizeHealthLog(item))
      .filter((item): item is WeeklyHealthLog => item !== null)
  );
}

interface RemoteHealthState {
  key: string;
  data: WeeklyHealthLog[];
  error: string | null;
}

export function useHealthData() {
  const { user } = useAuth();
  const clientNow = useClientNow();
  const { year } = useYear();

  const currentWeekKey = useMemo(
    () => (clientNow ? getIsoWeekInfo(clientNow).weekKey : `${year}-W01`),
    [clientNow, year]
  );

  const useFirebase = Boolean(isFirebaseConfigured && user && getFirebaseDb());
  const remoteKey = useFirebase && user ? user.uid : null;

  const getLocalSnapshot = useCallback(
    () => getLocalHealthSnapshot(currentWeekKey),
    [currentWeekKey]
  );

  const localLogs = useSyncExternalStore(
    subscribeHealthLocal,
    getLocalSnapshot,
    getServerHealthSnapshot
  );

  const [remoteState, setRemoteState] = useState<RemoteHealthState | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!remoteKey || !user) return;
    const db = getFirebaseDb();
    if (!db) return;

    const healthCol = collection(
      db,
      "users",
      user.uid,
      COLLECTIONS.weeklyHealth
    );

    const unsub = onSnapshot(
      healthCol,
      (snap) => {
        const items = sortHealthLogs(
          snap.docs
            .map((d) =>
              normalizeHealthLog(d.data() as Partial<WeeklyHealthLog>, d.id)
            )
            .filter((item): item is WeeklyHealthLog => item !== null)
        );
        setRemoteState({ key: remoteKey, data: items, error: null });
      },
      (err) => {
        setRemoteState({
          key: remoteKey,
          data: EMPTY_LOGS,
          error: err.message,
        });
      }
    );

    return () => unsub();
  }, [remoteKey, user]);

  const loading = Boolean(remoteKey && remoteState?.key !== remoteKey);
  const logs = remoteKey
    ? remoteState?.key === remoteKey
      ? remoteState.data
      : EMPTY_LOGS
    : localLogs;
  const error =
    remoteKey && remoteState?.key === remoteKey ? remoteState.error : null;

  const logsByWeek = useMemo(() => {
    const map = new Map<string, WeeklyHealthLog>();
    for (const log of logs) {
      map.set(log.weekKey, log);
    }
    return map;
  }, [logs]);

  // Keep latest logs & pending optimistic writes accessible inside event handlers
  // so rapid consecutive +/- clicks never lose intermediate state.
  const latestMapRef = useRef<Map<string, WeeklyHealthLog>>(new Map());
  useEffect(() => {
    latestMapRef.current = new Map(logsByWeek);
  }, [logsByWeek]);

  const upsertWeekLog = useCallback(
    async (
      weekKey: string,
      updater: (prev: WeeklyHealthLog) => WeeklyHealthLog
    ): Promise<{ ok: boolean; error?: string; log?: WeeklyHealthLog }> => {
      const parsed = parseIsoWeekKey(weekKey);
      if (!parsed) {
        return { ok: false, error: "Mã tuần ISO không hợp lệ." };
      }

      const db = getFirebaseDb();
      const isRemote = Boolean(isFirebaseConfigured && user && db);

      let existing: WeeklyHealthLog | undefined;
      let localList: WeeklyHealthLog[] = [];

      if (isRemote) {
        existing = latestMapRef.current.get(weekKey);
      } else {
        localList = readAllLocalHealth(currentWeekKey);
        existing = localList.find((item) => item.weekKey === weekKey);
      }

      const base = existing ?? createEmptyWeekLog(weekKey);
      const rawNext = updater(base);

      const cleanedWeight =
        rawNext.weightKg !== undefined && Number.isFinite(rawNext.weightKg)
          ? Math.round(rawNext.weightKg * 100) / 100
          : undefined;

      const candidate: WeeklyHealthLog = {
        weekKey,
        year: parsed.isoYear,
        isoWeek: parsed.isoWeek,
        gymCount: Math.max(
          0,
          Math.min(MAX_GYM_COUNT, Math.round(rawNext.gymCount))
        ),
        eatingOutCount: Math.max(
          0,
          Math.min(MAX_EATING_OUT_COUNT, Math.round(rawNext.eatingOutCount))
        ),
        ...(cleanedWeight !== undefined ? { weightKg: cleanedWeight } : {}),
        isFrozen: Boolean(rawNext.isFrozen),
        hasCheckedIn: Boolean(rawNext.hasCheckedIn),
      };

      const validationError = validateWeeklyHealthLog(candidate);
      if (validationError) {
        return { ok: false, error: validationError };
      }

      latestMapRef.current.set(weekKey, candidate);
      setSaving(true);

      try {
        if (isRemote && user && db) {
          const docRef = doc(
            db,
            "users",
            user.uid,
            COLLECTIONS.weeklyHealth,
            weekKey
          );
          const payload: Record<string, unknown> = {
            weekKey: candidate.weekKey,
            year: candidate.year,
            isoWeek: candidate.isoWeek,
            gymCount: candidate.gymCount,
            eatingOutCount: candidate.eatingOutCount,
            isFrozen: candidate.isFrozen,
            hasCheckedIn: candidate.hasCheckedIn,
            updatedAt: serverTimestamp(),
          };
          if (candidate.weightKg !== undefined) {
            payload.weightKg = candidate.weightKg;
          }
          await setDoc(docRef, payload);
        } else {
          const withTimestamp: WeeklyHealthLog = {
            ...candidate,
            updatedAt: new Date().toISOString(),
          };
          const existsInLocal = localList.some(
            (item) => item.weekKey === weekKey
          );
          const nextList = existsInLocal
            ? localList.map((item) =>
                item.weekKey === weekKey ? withTimestamp : item
              )
            : [...localList, withTimestamp];
          writeLocal(LOCAL_KEYS.weeklyHealth, sortHealthLogs(nextList));
        }

        return { ok: true, log: candidate };
      } catch (err) {
        if (existing) {
          latestMapRef.current.set(weekKey, existing);
        } else {
          latestMapRef.current.delete(weekKey);
        }
        const message =
          err instanceof Error
            ? err.message
            : "Không thể lưu dữ liệu sức khỏe.";
        return { ok: false, error: message };
      } finally {
        setSaving(false);
      }
    },
    [currentWeekKey, user]
  );

  return {
    logs,
    logsByWeek,
    currentWeekKey,
    isClientReady: clientNow !== null,
    loading,
    saving,
    error,
    isPreviewMode: !isFirebaseConfigured,
    upsertWeekLog,
  };
}
