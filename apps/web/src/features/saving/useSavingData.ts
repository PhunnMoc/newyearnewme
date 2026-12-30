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
  where,
} from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import {
  COLLECTIONS,
  LOCAL_KEYS,
  createDemoSavings,
  readLocal,
  subscribeLocal,
  writeLocal,
} from "@/lib/data/storage";
import {
  calculateFixedExpensesTotal,
  calculateSavedAmount,
} from "@/lib/domain";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase/client";
import type {
  FixedExpenseItem,
  MonthlySavingLog,
  SavingRank,
} from "@/types/domain";
import { formatMonthKey } from "./rankMeta";

const MAX_MONEY = 1_000_000_000_000;
const MAX_FIXED_EXPENSES = 100;
const VALID_RANKS: ReadonlySet<SavingRank> = new Set([
  "none",
  "bronze",
  "silver",
  "gold",
  "diamond",
]);

const EMPTY_SAVINGS: MonthlySavingLog[] = [];

const savingsSnapshotCache = new Map<
  number,
  { raw: string | null; value: MonthlySavingLog[] }
>();

function sortSavings(items: MonthlySavingLog[]): MonthlySavingLog[] {
  return [...items].sort((a, b) => a.month - b.month);
}

function normalizeSavingLog(
  raw: Partial<MonthlySavingLog>,
  docId?: string
): MonthlySavingLog {
  const year =
    typeof raw.year === "number" && Number.isFinite(raw.year)
      ? Math.round(raw.year)
      : 2026;
  const month =
    typeof raw.month === "number" && Number.isFinite(raw.month)
      ? Math.max(1, Math.min(12, Math.round(raw.month)))
      : 1;
  const fixedExpensesSnapshot: FixedExpenseItem[] = Array.isArray(
    raw.fixedExpensesSnapshot
  )
    ? raw.fixedExpensesSnapshot.map((item, idx) => ({
        id: String(item?.id ?? `fe-${idx}`),
        name: String(item?.name ?? ""),
        amount:
          typeof item?.amount === "number" && Number.isFinite(item.amount)
            ? item.amount
            : 0,
      }))
    : [];
  const fixedExpensesTotal =
    typeof raw.fixedExpensesTotal === "number" &&
    Number.isFinite(raw.fixedExpensesTotal)
      ? raw.fixedExpensesTotal
      : calculateFixedExpensesTotal(fixedExpensesSnapshot);
  const income =
    typeof raw.income === "number" && Number.isFinite(raw.income)
      ? raw.income
      : 0;
  const otherExpenses =
    typeof raw.otherExpenses === "number" && Number.isFinite(raw.otherExpenses)
      ? raw.otherExpenses
      : 0;
  const savedAmount =
    typeof raw.savedAmount === "number" && Number.isFinite(raw.savedAmount)
      ? raw.savedAmount
      : calculateSavedAmount(income, fixedExpensesTotal, otherExpenses);
  const standardThresholdSnapshot =
    typeof raw.standardThresholdSnapshot === "number" &&
    Number.isFinite(raw.standardThresholdSnapshot)
      ? raw.standardThresholdSnapshot
      : 10_000_000;
  const rankSnapshot: SavingRank =
    raw.rankSnapshot && VALID_RANKS.has(raw.rankSnapshot)
      ? raw.rankSnapshot
      : "none";

  return {
    monthKey:
      typeof raw.monthKey === "string" && raw.monthKey
        ? raw.monthKey
        : docId || formatMonthKey(year, month),
    year,
    month,
    income,
    fixedExpensesSnapshot,
    fixedExpensesTotal,
    otherExpenses,
    savedAmount,
    standardThresholdSnapshot,
    rankSnapshot,
    ...(raw.updatedAt !== undefined ? { updatedAt: raw.updatedAt } : {}),
  };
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
        : (JSON.parse(raw) as MonthlySavingLog[])
            .filter((item) => item.year === year)
            .map((item) => normalizeSavingLog(item));
    const sorted = sortSavings(parsed);
    savingsSnapshotCache.set(year, { raw, value: sorted });
    return sorted;
  } catch {
    return EMPTY_SAVINGS;
  }
}

