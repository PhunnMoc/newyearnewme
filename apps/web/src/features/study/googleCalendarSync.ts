import type { StudySession } from "@/types/domain";
import { addDaysYmd } from "./constants";

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar";
const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
const DEFAULT_CALENDAR_NAME = "Yearly Study Plan";

interface TokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: TokenResponse) => void;
  }) => TokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

function loadGisScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Chỉ hỗ trợ đồng bộ trên trình duyệt."));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Không thể tải Google Identity Services.")),
        { once: true }
      );
      return;
    }
    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Không thể tải Google Identity Services."));
    document.head.appendChild(script);
  });
}

async function requestCalendarAccessToken(clientId: string): Promise<string> {
  await loadGisScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error("Google Identity Services chưa sẵn sàng.");
  }
  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: CALENDAR_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description ||
                response.error ||
                "Không nhận được quyền truy cập Google Calendar."
            )
          );
          return;
        }
        resolve(response.access_token);
      },
    });
    client.requestAccessToken({ prompt: "" });
  });
}

interface CalendarListEntry {
  id: string;
  summary?: string;
}

async function ensureStudySubCalendar(
  accessToken: string,
  calendarName: string
): Promise<string> {
  const listRes = await fetch(
    "https://www.googleapis.com/calendar/v3/users/me/calendarList",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!listRes.ok) {
    throw new Error("Không thể đọc danh sách lịch Google Calendar.");
  }
  const listJson = (await listRes.json()) as { items?: CalendarListEntry[] };
  const existing = listJson.items?.find((item) => item.summary === calendarName);
  if (existing) return existing.id;

  const createRes = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        summary: calendarName,
        description: "Lịch Research tuần (All-day) đồng bộ từ Chronicle.",
      }),
    }
  );
  if (!createRes.ok) {
    throw new Error(`Không thể tạo sub-calendar "${calendarName}".`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export interface SyncWeekSessionsResult {
  calendarId: string;
  calendarName: string;
  syncedCount: number;
  eventIdsBySessionId: Record<string, string>;
}

/**
 * One-way client-side sync of All-day StudySessions to the "Yearly Study Plan"
 * Google Calendar sub-calendar via Google Identity Services (GIS).
 */
export async function syncWeekSessionsToGoogleCalendar(
  sessions: StudySession[],
  preferredCalendarName: string = DEFAULT_CALENDAR_NAME
): Promise<SyncWeekSessionsResult> {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error(
      "Chưa cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID cho Google Calendar OAuth."
    );
  }
  const accessToken = await requestCalendarAccessToken(clientId);
  const calendarId = await ensureStudySubCalendar(
    accessToken,
    preferredCalendarName
  );

  const eventIdsBySessionId: Record<string, string> = {};
  let syncedCount = 0;

  for (const session of sessions) {
    const payload = {
      summary: `${session.isCompleted ? "✓ " : ""}[Study] ${session.cardTitleSnapshot}`,
      description: `Chronicle Weekly Research (${session.weekKey})`,
      start: { date: session.date },
      end: { date: addDaysYmd(session.date, 1) },
    };

    const baseUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events`;
    const url = session.googleEventId
      ? `${baseUrl}/${encodeURIComponent(session.googleEventId)}`
      : baseUrl;
    const method = session.googleEventId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const eventJson = (await res.json()) as { id?: string };
      if (eventJson.id) {
        eventIdsBySessionId[session.id] = eventJson.id;
      }
      syncedCount += 1;
    }
  }

  return {
    calendarId,
    calendarName: preferredCalendarName,
    syncedCount,
    eventIdsBySessionId,
  };
}
