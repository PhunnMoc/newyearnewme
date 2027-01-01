"use client";

import { useCallback, useSyncExternalStore } from "react";
import { subscribeLocal, writeLocal } from "@/lib/data/storage";

export const SAVING_BUCKETS_KEY = "chronicle_v1_saving_buckets";

export interface SavingBucket {
  id: string;
  name: string;
  currentMillion: number;
  targetMillion: number;
}

export interface YearlySavingTarget {
  yearlyTargetMillion: number;
  monthlyIncomeMillion: number;
  fixedLivingMillion: number;
}

const DEFAULT_BUCKETS: SavingBucket[] = [
  {
    id: "bucket-emergency",
    name: "Quỹ dự phòng 6 tháng",
    currentMillion: 60,
    targetMillion: 100,
  },
  {
    id: "bucket-travel",
    name: "Quỹ du lịch cuối năm",
    currentMillion: 28,
    targetMillion: 40,
  },
  {
    id: "bucket-gear",
    name: "Nâng cấp thiết bị làm việc",
    currentMillion: 18,
    targetMillion: 30,
  },
];

let cachedBucketsRaw: string | null = null;
let cachedBucketsValue: SavingBucket[] = DEFAULT_BUCKETS;

function subscribeBuckets(onStoreChange: () => void): () => void {
  return subscribeLocal(SAVING_BUCKETS_KEY, onStoreChange);
}

function getLocalBucketsSnapshot(): SavingBucket[] {
  if (typeof window === "undefined") return DEFAULT_BUCKETS;
  try {
    const raw = window.localStorage.getItem(SAVING_BUCKETS_KEY);
    if (raw === null) {
      cachedBucketsRaw = null;
      cachedBucketsValue = DEFAULT_BUCKETS;
      return cachedBucketsValue;
    }
    if (raw === cachedBucketsRaw) {
      return cachedBucketsValue;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      cachedBucketsRaw = raw;
      cachedBucketsValue = DEFAULT_BUCKETS;
      return cachedBucketsValue;
    }
    const normalized: SavingBucket[] = parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item, idx) => ({
        id: String(item.id ?? `bucket-${idx}`),
        name: String(item.name ?? "Quỹ mục tiêu"),
        currentMillion:
          typeof item.currentMillion === "number" && Number.isFinite(item.currentMillion)
            ? Math.max(0, item.currentMillion)
            : 0,
        targetMillion:
          typeof item.targetMillion === "number" && Number.isFinite(item.targetMillion)
            ? Math.max(1, item.targetMillion)
            : 10,
      }));
    cachedBucketsRaw = raw;
    cachedBucketsValue = normalized;
    return cachedBucketsValue;
  } catch {
    return DEFAULT_BUCKETS;
  }
}

function getServerBucketsSnapshot(): SavingBucket[] {
  return DEFAULT_BUCKETS;
}

export function useSavingBuckets() {
  const buckets = useSyncExternalStore(
    subscribeBuckets,
    getLocalBucketsSnapshot,
    getServerBucketsSnapshot
  );

  const addBucket = useCallback(
    (name: string, currentMillion: number, targetMillion: number) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const current = Number.isFinite(currentMillion)
        ? Math.max(0, Number(currentMillion.toFixed(1)))
        : 0;
      const target = Number.isFinite(targetMillion)
        ? Math.max(1, Number(targetMillion.toFixed(1)))
        : 10;
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `bucket-${crypto.randomUUID().slice(0, 8)}`
          : `bucket-${Date.now()}`;
      const next: SavingBucket[] = [
        ...getLocalBucketsSnapshot(),
        { id, name: trimmed, currentMillion: current, targetMillion: target },
      ];
      writeLocal(SAVING_BUCKETS_KEY, next);
    },
    []
  );

  const adjustBucketCurrent = useCallback((id: string, deltaMillion: number) => {
    const next = getLocalBucketsSnapshot().map((bucket) =>
      bucket.id === id
        ? {
            ...bucket,
            currentMillion: Math.max(
              0,
              Number((bucket.currentMillion + deltaMillion).toFixed(1))
            ),
          }
        : bucket
    );
    writeLocal(SAVING_BUCKETS_KEY, next);
  }, []);

  const deleteBucket = useCallback((id: string) => {
    const next = getLocalBucketsSnapshot().filter((bucket) => bucket.id !== id);
    writeLocal(SAVING_BUCKETS_KEY, next);
  }, []);

  return { buckets, addBucket, adjustBucketCurrent, deleteBucket };
}