function getServerSavingsSnapshot(): MonthlySavingLog[] {
  return EMPTY_SAVINGS;
}

function readAllLocalSavings(seedYear: number): MonthlySavingLog[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(LOCAL_KEYS.monthlySavings);
  if (raw === null) {
    return createDemoSavings(seedYear);
  }
  return readLocal<MonthlySavingLog[]>(LOCAL_KEYS.monthlySavings, []);
}

export interface SaveMonthCheckInInput {
  year: number;
  month: number;
  income: number;
  fixedExpensesSnapshot: FixedExpenseItem[];
  otherExpenses: number;
  standardThresholdSnapshot: number;
  rankSnapshot: SavingRank;
}

export function validateMonthlySavingInput(
  input: SaveMonthCheckInInput
): { error: string } | { log: Omit<MonthlySavingLog, "updatedAt"> } {
  const year = Math.round(input.year);
  const month = Math.round(input.month);

  if (!Number.isInteger(year) || year < 2020 || year > 2100) {
    return { error: "Năm check-in phải nằm trong khoảng 2020–2100." };
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return { error: "Tháng check-in phải từ 1 đến 12." };
  }
  if (!Number.isFinite(input.income) || input.income < 0 || input.income > MAX_MONEY) {
    return { error: "Tổng thu nhập phải từ 0 đến 1.000 tỷ ₫." };
  }
  if (
    !Number.isFinite(input.otherExpenses) ||
    input.otherExpenses < 0 ||
    input.otherExpenses > MAX_MONEY
  ) {
    return { error: "Chi tiêu phát sinh khác phải từ 0 đến 1.000 tỷ ₫." };
  }
  if (input.fixedExpensesSnapshot.length > MAX_FIXED_EXPENSES) {
    return { error: `Tối đa ${MAX_FIXED_EXPENSES} khoản cố định mỗi tháng.` };
  }

  const cleanedExpenses: FixedExpenseItem[] = [];
  for (let idx = 0; idx < input.fixedExpensesSnapshot.length; idx += 1) {
    const item = input.fixedExpensesSnapshot[idx];
    const name = item.name.trim();
    if (!name) {
      return { error: "Tên khoản cố định không được để trống." };
    }
    if (!Number.isFinite(item.amount) || item.amount < 0 || item.amount > MAX_MONEY) {
      return { error: `Số tiền của "${name}" phải lớn hơn hoặc bằng 0.` };
    }
    cleanedExpenses.push({
      id: item.id.trim() || `fe-${year}-${month}-${idx}`,
      name,
      amount: Math.round(item.amount),
    });
  }

  const income = Math.round(input.income);
  const otherExpenses = Math.round(input.otherExpenses);
  const fixedExpensesTotal = calculateFixedExpensesTotal(cleanedExpenses);

  if (fixedExpensesTotal < 0 || fixedExpensesTotal > MAX_MONEY) {
    return { error: "Tổng khoản cố định vượt giới hạn cho phép." };
  }

  const savedAmount = calculateSavedAmount(
    income,
    fixedExpensesTotal,
    otherExpenses
  );

  if (savedAmount < -MAX_MONEY || savedAmount > MAX_MONEY) {
    return { error: "Số tiền tiết kiệm nằm ngoài giới hạn hợp lệ." };
  }

  const standardThresholdSnapshot = Math.round(input.standardThresholdSnapshot);
  if (
    !Number.isFinite(standardThresholdSnapshot) ||
    standardThresholdSnapshot < 0 ||
    standardThresholdSnapshot > MAX_MONEY
  ) {
    return { error: "Mốc đạt chuẩn không hợp lệ." };
  }

  if (!VALID_RANKS.has(input.rankSnapshot)) {
    return { error: "Huy hiệu Rank không hợp lệ." };
  }

  return {
    log: {
      monthKey: formatMonthKey(year, month),
      year,
      month,
      income,
      fixedExpensesSnapshot: cleanedExpenses,
      fixedExpensesTotal,
      otherExpenses,
      savedAmount,
      standardThresholdSnapshot,
      rankSnapshot: input.rankSnapshot,
    },
  };
}

