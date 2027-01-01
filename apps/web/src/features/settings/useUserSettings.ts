"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { translate, type Locale } from "@/i18n";
import {
  COLLECTIONS,
  DEMO_SETTINGS,
  LOCAL_KEYS,
  subscribeLocal,
  writeLocal,
} from "@/lib/data/storage";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  DEFAULT_USER_SETTINGS,
  type FixedExpenseItem,
  type SavingRankThresholds,
  type UserSettings,
} from "@/types/domain";

const MAX_MONEY = 1_000_000_000_000;
const MAX_FIXED_EXPENSES = 100;

let cachedLocalRaw: string | null = null;
let cachedLocalSettings: UserSettings = DEMO_SETTINGS;

function normalizeSettings(raw: Partial<UserSettings> | null | undefined): UserSettings {
  if (!raw) return DEFAULT_USER_SETTINGS;
  return {
    weekStartDay: "MON",
    studyWipLimit:
      typeof raw.studyWipLimit === "number" && Number.isFinite(raw.studyWipLimit)
        ? Math.round(raw.studyWipLimit)
        : DEFAULT_USER_SETTINGS.studyWipLimit,
    fixedExpenses: Array.isArray(raw.fixedExpenses)
      ? raw.fixedExpenses.map((item) => ({
          id: String(item.id ?? ""),
          name: String(item.name ?? ""),
          amount:
            typeof item.amount === "number" && Number.isFinite(item.amount)
              ? item.amount
              : 0,
        }))
      : DEFAULT_USER_SETTINGS.fixedExpenses,
    savingRanks: {
      bronze:
        typeof raw.savingRanks?.bronze === "number"
          ? raw.savingRanks.bronze
          : DEFAULT_USER_SETTINGS.savingRanks.bronze,
      silver:
        typeof raw.savingRanks?.silver === "number"
          ? raw.savingRanks.silver
          : DEFAULT_USER_SETTINGS.savingRanks.silver,
      gold:
        typeof raw.savingRanks?.gold === "number"
          ? raw.savingRanks.gold
          : DEFAULT_USER_SETTINGS.savingRanks.gold,
      diamond:
        typeof raw.savingRanks?.diamond === "number"
          ? raw.savingRanks.diamond
          : DEFAULT_USER_SETTINGS.savingRanks.diamond,
    },
    weightGoal: {
      startKg:
        typeof raw.weightGoal?.startKg === "number"
          ? raw.weightGoal.startKg
          : DEFAULT_USER_SETTINGS.weightGoal.startKg,
      targetKg:
        typeof raw.weightGoal?.targetKg === "number"
          ? raw.weightGoal.targetKg
          : DEFAULT_USER_SETTINGS.weightGoal.targetKg,
      targetYear:
        typeof raw.weightGoal?.targetYear === "number"
          ? Math.round(raw.weightGoal.targetYear)
          : DEFAULT_USER_SETTINGS.weightGoal.targetYear,
      targetMonth:
        typeof raw.weightGoal?.targetMonth === "number"
          ? Math.round(raw.weightGoal.targetMonth)
          : DEFAULT_USER_SETTINGS.weightGoal.targetMonth,
    },
    ...(raw.googleCalendar
      ? {
          googleCalendar: {
            calendarId: String(raw.googleCalendar.calendarId ?? ""),
            calendarName: String(raw.googleCalendar.calendarName ?? ""),
            ...(raw.googleCalendar.lastSyncedAt !== undefined
              ? { lastSyncedAt: raw.googleCalendar.lastSyncedAt }
              : {}),
          },
        }
      : {}),
    ...(raw.updatedAt !== undefined ? { updatedAt: raw.updatedAt } : {}),
  };
}

function subscribeSettingsLocal(onStoreChange: () => void): () => void {
  return subscribeLocal(LOCAL_KEYS.settings, onStoreChange);
}

function getLocalSettingsSnapshot(): UserSettings {
  if (typeof window === "undefined") return DEMO_SETTINGS;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEYS.settings);
    if (raw === null) {
      cachedLocalRaw = null;
      cachedLocalSettings = DEMO_SETTINGS;
      return cachedLocalSettings;
    }
    if (raw === cachedLocalRaw) {
      return cachedLocalSettings;
    }
    cachedLocalRaw = raw;
    cachedLocalSettings = normalizeSettings(
      JSON.parse(raw) as Partial<UserSettings>
    );
    return cachedLocalSettings;
  } catch {
    return DEMO_SETTINGS;
  }
}

function getServerSettingsSnapshot(): UserSettings {
  return DEMO_SETTINGS;
}

export function validateSavingRanks(
  ranks: SavingRankThresholds,
  locale: Locale = "en"
): string | null {
  const values = [ranks.bronze, ranks.silver, ranks.gold, ranks.diamond];
  if (values.some((v) => !Number.isFinite(v) || v < 0 || v > MAX_MONEY)) {
    return translate(locale, "settings.errRankValues");
  }
  if (
    !(
      ranks.bronze < ranks.silver &&
      ranks.silver < ranks.gold &&
      ranks.gold < ranks.diamond
    )
  ) {
    return translate(locale, "settings.errRankOrder");
  }
  return null;
}

