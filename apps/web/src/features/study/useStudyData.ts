"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type FieldValue,
} from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { useClientNow, useYear } from "@/contexts/YearContext";
import {
  COLLECTIONS,
  createDemoGoals,
  createDemoSessions,
  createDemoStudyCards,
  DEMO_FOLDERS,
  DEMO_INBOX,
  DEMO_SETTINGS,
  LOCAL_KEYS,
  readLocal,
  subscribeLocal,
  writeLocal,
} from "@/lib/data/storage";
import {
  computeNextReviewSchedule,
  getIsoWeekDates,
  getIsoWeekInfo,
  toDate,
} from "@/lib/domain";
import { getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  DEFAULT_USER_SETTINGS,
  type KanbanColumn,
  type PastelColor,
  type StudyCard,
  type StudyChecklistItem,
  type StudyFolder,
  type StudyInboxItem,
  type StudyLink,
  type StudyOutputType,
  type StudySession,
  type UserSettings,
  type YearlyGoal,
} from "@/types/domain";
import { ISO_WEEK_REGEX } from "./constants";

const EMPTY_FOLDERS: StudyFolder[] = [];
const EMPTY_CARDS: StudyCard[] = [];
const EMPTY_INBOX: StudyInboxItem[] = [];
const EMPTY_SESSIONS: StudySession[] = [];
const EMPTY_GOALS: YearlyGoal[] = [];

const localCache = new Map<string, { raw: string; value: unknown }>();

function readCachedLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  if (raw === null) return fallback;
  const cached = localCache.get(key);
  if (cached && cached.raw === raw) {
    return cached.value as T;
  }
  const parsed = readLocal<T>(key, fallback);
  localCache.set(key, { raw, value: parsed });
  return parsed;
}

function useLocalStore<T>(key: string, fallback: T, serverFallback: T): T {
  const subscribe = useCallback(
    (onStoreChange: () => void) => subscribeLocal(key, onStoreChange),
    [key]
  );
  const getSnapshot = useCallback(
    () => readCachedLocal<T>(key, fallback),
    [key, fallback]
  );
  const getServerSnapshot = useCallback(() => serverFallback, [serverFallback]);
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function sortByOrder<T extends { order: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order);
}

function sortInboxNewestFirst(items: StudyInboxItem[]): StudyInboxItem[] {
  return [...items].sort((a, b) => {
    const ta = toDate(a.createdAt)?.getTime() ?? 0;
    const tb = toDate(b.createdAt)?.getTime() ?? 0;
    return tb - ta;
  });
}

export interface StudyCardInput {
  title: string;
  folderId: string;
  column: KanbanColumn;
  estimatedMinutes: number;
  checklist: StudyChecklistItem[];
  links: StudyLink[];
  outputType: StudyOutputType;
  outputNote: string;
  targetWeekKey?: string;
  pinnedGoalId?: string;
  pinnedYear?: number;
  pinnedMonth?: number;
}

export interface ConvertInboxInput {
  title: string;
  folderId: string;
  outputType: StudyOutputType;
  estimatedMinutes: number;
  targetWeekKey?: string;
}

export interface MasterOutputPayload {
  outputType: StudyOutputType;
  outputNote: string;
}