interface RemoteSavingsState {
  key: string;
  data: MonthlySavingLog[];
  error: string | null;
}

export function useSavingData(year: number) {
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
  const [saving, setSaving] = useState(false);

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
        const items = sortSavings(
          snap.docs.map((d) =>
            normalizeSavingLog(d.data() as Partial<MonthlySavingLog>, d.id)
          )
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
  const savings = remoteKey
    ? remoteState?.key === remoteKey
      ? remoteState.data
      : EMPTY_SAVINGS
    : localSavings;
  const error =
    remoteKey && remoteState?.key === remoteKey ? remoteState.error : null;

  const savingsByMonth = useMemo(() => {
    const map: Record<number, MonthlySavingLog> = {};
    for (const log of savings) {
      map[log.month] = log;
    }
    return map;
  }, [savings]);

  const saveMonthCheckIn = useCallback(
    async (
      input: SaveMonthCheckInInput
    ): Promise<{ ok: boolean; error?: string; log?: MonthlySavingLog }> => {
      const validated = validateMonthlySavingInput(input);
      if ("error" in validated) {
        return { ok: false, error: validated.error };
      }

      const payload = validated.log;
      setSaving(true);
      try {
        const db = getFirebaseDb();
        if (isFirebaseConfigured && user && db) {
          const docRef = doc(
            db,
            "users",
            user.uid,
            COLLECTIONS.monthlySavings,
            payload.monthKey
          );
          await setDoc(docRef, {
            monthKey: payload.monthKey,
            year: payload.year,
            month: payload.month,
            income: payload.income,
            fixedExpensesSnapshot: payload.fixedExpensesSnapshot,
            fixedExpensesTotal: payload.fixedExpensesTotal,
            otherExpenses: payload.otherExpenses,
            savedAmount: payload.savedAmount,
            standardThresholdSnapshot: payload.standardThresholdSnapshot,
            rankSnapshot: payload.rankSnapshot,
            updatedAt: serverTimestamp(),
          });
          return { ok: true, log: payload };
        }

        const localEntry: MonthlySavingLog = {
          ...payload,
          updatedAt: new Date().toISOString(),
        };
        const all = readAllLocalSavings(payload.year);
        const filtered = all.filter((item) => item.monthKey !== payload.monthKey);
        const next = [...filtered, localEntry].sort((a, b) =>
          a.monthKey.localeCompare(b.monthKey)
        );
        writeLocal(LOCAL_KEYS.monthlySavings, next);
        return { ok: true, log: localEntry };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Không thể lưu Check-in tiết kiệm.";
        return { ok: false, error: message };
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const deleteMonthCheckIn = useCallback(
    async (monthKey: string): Promise<{ ok: boolean; error?: string }> => {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) {
        return { ok: false, error: "Mã tháng không hợp lệ." };
      }

      setSaving(true);
      try {
        const db = getFirebaseDb();
        if (isFirebaseConfigured && user && db) {
          const docRef = doc(
            db,
            "users",
            user.uid,
            COLLECTIONS.monthlySavings,
            monthKey
          );
          await deleteDoc(docRef);
          return { ok: true };
        }

        const all = readAllLocalSavings(year);
        writeLocal(
          LOCAL_KEYS.monthlySavings,
          all.filter((item) => item.monthKey !== monthKey)
        );
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Không thể xóa Check-in tháng này.";
        return { ok: false, error: message };
      } finally {
        setSaving(false);
      }
    },
    [user, year]
  );

  return {
    savings,
    savingsByMonth,
    loading,
    saving,
    error,
    isPreviewMode: !useFirebase,
    saveMonthCheckIn,
    deleteMonthCheckIn,
  };
}