function getTargetKey(year: number): string {
  return `chronicle_v1_saving_target_${year}`;
}

const targetSnapshotCache = new Map<
  string,
  { raw: string | null; defaultLiving: number; value: YearlySavingTarget }
>();

const SERVER_DEFAULT_TARGET: YearlySavingTarget = {
  yearlyTargetMillion: 240,
  monthlyIncomeMillion: 32,
  fixedLivingMillion: 10,
};

function getLocalTargetSnapshot(
  year: number,
  defaultFixedLivingMillion: number
): YearlySavingTarget {
  if (typeof window === "undefined") return SERVER_DEFAULT_TARGET;
  const key = getTargetKey(year);
  const roundedDefaultLiving = Number(
    Math.max(0, defaultFixedLivingMillion).toFixed(1)
  );
  try {
    const raw = window.localStorage.getItem(key);
    const cached = targetSnapshotCache.get(key);
    if (
      cached &&
      cached.raw === raw &&
      cached.defaultLiving === roundedDefaultLiving
    ) {
      return cached.value;
    }

    if (raw === null) {
      const value: YearlySavingTarget = {
        yearlyTargetMillion: 240,
        monthlyIncomeMillion: 32,
        fixedLivingMillion: roundedDefaultLiving,
      };
      targetSnapshotCache.set(key, {
        raw,
        defaultLiving: roundedDefaultLiving,
        value,
      });
      return value;
    }

    const parsed = JSON.parse(raw) as Partial<YearlySavingTarget>;
    const value: YearlySavingTarget = {
      yearlyTargetMillion:
        typeof parsed.yearlyTargetMillion === "number" &&
        Number.isFinite(parsed.yearlyTargetMillion)
          ? Math.max(0, parsed.yearlyTargetMillion)
          : 240,
      monthlyIncomeMillion:
        typeof parsed.monthlyIncomeMillion === "number" &&
        Number.isFinite(parsed.monthlyIncomeMillion)
          ? Math.max(0, parsed.monthlyIncomeMillion)
          : 32,
      fixedLivingMillion:
        typeof parsed.fixedLivingMillion === "number" &&
        Number.isFinite(parsed.fixedLivingMillion)
          ? Math.max(0, parsed.fixedLivingMillion)
          : roundedDefaultLiving,
    };
    targetSnapshotCache.set(key, {
      raw,
      defaultLiving: roundedDefaultLiving,
      value,
    });
    return value;
  } catch {
    return SERVER_DEFAULT_TARGET;
  }
}

function getServerTargetSnapshot(): YearlySavingTarget {
  return SERVER_DEFAULT_TARGET;
}

export function useSavingTargetConfig(
  year: number,
  defaultFixedLivingMillion: number
) {
  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      subscribeLocal(getTargetKey(year), onStoreChange),
    [year]
  );

  const getSnapshot = useCallback(
    () => getLocalTargetSnapshot(year, defaultFixedLivingMillion),
    [year, defaultFixedLivingMillion]
  );

  const target = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerTargetSnapshot
  );

  const saveTarget = useCallback(
    (next: YearlySavingTarget) => {
      const cleaned: YearlySavingTarget = {
        yearlyTargetMillion: Math.max(
          0,
          Number(next.yearlyTargetMillion.toFixed(1))
        ),
        monthlyIncomeMillion: Math.max(
          0,
          Number(next.monthlyIncomeMillion.toFixed(1))
        ),
        fixedLivingMillion: Math.max(
          0,
          Number(next.fixedLivingMillion.toFixed(1))
        ),
      };
      writeLocal(getTargetKey(year), cleaned);
    },
    [year]
  );

  return { target, saveTarget };
}