export function useStudyData() {
  const { user } = useAuth();
  const { year } = useYear();
  const clientNow = useClientNow();
  const db = getFirebaseDb();
  const useFirestore = Boolean(isFirebaseConfigured && user && db);
  const uid = user?.uid ?? null;

  // Stable fallback demo data for Local Preview mode
  const demoFolders = useMemo(
    () => (clientNow ? DEMO_FOLDERS : EMPTY_FOLDERS),
    [clientNow]
  );
  const demoCards = useMemo(
    () => (clientNow ? createDemoStudyCards(year) : EMPTY_CARDS),
    [clientNow, year]
  );
  const demoInbox = useMemo(
    () => (clientNow ? DEMO_INBOX : EMPTY_INBOX),
    [clientNow]
  );
  const demoSessions = useMemo(() => {
    if (!clientNow) return EMPTY_SESSIONS;
    const wk = getIsoWeekInfo(clientNow).weekKey;
    return createDemoSessions(wk, getIsoWeekDates(wk));
  }, [clientNow]);
  const demoGoals = useMemo(
    () => (clientNow ? createDemoGoals(year) : EMPTY_GOALS),
    [clientNow, year]
  );
  const demoSettings = useMemo(
    () => (clientNow ? DEMO_SETTINGS : DEFAULT_USER_SETTINGS),
    [clientNow]
  );

  // Local Preview stores (zero setState inside useEffect)
  const localFolders = useLocalStore(
    LOCAL_KEYS.studyFolders,
    demoFolders,
    EMPTY_FOLDERS
  );
  const localCards = useLocalStore(
    LOCAL_KEYS.studyCards,
    demoCards,
    EMPTY_CARDS
  );
  const localInbox = useLocalStore(
    LOCAL_KEYS.studyInbox,
    demoInbox,
    EMPTY_INBOX
  );
  const localSessions = useLocalStore(
    LOCAL_KEYS.studySessions,
    demoSessions,
    EMPTY_SESSIONS
  );
  const localGoals = useLocalStore(LOCAL_KEYS.goals, demoGoals, EMPTY_GOALS);
  const localSettings = useLocalStore(
    LOCAL_KEYS.settings,
    demoSettings,
    DEFAULT_USER_SETTINGS
  );

  // Remote Firestore realtime state
  const [remoteFolders, setRemoteFolders] = useState<StudyFolder[]>(EMPTY_FOLDERS);
  const [remoteCards, setRemoteCards] = useState<StudyCard[]>(EMPTY_CARDS);
  const [remoteInbox, setRemoteInbox] = useState<StudyInboxItem[]>(EMPTY_INBOX);
  const [remoteSessions, setRemoteSessions] =
    useState<StudySession[]>(EMPTY_SESSIONS);
  const [remoteGoals, setRemoteGoals] = useState<YearlyGoal[]>(EMPTY_GOALS);
  const [remoteSettings, setRemoteSettings] = useState<UserSettings>(
    DEFAULT_USER_SETTINGS
  );
  const [remoteLoaded, setRemoteLoaded] = useState(false);

  useEffect(() => {
    if (!useFirestore || !uid || !db) return;

    const unsubFolders = onSnapshot(
      collection(db, "users", uid, COLLECTIONS.studyFolders),
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as StudyFolder),
          id: d.id,
        }));
        setRemoteFolders(sortByOrder(list));
      }
    );

    const unsubCards = onSnapshot(
      collection(db, "users", uid, COLLECTIONS.studyCards),
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as StudyCard),
          id: d.id,
        }));
        setRemoteCards(sortByOrder(list));
        setRemoteLoaded(true);
      }
    );

    const unsubInbox = onSnapshot(
      collection(db, "users", uid, COLLECTIONS.studyInbox),
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as StudyInboxItem),
          id: d.id,
        }));
        setRemoteInbox(sortInboxNewestFirst(list));
      }
    );

    const unsubSessions = onSnapshot(
      collection(db, "users", uid, COLLECTIONS.studySessions),
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as StudySession),
          id: d.id,
        }));
        setRemoteSessions(list);
      }
    );

    const unsubGoals = onSnapshot(
      collection(db, "users", uid, COLLECTIONS.goals),
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as YearlyGoal),
          id: d.id,
        }));
        setRemoteGoals(sortByOrder(list));
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, "users", uid, COLLECTIONS.settings, "general"),
      (snap) => {
        if (snap.exists()) {
          setRemoteSettings({
            ...DEFAULT_USER_SETTINGS,
            ...(snap.data() as Partial<UserSettings>),
          });
        } else {
          setRemoteSettings(DEFAULT_USER_SETTINGS);
        }
      }
    );

    return () => {
      unsubFolders();
      unsubCards();
      unsubInbox();
      unsubSessions();
      unsubGoals();
      unsubSettings();
    };
  }, [useFirestore, uid, db]);

  const folders = useMemo(
    () => sortByOrder(useFirestore ? remoteFolders : localFolders),
    [useFirestore, remoteFolders, localFolders]
  );
  const cards = useMemo(
    () => sortByOrder(useFirestore ? remoteCards : localCards),
    [useFirestore, remoteCards, localCards]
  );
  const inbox = useMemo(
    () => sortInboxNewestFirst(useFirestore ? remoteInbox : localInbox),
    [useFirestore, remoteInbox, localInbox]
  );
  const sessions = useFirestore ? remoteSessions : localSessions;
  const allGoals = useFirestore ? remoteGoals : localGoals;
  const settings = useFirestore ? remoteSettings : localSettings;

  const yearGoals = useMemo(
    () =>
      allGoals
        .filter((g) => g.year === year)
        .sort((a, b) => a.month - b.month || a.order - b.order),
    [allGoals, year]
  );

  const wipLimit = Math.max(1, settings.studyWipLimit || 3);
  const loading = useFirestore ? !remoteLoaded : !clientNow;

  // Helpers to read latest local arrays safely before writing
  const getCurrentLocalCards = useCallback(
    () => readCachedLocal<StudyCard[]>(LOCAL_KEYS.studyCards, demoCards),
    [demoCards]
  );
  const getCurrentLocalFolders = useCallback(
    () => readCachedLocal<StudyFolder[]>(LOCAL_KEYS.studyFolders, demoFolders),
    [demoFolders]
  );
  const getCurrentLocalInbox = useCallback(
    () => readCachedLocal<StudyInboxItem[]>(LOCAL_KEYS.studyInbox, demoInbox),
    [demoInbox]
  );
  const getCurrentLocalSessions = useCallback(
    () => readCachedLocal<StudySession[]>(LOCAL_KEYS.studySessions, demoSessions),
    [demoSessions]
  );
  const getCurrentLocalGoals = useCallback(
    () => readCachedLocal<YearlyGoal[]>(LOCAL_KEYS.goals, demoGoals),
    [demoGoals]
  );

  // --- Folder CRUD ---
  const createFolder = useCallback(
    async (name: string, color: PastelColor): Promise<StudyFolder> => {
      const trimmed = name.trim().slice(0, 100);
      if (!trimmed) throw new Error("Tên chủ đề không được để trống.");

      if (useFirestore && uid && db) {
        const ref = doc(collection(db, "users", uid, COLLECTIONS.studyFolders));
        const nextOrder = folders.length;
        await setDoc(ref, {
          id: ref.id,
          name: trimmed,
          color,
          order: nextOrder,
          createdAt: serverTimestamp(),
        });
        return { id: ref.id, name: trimmed, color, order: nextOrder };
      }

      const current = getCurrentLocalFolders();
      const created: StudyFolder = {
        id: generateId("f"),
        name: trimmed,
        color,
        order: current.length,
        createdAt: new Date().toISOString(),
      };
      writeLocal(LOCAL_KEYS.studyFolders, [...current, created]);
      return created;
    },
    [useFirestore, uid, db, folders.length, getCurrentLocalFolders]
  );

  const updateFolder = useCallback(
    async (folderId: string, name: string, color: PastelColor): Promise<void> => {
      const trimmed = name.trim().slice(0, 100);
      if (!trimmed) throw new Error("Tên chủ đề không được để trống.");

      if (useFirestore && uid && db) {
        await updateDoc(
          doc(db, "users", uid, COLLECTIONS.studyFolders, folderId),
          { name: trimmed, color }
        );
        return;
      }

      const current = getCurrentLocalFolders();
      writeLocal(
        LOCAL_KEYS.studyFolders,
        current.map((f) =>
          f.id === folderId ? { ...f, name: trimmed, color } : f
        )
      );
    },
    [useFirestore, uid, db, getCurrentLocalFolders]
  );

  const deleteFolder = useCallback(
    async (folderId: string): Promise<void> => {
      if (useFirestore && uid && db) {
        await deleteDoc(
          doc(db, "users", uid, COLLECTIONS.studyFolders, folderId)
        );
        return;
      }
      const current = getCurrentLocalFolders();
      writeLocal(
        LOCAL_KEYS.studyFolders,
        current.filter((f) => f.id !== folderId)
      );
    },
    [useFirestore, uid, db, getCurrentLocalFolders]
  );

  // --- Inbox CRUD & Atomic Convert ---
  const addInboxItem = useCallback(
    async (content: string): Promise<void> => {
      const trimmed = content.trim().slice(0, 2000);
      if (!trimmed) return;

      if (useFirestore && uid && db) {
        const ref = doc(collection(db, "users", uid, COLLECTIONS.studyInbox));
        await setDoc(ref, {
          id: ref.id,
          content: trimmed,
          source: "web",
          status: "pending",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const current = getCurrentLocalInbox();
      const item: StudyInboxItem = {
        id: generateId("in"),
        content: trimmed,
        source: "web",
        status: "pending",
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      writeLocal(LOCAL_KEYS.studyInbox, [item, ...current]);
    },
    [useFirestore, uid, db, getCurrentLocalInbox]
  );

  const dismissInboxItem = useCallback(
    async (itemId: string): Promise<void> => {
      if (useFirestore && uid && db) {
        await updateDoc(doc(db, "users", uid, COLLECTIONS.studyInbox, itemId), {
          status: "dismissed",
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const current = getCurrentLocalInbox();
      writeLocal(
        LOCAL_KEYS.studyInbox,
        current.map((item) =>
          item.id === itemId
            ? { ...item, status: "dismissed", updatedAt: nowIso }
            : item
        )
      );
    },
    [useFirestore, uid, db, getCurrentLocalInbox]
  );

  /**
   * Atomic writeBatch flow:
   * Create studyCards/{newId} (column: 'planned') + update studyInbox/{itemId} (status: 'converted', convertedCardId: newId)
   */
  const convertInboxToCard = useCallback(
    async (itemId: string, input: ConvertInboxInput): Promise<void> => {
      const trimmedTitle = input.title.trim().slice(0, 200);
      if (!trimmedTitle) throw new Error("Tiêu đề thẻ không được để trống.");
      if (!input.folderId) throw new Error("Vui lòng chọn Chủ đề/Folder.");

      const estimatedMinutes = Math.max(
        0,
        Math.min(100_000, Math.round(input.estimatedMinutes || 0))
      );
      const validWeekKey =
        input.targetWeekKey && ISO_WEEK_REGEX.test(input.targetWeekKey.trim())
          ? input.targetWeekKey.trim()
          : undefined;

      const plannedCount = cards.filter((c) => c.column === "planned").length;

      if (useFirestore && uid && db) {
        const batch = writeBatch(db);
        const newCardRef = doc(
          collection(db, "users", uid, COLLECTIONS.studyCards)
        );
        const inboxRef = doc(db, "users", uid, COLLECTIONS.studyInbox, itemId);

        const cardDoc: Record<string, unknown> = {
          id: newCardRef.id,
          folderId: input.folderId,
          title: trimmedTitle,
          column: "planned",
          estimatedMinutes,
          checklist: [],
          links: [],
          outputType: input.outputType,
          outputNote: "",
          order: plannedCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (validWeekKey) {
          cardDoc.targetWeekKey = validWeekKey;
        }

        batch.set(newCardRef, cardDoc);
        batch.update(inboxRef, {
          status: "converted",
          convertedCardId: newCardRef.id,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return;
      }

      const nowIso = new Date().toISOString();
      const newCardId = generateId("sc");
      const currentCards = getCurrentLocalCards();
      const currentInbox = getCurrentLocalInbox();

      const newCard: StudyCard = {
        id: newCardId,
        folderId: input.folderId,
        title: trimmedTitle,
        column: "planned",
        estimatedMinutes,
        checklist: [],
        links: [],
        outputType: input.outputType,
        outputNote: "",
        ...(validWeekKey ? { targetWeekKey: validWeekKey } : {}),
        order: currentCards.filter((c) => c.column === "planned").length,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      writeLocal(LOCAL_KEYS.studyCards, [...currentCards, newCard]);
      writeLocal(
        LOCAL_KEYS.studyInbox,
        currentInbox.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: "converted",
                convertedCardId: newCardId,
                updatedAt: nowIso,
              }
            : item
        )
      );
    },
    [
      cards,
      useFirestore,
      uid,
      db,
      getCurrentLocalCards,
      getCurrentLocalInbox,
    ]
  );

  // --- StudyCard CRUD + Atomic Mastered Batch + Review Queue ---
  const createCard = useCallback(
    async (input: StudyCardInput): Promise<void> => {
      const trimmedTitle = input.title.trim().slice(0, 200);
      if (!trimmedTitle) throw new Error("Tiêu đề thẻ không được để trống.");
      if (!input.folderId) throw new Error("Vui lòng chọn Chủ đề/Folder.");

      const trimmedNote = input.outputNote.trim().slice(0, 10_000);
      if (input.column === "mastered" && !trimmedNote) {
        throw new Error(
          "Cần nhập mô tả hoặc link sản phẩm đầu ra khi đặt cột Đã nắm vững."
        );
      }

      const estimatedMinutes = Math.max(
        0,
        Math.min(100_000, Math.round(input.estimatedMinutes || 0))
      );
      const validWeekKey =
        input.targetWeekKey && ISO_WEEK_REGEX.test(input.targetWeekKey.trim())
          ? input.targetWeekKey.trim()
          : undefined;
      const checklist = input.checklist
        .map((c) => ({ ...c, text: c.text.trim() }))
        .filter((c) => c.text.length > 0)
        .slice(0, 100);
      const links = input.links
        .map((l) => ({ title: l.title.trim(), url: l.url.trim() }))
        .filter((l) => l.title.length > 0 && l.url.length > 0)
        .slice(0, 50);

      const now = new Date();
      const schedule =
        input.column === "mastered" ? computeNextReviewSchedule(now) : null;
      const colOrder = cards.filter((c) => c.column === input.column).length;
      const pinnedGoalExists =
        Boolean(input.pinnedGoalId) &&
        allGoals.some((g) => g.id === input.pinnedGoalId);

      if (useFirestore && uid && db) {
        const batch = writeBatch(db);
        const cardRef = doc(collection(db, "users", uid, COLLECTIONS.studyCards));
        const cardDoc: Record<string, unknown> = {
          id: cardRef.id,
          folderId: input.folderId,
          title: trimmedTitle,
          column: input.column,
          estimatedMinutes,
          checklist,
          links,
          outputType: input.outputType,
          outputNote: trimmedNote,
          order: colOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (validWeekKey) cardDoc.targetWeekKey = validWeekKey;
        if (schedule) {
          cardDoc.masteredAt = Timestamp.fromDate(now);
          cardDoc.nextReviewAt = Timestamp.fromDate(schedule.nextReviewAt);
          cardDoc.reviewIntervalDays = schedule.reviewIntervalDays;
        }
        if (input.pinnedGoalId && input.pinnedYear && input.pinnedMonth) {
          cardDoc.pinnedGoalId = input.pinnedGoalId;
          cardDoc.pinnedYear = input.pinnedYear;
          cardDoc.pinnedMonth = input.pinnedMonth;
        }

        batch.set(cardRef, cardDoc);

        if (input.column === "mastered" && input.pinnedGoalId && pinnedGoalExists) {
          batch.update(
            doc(db, "users", uid, COLLECTIONS.goals, input.pinnedGoalId),
            {
              status: "done",
              linkedStudyCardId: cardRef.id,
              updatedAt: serverTimestamp(),
            }
          );
        } else if (input.pinnedGoalId && pinnedGoalExists) {
          batch.update(
            doc(db, "users", uid, COLLECTIONS.goals, input.pinnedGoalId),
            {
              linkedStudyCardId: cardRef.id,
              updatedAt: serverTimestamp(),
            }
          );
        }

        await batch.commit();
        return;
      }

      const nowIso = now.toISOString();
      const newCardId = generateId("sc");
      const currentCards = getCurrentLocalCards();
      const newCard: StudyCard = {
        id: newCardId,
        folderId: input.folderId,
        title: trimmedTitle,
        column: input.column,
        estimatedMinutes,
        checklist,
        links,
        outputType: input.outputType,
        outputNote: trimmedNote,
        ...(validWeekKey ? { targetWeekKey: validWeekKey } : {}),
        ...(schedule
          ? {
              masteredAt: nowIso,
              nextReviewAt: schedule.nextReviewAt.toISOString(),
              reviewIntervalDays: schedule.reviewIntervalDays,
            }
          : {}),
        ...(input.pinnedGoalId && input.pinnedYear && input.pinnedMonth
          ? {
              pinnedGoalId: input.pinnedGoalId,
              pinnedYear: input.pinnedYear,
              pinnedMonth: input.pinnedMonth,
            }
          : {}),
        order: currentCards.filter((c) => c.column === input.column).length,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      writeLocal(LOCAL_KEYS.studyCards, [...currentCards, newCard]);

      if (input.pinnedGoalId) {
        const currentGoals = getCurrentLocalGoals();
        writeLocal(
          LOCAL_KEYS.goals,
          currentGoals.map((g) =>
            g.id === input.pinnedGoalId
              ? {
                  ...g,
                  linkedStudyCardId: newCardId,
                  status: input.column === "mastered" ? "done" : g.status,
                  updatedAt: nowIso,
                }
              : g
          )
        );
      }
    },
    [
      cards,
      allGoals,
      useFirestore,
      uid,
      db,
      getCurrentLocalCards,
      getCurrentLocalGoals,
    ]
  );

  const updateCard = useCallback(
    async (card: StudyCard, input: StudyCardInput): Promise<void> => {
      const trimmedTitle = input.title.trim().slice(0, 200);
      if (!trimmedTitle) throw new Error("Tiêu đề thẻ không được để trống.");
      if (!input.folderId) throw new Error("Vui lòng chọn Chủ đề/Folder.");

      const trimmedNote = input.outputNote.trim().slice(0, 10_000);
      if (input.column === "mastered" && !trimmedNote) {
        throw new Error(
          "Cần nhập mô tả hoặc link sản phẩm đầu ra khi chuyển sang Đã nắm vững."
        );
      }

      const estimatedMinutes = Math.max(
        0,
        Math.min(100_000, Math.round(input.estimatedMinutes || 0))
      );
      const validWeekKey =
        input.targetWeekKey && ISO_WEEK_REGEX.test(input.targetWeekKey.trim())
          ? input.targetWeekKey.trim()
          : undefined;
      const checklist = input.checklist
        .map((c) => ({ ...c, text: c.text.trim() }))
        .filter((c) => c.text.length > 0)
        .slice(0, 100);
      const links = input.links
        .map((l) => ({ title: l.title.trim(), url: l.url.trim() }))
        .filter((l) => l.title.length > 0 && l.url.length > 0)
        .slice(0, 50);

      const now = new Date();
      const enteringMastered =
        input.column === "mastered" &&
        (card.column !== "mastered" || !card.nextReviewAt);
      const schedule = enteringMastered ? computeNextReviewSchedule(now) : null;
      const pinnedGoalExists =
        Boolean(input.pinnedGoalId) &&
        allGoals.some((g) => g.id === input.pinnedGoalId);

      if (useFirestore && uid && db) {
        const batch = writeBatch(db);
        const cardRef = doc(db, "users", uid, COLLECTIONS.studyCards, card.id);
        const updates: Record<string, unknown | FieldValue> = {
          folderId: input.folderId,
          title: trimmedTitle,
          column: input.column,
          estimatedMinutes,
          checklist,
          links,
          outputType: input.outputType,
          outputNote: trimmedNote,
          targetWeekKey: validWeekKey ?? deleteField(),
          pinnedGoalId:
            input.pinnedGoalId && input.pinnedYear && input.pinnedMonth
              ? input.pinnedGoalId
              : deleteField(),
          pinnedYear:
            input.pinnedGoalId && input.pinnedYear && input.pinnedMonth
              ? input.pinnedYear
              : deleteField(),
          pinnedMonth:
            input.pinnedGoalId && input.pinnedYear && input.pinnedMonth
              ? input.pinnedMonth
              : deleteField(),
          updatedAt: serverTimestamp(),
        };

        if (schedule) {
          updates.masteredAt = Timestamp.fromDate(now);
          updates.nextReviewAt = Timestamp.fromDate(schedule.nextReviewAt);
          updates.reviewIntervalDays = schedule.reviewIntervalDays;
        }

        batch.update(cardRef, updates);

        if (input.column === "mastered" && input.pinnedGoalId && pinnedGoalExists) {
          batch.update(
            doc(db, "users", uid, COLLECTIONS.goals, input.pinnedGoalId),
            {
              status: "done",
              linkedStudyCardId: card.id,
              updatedAt: serverTimestamp(),
            }
          );
        } else if (
          input.pinnedGoalId &&
          input.pinnedGoalId !== card.pinnedGoalId &&
          pinnedGoalExists
        ) {
          batch.update(
            doc(db, "users", uid, COLLECTIONS.goals, input.pinnedGoalId),
            {
              linkedStudyCardId: card.id,
              updatedAt: serverTimestamp(),
            }
          );
        }

        await batch.commit();
        return;
      }

      const nowIso = now.toISOString();
      const currentCards = getCurrentLocalCards();
      writeLocal(
        LOCAL_KEYS.studyCards,
        currentCards.map((c) => {
          if (c.id !== card.id) return c;
          const next: StudyCard = {
            ...c,
            folderId: input.folderId,
            title: trimmedTitle,
            column: input.column,
            estimatedMinutes,
            checklist,
            links,
            outputType: input.outputType,
            outputNote: trimmedNote,
            updatedAt: nowIso,
          };
          if (validWeekKey) {
            next.targetWeekKey = validWeekKey;
          } else {
            delete next.targetWeekKey;
          }
          if (input.pinnedGoalId && input.pinnedYear && input.pinnedMonth) {
            next.pinnedGoalId = input.pinnedGoalId;
            next.pinnedYear = input.pinnedYear;
            next.pinnedMonth = input.pinnedMonth;
          } else {
            delete next.pinnedGoalId;
            delete next.pinnedYear;
            delete next.pinnedMonth;
          }
          if (schedule) {
            next.masteredAt = nowIso;
            next.nextReviewAt = schedule.nextReviewAt.toISOString();
            next.reviewIntervalDays = schedule.reviewIntervalDays;
          }
          return next;
        })
      );

      if (input.pinnedGoalId) {
        const currentGoals = getCurrentLocalGoals();
        writeLocal(
          LOCAL_KEYS.goals,
          currentGoals.map((g) =>
            g.id === input.pinnedGoalId
              ? {
                  ...g,
                  linkedStudyCardId: card.id,
                  status: input.column === "mastered" ? "done" : g.status,
                  updatedAt: nowIso,
                }
              : g
          )
        );
      }
    },
    [
      allGoals,
      useFirestore,
      uid,
      db,
      getCurrentLocalCards,
      getCurrentLocalGoals,
    ]
  );

  /**
   * Moves a card across Kanban columns.
   * When targetColumn === 'mastered', uses writeBatch to:
   * 1. Validate non-empty outputNote & compute 30-day review schedule
   * 2. Atomically update goals/{pinnedGoalId}.status = 'done' if pinnedGoalId exists
   */
  const moveCardToColumn = useCallback(
    async (
      card: StudyCard,
      targetColumn: KanbanColumn,
      masterPayload?: MasterOutputPayload
    ): Promise<void> => {
      if (card.column === targetColumn && !masterPayload) return;

      const nextOrder = cards.filter(
        (c) => c.column === targetColumn && c.id !== card.id
      ).length;

      if (targetColumn === "mastered") {
        const finalOutputType = masterPayload?.outputType ?? card.outputType;
        const finalOutputNote = (
          masterPayload?.outputNote ?? card.outputNote
        )
          .trim()
          .slice(0, 10_000);

        if (!finalOutputNote) {
          throw new Error(
            "Vui lòng nhập mô tả hoặc link sản phẩm đầu ra trước khi chuyển sang Đã nắm vững."
          );
        }

        const now = new Date();
        const schedule = computeNextReviewSchedule(now);
        const pinnedGoalExists =
          Boolean(card.pinnedGoalId) &&
          allGoals.some((g) => g.id === card.pinnedGoalId);

        if (useFirestore && uid && db) {
          const batch = writeBatch(db);
          const cardRef = doc(
            db,
            "users",
            uid,
            COLLECTIONS.studyCards,
            card.id
          );
          batch.update(cardRef, {
            column: "mastered",
            outputType: finalOutputType,
            outputNote: finalOutputNote,
            masteredAt: Timestamp.fromDate(now),
            nextReviewAt: Timestamp.fromDate(schedule.nextReviewAt),
            reviewIntervalDays: schedule.reviewIntervalDays,
            order: nextOrder,
            updatedAt: serverTimestamp(),
          });

          if (card.pinnedGoalId && pinnedGoalExists) {
            batch.update(
              doc(db, "users", uid, COLLECTIONS.goals, card.pinnedGoalId),
              {
                status: "done",
                updatedAt: serverTimestamp(),
              }
            );
          }

          await batch.commit();
          return;
        }

        const nowIso = now.toISOString();
        const currentCards = getCurrentLocalCards();
        writeLocal(
          LOCAL_KEYS.studyCards,
          currentCards.map((c) =>
            c.id === card.id
              ? {
                  ...c,
                  column: "mastered",
                  outputType: finalOutputType,
                  outputNote: finalOutputNote,
                  masteredAt: nowIso,
                  nextReviewAt: schedule.nextReviewAt.toISOString(),
                  reviewIntervalDays: schedule.reviewIntervalDays,
                  order: nextOrder,
                  updatedAt: nowIso,
                }
              : c
          )
        );

        if (card.pinnedGoalId) {
          const currentGoals = getCurrentLocalGoals();
          writeLocal(
            LOCAL_KEYS.goals,
            currentGoals.map((g) =>
              g.id === card.pinnedGoalId
                ? { ...g, status: "done", updatedAt: nowIso }
                : g
            )
          );
        }
        return;
      }

      if (useFirestore && uid && db) {
        await updateDoc(doc(db, "users", uid, COLLECTIONS.studyCards, card.id), {
          column: targetColumn,
          order: nextOrder,
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const currentCards = getCurrentLocalCards();
      writeLocal(
        LOCAL_KEYS.studyCards,
        currentCards.map((c) =>
          c.id === card.id
            ? { ...c, column: targetColumn, order: nextOrder, updatedAt: nowIso }
            : c
        )
      );
    },
    [
      cards,
      allGoals,
      useFirestore,
      uid,
      db,
      getCurrentLocalCards,
      getCurrentLocalGoals,
    ]
  );

  /**
   * Advances the spaced-review schedule (30 -> 60 or 60 -> 60 days).
   */
  const completeReview = useCallback(
    async (card: StudyCard): Promise<void> => {
      const now = new Date();
      const schedule = computeNextReviewSchedule(now, card.reviewIntervalDays);

      if (useFirestore && uid && db) {
        await updateDoc(doc(db, "users", uid, COLLECTIONS.studyCards, card.id), {
          reviewIntervalDays: schedule.reviewIntervalDays,
          nextReviewAt: Timestamp.fromDate(schedule.nextReviewAt),
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const nowIso = now.toISOString();
      const currentCards = getCurrentLocalCards();
      writeLocal(
        LOCAL_KEYS.studyCards,
        currentCards.map((c) =>
          c.id === card.id
            ? {
                ...c,
                reviewIntervalDays: schedule.reviewIntervalDays,
                nextReviewAt: schedule.nextReviewAt.toISOString(),
                updatedAt: nowIso,
              }
            : c
        )
      );
    },
    [useFirestore, uid, db, getCurrentLocalCards]
  );

  const deleteCard = useCallback(
    async (cardId: string): Promise<void> => {
      if (useFirestore && uid && db) {
        const batch = writeBatch(db);
        batch.delete(doc(db, "users", uid, COLLECTIONS.studyCards, cardId));
        sessions
          .filter((s) => s.cardId === cardId)
          .forEach((s) => {
            batch.delete(
              doc(db, "users", uid, COLLECTIONS.studySessions, s.id)
            );
          });
        await batch.commit();
        return;
      }

      const currentCards = getCurrentLocalCards();
      const currentSessions = getCurrentLocalSessions();
      writeLocal(
        LOCAL_KEYS.studyCards,
        currentCards.filter((c) => c.id !== cardId)
      );
      writeLocal(
        LOCAL_KEYS.studySessions,
        currentSessions.filter((s) => s.cardId !== cardId)
      );
    },
    [
      useFirestore,
      uid,
      db,
      sessions,
      getCurrentLocalCards,
      getCurrentLocalSessions,
    ]
  );

  // --- Weekly Research All-day Sessions ---
  const toggleSession = useCallback(
    async (
      card: StudyCard,
      folderColor: PastelColor,
      weekKey: string,
      date: string
    ): Promise<void> => {
      const existing = sessions.find(
        (s) => s.cardId === card.id && s.date === date
      );

      if (useFirestore && uid && db) {
        if (existing) {
          await deleteDoc(
            doc(db, "users", uid, COLLECTIONS.studySessions, existing.id)
          );
          return;
        }
        const ref = doc(collection(db, "users", uid, COLLECTIONS.studySessions));
        await setDoc(ref, {
          id: ref.id,
          cardId: card.id,
          cardTitleSnapshot: card.title.slice(0, 200),
          folderColorSnapshot: folderColor,
          weekKey,
          date,
          isCompleted: false,
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const current = getCurrentLocalSessions();
      const localExisting = current.find(
        (s) => s.cardId === card.id && s.date === date
      );
      if (localExisting) {
        writeLocal(
          LOCAL_KEYS.studySessions,
          current.filter((s) => s.id !== localExisting.id)
        );
        return;
      }
      const next: StudySession = {
        id: generateId("ss"),
        cardId: card.id,
        cardTitleSnapshot: card.title.slice(0, 200),
        folderColorSnapshot: folderColor,
        weekKey,
        date,
        isCompleted: false,
        updatedAt: new Date().toISOString(),
      };
      writeLocal(LOCAL_KEYS.studySessions, [...current, next]);
    },
    [sessions, useFirestore, uid, db, getCurrentLocalSessions]
  );

  const removeSession = useCallback(
    async (sessionId: string): Promise<void> => {
      if (useFirestore && uid && db) {
        await deleteDoc(
          doc(db, "users", uid, COLLECTIONS.studySessions, sessionId)
        );
        return;
      }
      const current = getCurrentLocalSessions();
      writeLocal(
        LOCAL_KEYS.studySessions,
        current.filter((s) => s.id !== sessionId)
      );
    },
    [useFirestore, uid, db, getCurrentLocalSessions]
  );

  const toggleSessionCompleted = useCallback(
    async (session: StudySession): Promise<void> => {
      if (useFirestore && uid && db) {
        await updateDoc(
          doc(db, "users", uid, COLLECTIONS.studySessions, session.id),
          {
            isCompleted: !session.isCompleted,
            updatedAt: serverTimestamp(),
          }
        );
        return;
      }
      const current = getCurrentLocalSessions();
      writeLocal(
        LOCAL_KEYS.studySessions,
        current.map((s) =>
          s.id === session.id
            ? {
                ...s,
                isCompleted: !s.isCompleted,
                updatedAt: new Date().toISOString(),
              }
            : s
        )
      );
    },
    [useFirestore, uid, db, getCurrentLocalSessions]
  );

  const saveSessionGoogleEventIds = useCallback(
    async (eventIdsBySessionId: Record<string, string>): Promise<void> => {
      const entries = Object.entries(eventIdsBySessionId);
      if (entries.length === 0) return;

      if (useFirestore && uid && db) {
        const batch = writeBatch(db);
        for (const [sessionId, googleEventId] of entries) {
          batch.update(
            doc(db, "users", uid, COLLECTIONS.studySessions, sessionId),
            {
              googleEventId: googleEventId.slice(0, 256),
              updatedAt: serverTimestamp(),
            }
          );
        }
        await batch.commit();
        return;
      }

      const nowIso = new Date().toISOString();
      const current = getCurrentLocalSessions();
      writeLocal(
        LOCAL_KEYS.studySessions,
        current.map((s) =>
          eventIdsBySessionId[s.id]
            ? {
                ...s,
                googleEventId: eventIdsBySessionId[s.id],
                updatedAt: nowIso,
              }
            : s
        )
      );
    },
    [useFirestore, uid, db, getCurrentLocalSessions]
  );

  return {
    folders,
    cards,
    inbox,
    sessions,
    yearGoals,
    wipLimit,
    googleCalendarSettings: settings.googleCalendar,
    loading,
    useFirestore,
    createFolder,
    updateFolder,
    deleteFolder,
    addInboxItem,
    dismissInboxItem,
    convertInboxToCard,
    createCard,
    updateCard,
    moveCardToColumn,
    completeReview,
    deleteCard,
    toggleSession,
    removeSession,
    toggleSessionCompleted,
    saveSessionGoogleEventIds,
  };
}