export function validateUserSettings(
  settings: UserSettings,
  locale: Locale = "en"
): string | null {
  const rankErr = validateSavingRanks(settings.savingRanks, locale);
  if (rankErr) return rankErr;

  if (
    !Number.isInteger(settings.studyWipLimit) ||
    settings.studyWipLimit < 1 ||
    settings.studyWipLimit > 50
  ) {
    return translate(locale, "settings.errWipRange");
  }

  const { startKg, targetKg, targetYear, targetMonth } = settings.weightGoal;
  if (!Number.isFinite(startKg) || startKg <= 0 || startKg > 500) {
    return translate(locale, "settings.errStartKg");
  }
  if (!Number.isFinite(targetKg) || targetKg <= 0 || targetKg > 500) {
    return translate(locale, "settings.errTargetKg");
  }
  if (!Number.isInteger(targetYear) || targetYear < 2020 || targetYear > 2100) {
    return translate(locale, "settings.errTargetYear");
  }
  if (!Number.isInteger(targetMonth) || targetMonth < 1 || targetMonth > 12) {
    return translate(locale, "settings.errTargetMonth");
  }

  if (settings.fixedExpenses.length > MAX_FIXED_EXPENSES) {
    return translate(locale, "settings.errMaxFixed", {
      max: MAX_FIXED_EXPENSES,
    });
  }
  for (const item of settings.fixedExpenses) {
    if (!item.name.trim()) {
      return translate(locale, "settings.errEmptyFixedName");
    }
    if (
      !Number.isFinite(item.amount) ||
      item.amount < 0 ||
      item.amount > MAX_MONEY
    ) {
      return translate(locale, "settings.errFixedAmount", { name: item.name });
    }
  }

  return null;
}

export function formatVnd(amount: number): string {
  if (!Number.isFinite(amount)) return "0 ₫";
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))} ₫`;
}

export function formatCompactVnd(amount: number): string {
  if (!Number.isFinite(amount)) return "0";
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(1).replace(/\.0$/, "");
    return `${sign}${val}B`;
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, "");
    return `${sign}${val}M`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}${val}k`;
  }
  return `${sign}${Math.round(abs)}`;
}

interface RemoteSettingsState {
  key: string;
  data: UserSettings;
  error: string | null;
}

export function useUserSettings() {
  const { user } = useAuth();
  const useFirebase = Boolean(isFirebaseConfigured && user && getFirebaseDb());
  const remoteKey = useFirebase && user ? user.uid : null;

  const localSettings = useSyncExternalStore(
    subscribeSettingsLocal,
    getLocalSettingsSnapshot,
    getServerSettingsSnapshot
  );

  const [remoteState, setRemoteState] = useState<RemoteSettingsState | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!remoteKey || !user) return;
    const db = getFirebaseDb();
    if (!db) return;

    const settingsRef = doc(
      db,
      "users",
      user.uid,
      COLLECTIONS.settings,
      "general"
    );

    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        const data = snap.exists()
          ? normalizeSettings(snap.data() as Partial<UserSettings>)
          : DEFAULT_USER_SETTINGS;
        setRemoteState({ key: remoteKey, data, error: null });
      },
      (err) => {
        setRemoteState({
          key: remoteKey,
          data: DEFAULT_USER_SETTINGS,
          error: err.message,
        });
      }
    );

    return () => unsub();
  }, [remoteKey, user]);

  const loading = Boolean(remoteKey && remoteState?.key !== remoteKey);
  const settings = remoteKey
    ? remoteState?.key === remoteKey
      ? remoteState.data
      : DEFAULT_USER_SETTINGS
    : localSettings;
  const error =
    remoteKey && remoteState?.key === remoteKey ? remoteState.error : null;

  const saveSettings = useCallback(
    async (next: UserSettings): Promise<{ ok: boolean; error?: string }> => {
      const cleanedExpenses: FixedExpenseItem[] = next.fixedExpenses.map(
        (item, idx) => ({
          id: item.id.trim() || `fe-${Date.now()}-${idx}`,
          name: item.name.trim(),
          amount: Math.round(item.amount),
        })
      );

      const candidate: UserSettings = {
        weekStartDay: "MON",
        studyWipLimit: Math.round(next.studyWipLimit),
        fixedExpenses: cleanedExpenses,
        savingRanks: {
          bronze: Math.round(next.savingRanks.bronze),
          silver: Math.round(next.savingRanks.silver),
          gold: Math.round(next.savingRanks.gold),
          diamond: Math.round(next.savingRanks.diamond),
        },
        weightGoal: {
          startKg: Number(next.weightGoal.startKg),
          targetKg: Number(next.weightGoal.targetKg),
          targetYear: Math.round(next.weightGoal.targetYear),
          targetMonth: Math.round(next.weightGoal.targetMonth),
        },
        ...(next.googleCalendar
          ? {
              googleCalendar: {
                calendarId: next.googleCalendar.calendarId,
                calendarName: next.googleCalendar.calendarName,
                ...(next.googleCalendar.lastSyncedAt !== undefined
                  ? { lastSyncedAt: next.googleCalendar.lastSyncedAt }
                  : {}),
              },
            }
          : {}),
      };

      const validationError = validateUserSettings(candidate);
      if (validationError) {
        return { ok: false, error: validationError };
      }

      setSaving(true);
      try {
        const db = getFirebaseDb();
        if (isFirebaseConfigured && user && db) {
          const settingsRef = doc(
            db,
            "users",
            user.uid,
            COLLECTIONS.settings,
            "general"
          );
          await setDoc(settingsRef, {
            weekStartDay: candidate.weekStartDay,
            studyWipLimit: candidate.studyWipLimit,
            fixedExpenses: candidate.fixedExpenses,
            savingRanks: candidate.savingRanks,
            weightGoal: candidate.weightGoal,
            ...(candidate.googleCalendar
              ? { googleCalendar: candidate.googleCalendar }
              : {}),
            updatedAt: serverTimestamp(),
          });
        } else {
          writeLocal(LOCAL_KEYS.settings, {
            ...candidate,
            updatedAt: new Date().toISOString(),
          });
        }
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Không thể lưu cài đặt.";
        return { ok: false, error: message };
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  return {
    settings,
    loading,
    saving,
    error,
    isPreviewMode: !isFirebaseConfigured,
    saveSettings,
  };
}
