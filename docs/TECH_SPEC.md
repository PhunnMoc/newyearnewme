# Technical Specification: Yearly Goal & Habit Planner (`newyearnewme`)

## 1. Tổng quan kiến trúc (System Architecture)

Hệ thống gồm **2 ứng dụng client** dùng chung một **Firebase backend** (Auth + Cloud Firestore) cho đồng bộ realtime & offline-first:

```text
┌────────────────────────────────────┐
│  Web App (Next.js on Vercel)       │
│  - Planning, Kanban, Calendar      │
│  - Charts & Canvas Wallpaper Studio│
│  - Google Calendar Sync (1-way)    │
└──────────────────┬─────────────────┘
                   │ Firebase Web SDK (Auth + Firestore Realtime)
                   ▼
┌────────────────────────────────────┐
│        Firebase (Backend)          │
│  - Firebase Auth (Google Sign-In)  │
│  - Cloud Firestore (users/{uid}/..)│
└──────────────────┬─────────────────┘
                   │ Firebase Android SDK (Auth + Firestore Offline Cache)
                   ▼
┌────────────────────────────────────┐
│  Android App (Kotlin + Compose)    │
│  - Check-in <10s & Kanban Pager    │
│  - Tự cập nhật Widget Snapshot     │
└──────────────────┬─────────────────┘
                   │ Write snapshot (khi app đổi dữ liệu)
                   ▼
┌────────────────────────────────────┐
│  DataStore (Widget Snapshot JSON)  │
└──────────────────┬─────────────────┘
                   │ Read-only render
                   ▼
┌────────────────────────────────────┐
│  4 Jetpack Glance Widgets          │
│  - Nút ↻ Reload: kéo Firestore 1   │
│    lần → ghi DataStore → redraw    │
│  - Tap: Deep Link vào đúng màn App │
└────────────────────────────────────┘
```

### Nguyên tắc thiết kế kiến trúc
* **Không cần backend server tự quản lý:** Mọi dữ liệu người dùng đọc/ghi trực tiếp qua Firebase SDK kèm Firestore Security Rules cách ly theo `uid`.
* **Widget siêu gọn (Read-Only + Reload):** Không dùng `WorkManager`, không dùng `Room` write queue cho widget. Dữ liệu widget đọc từ `DataStore` (cập nhật tự động khi dùng app, hoặc khi người dùng bấm nút `↻ Reload` trên widget).
* **Derived Streaks:** Không lưu cứng số `streak` dễ lệch khi sửa dữ liệu cũ; cả Web và Android tính động từ lịch sử `weeklyHealth` theo cùng một quy tắc.

---

## 2. Tech Stack chi tiết

### 2.1. Backend & Auth (Firebase)
* **Authentication:** Firebase Auth với **Google Sign-In** (Web: `signInWithPopup` / `signInWithRedirect`; Android: Credential Manager + Firebase Auth).
* **Database:** Cloud Firestore (bật sẵn local offline persistence trên cả Web và Android).
* **Security:** Firestore Security Rules tại `firebase/firestore.rules` (chỉ chủ tài khoản `request.auth.uid == userId` mới được đọc/ghi dữ liệu dưới `users/{userId}/**`, validate kiểu dữ liệu và giới hạn trường).

### 2.2. Web App (`apps/web` — Next.js trên Vercel)
* **Framework:** Next.js (App Router) + React + TypeScript.
* **Hosting:** Vercel (deploy tự động từ nhánh `main` trên GitHub, root directory `apps/web`).
* **Styling & UI:**
  * Tailwind CSS map token trực tiếp từ `docs/DESIGN.md` (*Chronicle Slate* trên Stitch).
  * `shadcn/ui` (Radix UI primitives) cho Modal, Drawer, Popover, Select, Dialog.
  * `lucide-react` cho bộ icon tối giản.
* **Tương tác chuyên biệt:**
  * **Kanban & Weekly Calendar Drag & Drop:** `@dnd-kit/core` + `@dnd-kit/sortable`.
  * **Biểu đồ (Cân nặng & Tiết kiệm 12 tháng):** `Recharts`.
  * **Wallpaper Studio:** Render client-side bằng **HTML5 Canvas 2D / SVG → PNG** (xuất chuẩn 4K, hỗ trợ ảnh nền cục bộ cho *Photo Overlay* mà không cần upload lên Storage).
  * **Google Calendar Sync:** Google Identity Services (GIS) OAuth token trên trình duyệt để đẩy 1 chiều các `StudySession` lên sub-calendar *"Yearly Study Plan"* (có thể nâng cấp sang Next.js Route Handlers `/api/calendar/*` nếu về sau cần refresh token server-side).
* **Lưu ý cho Next.js App Router + Firebase:**
  * Các màn hình dashboard sử dụng Firebase Client SDK đặt trong Client Components (`"use client"`), kết hợp `persistentLocalCache` của Firestore v10/v11 để mở app nhanh và đồng bộ realtime bằng `onSnapshot`.
  * Biến môi trường (`NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`) lưu trên **Vercel Environment Variables** và `.env.local` (không commit vào Git).

### 2.3. Android App (`apps/android`)
* **Ngôn ngữ & UI:** Kotlin + Jetpack Compose + Material 3 (Dynamic Color).
* **Widgets:** Jetpack Glance (`androidx.glance:glance-appwidget` + `glance-material3`) với `SizeMode.Responsive`.
* **Lưu trữ cục bộ cho Widget:** `androidx.datastore:datastore-preferences` (lưu JSON snapshot gọn nhẹ cho 4 widget + `lastSyncedAt`).
* **Kiến trúc & Thư viện:** MVVM + Repository nhẹ, Hilt DI, Navigation Compose (cấu hình Deep Links cho 4 widget), `HorizontalPager` cho Kanban, Firebase Android BOM (`firebase-auth`, `firebase-firestore`).

---

## 3. Data Model (Cloud Firestore)

Mọi collection đều nằm dưới `users/{uid}/...` để đảm bảo phân quyền chặt chẽ và sẵn sàng mở rộng nhiều năm (`year`).

### 3.1. `users/{uid}/settings/general`
```ts
interface UserSettings {
  weekStartDay: 'MON';
  studyWipLimit: number; // default: 3
  fixedExpenses: Array<{
    id: string;
    name: string;
    amount: number; // VND
  }>;
  savingRanks: {
    bronze: number;  // default: 10_000_000 (mốc đạt chuẩn)
    silver: number;  // default: 15_000_000
    gold: number;    // default: 20_000_000
    diamond: number; // default: 30_000_000
  };
  weightGoal: {
    startKg: number;
    targetKg: number;
    targetYear: number;
    targetMonth: number; // 1..12
  };
  googleCalendar?: {
    calendarId: string;
    calendarName: string; // default: "Yearly Study Plan"
    lastSyncedAt?: Timestamp;
  };
  updatedAt: Timestamp;
}
```

### 3.2. `users/{uid}/goals/{goalId}` *(Home — Overall 12 Tháng)*
```ts
type GoalCategory = 'study' | 'health' | 'saving' | 'other';
type GoalStatus = 'todo' | 'in_progress' | 'done';

interface YearlyGoal {
  id: string;
  year: number;             // e.g. 2026
  month: number;            // 1..12 (tháng hiện tại của mục tiêu)
  title: string;
  category: GoalCategory;
  status: GoalStatus;
  rolledFromMonth?: number; // nếu đã dời từ tháng trước sang (tránh đếm trùng)
  linkedStudyCardId?: string;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 3.3. `users/{uid}/studyFolders/{folderId}`
```ts
interface StudyFolder {
  id: string;
  name: string;
  color: string; // pastel token key: 'blue' | 'green' | 'amber' | 'coral' | 'lavender'
  order: number;
  createdAt: Timestamp;
}
```

### 3.4. `users/{uid}/studyCards/{cardId}` *(Kanban Board)*
```ts
type KanbanColumn = 'backlog' | 'learning' | 'practicing' | 'mastered';

interface StudyCard {
  id: string;
  folderId: string;
  title: string;
  column: KanbanColumn;
  estimatedMinutes: number;
  checklist: Array<{
    id: string;
    text: string;
    done: boolean;
  }>;
  links: Array<{
    title: string;
    url: string;
  }>;
  outputNote: string; // bắt buộc không rỗng khi chuyển sang 'mastered'
  pinnedGoalId?: string;
  pinnedYear?: number;
  pinnedMonth?: number; // 1..12
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 3.5. `users/{uid}/studySessions/{sessionId}` *(Weekly Calendar)*
```ts
interface StudySession {
  id: string;
  cardId: string;
  cardTitleSnapshot: string; // hiển thị nhanh trên lịch & widget không cần join thêm
  folderColorSnapshot: string;
  date: string;              // "YYYY-MM-DD" theo local date
  startMinute: number;       // 360 (06:00) .. 1380 (23:00)
  durationMinutes: number;   // bội số 15 hoặc 30 phút
  isCompleted: boolean;
  googleEventId?: string;
  updatedAt: Timestamp;
}
```

### 3.6. `users/{uid}/weeklyHealth/{year}-W{ww}` *(VD: `2026-W52`)*
```ts
interface WeeklyHealthLog {
  weekKey: string;         // ISO week "YYYY-Www" (T2 -> CN)
  year: number;            // ISO week-year
  isoWeek: number;         // 1..53
  gymCount: number;        // >= 0 (đạt chuẩn khi >= 3, cho phép vượt 4, 5...)
  eatingOutCount: number;  // >= 0 (đạt chuẩn khi <= 1)
  weightKg?: number;       // cân nặng ghi nhận trong tuần (tùy chọn)
  isFrozen: boolean;       // nghỉ phép / ốm: không làm gãy streak, không cộng thêm
  hasCheckedIn: boolean;   // đánh dấu tuần có xác nhận (tránh cộng streak ăn uống ảo)
  updatedAt: Timestamp;
}
```

### 3.7. `users/{uid}/monthlySavings/{year}-{mm}` *(VD: `2026-12`)*
```ts
type SavingRank = 'none' | 'bronze' | 'silver' | 'gold' | 'diamond';

interface MonthlySavingLog {
  monthKey: string;                 // "YYYY-MM"
  year: number;
  month: number;                    // 1..12
  income: number;
  fixedExpensesSnapshot: Array<{
    id: string;
    name: string;
    amount: number;
  }>;
  fixedExpensesTotal: number;
  otherExpenses: number;
  savedAmount: number;              // income - fixedExpensesTotal - otherExpenses
  standardThresholdSnapshot: number; // mốc Hạng Đồng tại thời điểm check-in
  rankSnapshot: SavingRank;         // lưu cố định bậc Rank tại thời điểm check-in
  updatedAt: Timestamp;
}
```

### 3.8. Firestore Composite Indexes dự kiến
* `goals`: `(year ASC, month ASC, order ASC)`
* `studyCards`: `(column ASC, order ASC)` và `(folderId ASC, column ASC, order ASC)`
* `studySessions`: `(date ASC, startMinute ASC)` và `(cardId ASC, date ASC)`

---

## 4. Quy tắc nghiệp vụ dùng chung (Shared Domain Rules)

Cả Web (`apps/web`) và Android (`apps/android`) phải triển khai thống nhất các quy tắc sau:

1. **Tính Streak Sức khỏe (Derived):**
   * Duyệt ngược từ **tuần đã kết thúc gần nhất** (trước tuần ISO hiện tại):
     * **Gym Streak:** Đếm liên tiếp các tuần có `gymCount >= 3` (gặp `isFrozen == true` thì bỏ qua không gãy cũng không cộng; gặp tuần thiếu log hoặc `gymCount < 3` thì dừng). Nếu tuần hiện tại đã đạt `gymCount >= 3` thì cộng thêm `+1`.
     * **Clean Eating Streak:** Đếm liên tiếp các tuần có `hasCheckedIn == true && eatingOutCount <= 1` (gặp `isFrozen == true` thì bỏ qua; gặp tuần `eatingOutCount > 1` hoặc thiếu xác nhận thì dừng). Nếu tuần hiện tại có `eatingOutCount > 1` thì streak trả về `0` ngay lập tức.
2. **Dời lịch mục tiêu (Roll-over):**
   * Cập nhật trực tiếp `goal.month = nextMonth` (nếu đang là tháng 12 thì chuyển sang `year + 1, month = 1`) và đặt `goal.rolledFromMonth = oldMonth` (nếu chưa có).
3. **Hoàn thành Kanban Card → Đồng bộ Goal trên Home:**
   * Dùng Firestore `writeBatch`: khi `studyCard.column` chuyển thành `'mastered'`, kiểm tra `outputNote.trim().length > 0`; nếu card có `pinnedGoalId`, cập nhật đồng thời `goals/{pinnedGoalId}.status = 'done'`.
4. **Cập nhật Widget Android (Read-Only + Reload):**
   * **Khi dùng Android App:** Sau mọi thao tác tạo/sửa dữ liệu trên Home / Học tập / Sức khỏe / Tiết kiệm, app tự build lại `WidgetSnapshot` và ghi vào `DataStore` rồi gọi `updateAll()` cho widget liên quan.
   * **Khi bấm nút `↻ Reload` trên Widget:** Glance `ActionCallback` đọc 1 lượt dữ liệu cần thiết từ Firestore (tuần hiện tại + chuỗi tuần gần nhất, buổi học hôm nay, card `learning`, tháng tiết kiệm gần nhất, goals năm hiện tại) → ghi `DataStore` kèm `lastSyncedAt` → gọi `updateAll()`.

---

## 5. Đặc tả kỹ thuật Wallpaper Studio (Web Client-side)

* **Engine:** HTML5 Canvas 2D (tải sẵn webfont trước khi vẽ bằng `document.fonts.ready`).
* **Export:** `canvas.toBlob('image/png')` tải trực tiếp về máy; không gửi ảnh cá nhân (*Photo Overlay*) lên server.
* **Safe Zone Presets:**
  * `desktop_16_9`: `2560×1440` (tuỳ chọn `3840×2160`) — padding trái `10%`, đáy `8%`.
  * `mobile_9_20`: `1080×2400` — padding trên `28%`.
  * `mobile_9_16`: `1080×1920` — padding trên `25%`.
  * `fold_cover_21_9`: `904×2316` — layout dọc gọn (Tháng hiện tại + 3 deadline gần nhất + thanh tiến độ).
  * `fold_inner_6_5`: `1812×2176` — chừa gutter giữa trục dọc `5%` (vùng bản lề).

---

## 6. Cấu trúc Monorepo & Lộ trình triển khai

```text
newyearnewme/
├── docs/
│   ├── PRODUCT_SPEC.md        # Đặc tả sản phẩm & UX (nguồn chuẩn)
│   ├── TECH_SPEC.md           # Đặc tả kỹ thuật, schema & quy tắc đồng bộ
│   └── DESIGN.md              # Design System (pull từ Stitch khi design xong)
├── firebase/
│   ├── firebase.json
│   ├── firestore.rules
│   └── firestore.indexes.json
└── apps/
    ├── web/                   # Next.js (App Router) + TS + Tailwind -> Vercel
    └── android/               # Kotlin + Compose + Read-only Glance Widgets
```

### Lộ trình theo pha (Phased Delivery)
* **Phase 0 — Spec & Design (Hiện tại):** Chốt `PRODUCT_SPEC.md` & `TECH_SPEC.md`, hoàn thiện các màn hình còn lại trên Stitch và pull `DESIGN.md` về repo.
* **Phase 1 — Foundation + Core Web (Vercel):** Cấu hình Firebase Auth + Firestore + Rules; khởi tạo Next.js trong `apps/web`; xây dựng **Home 12 Tháng**, **Sức khỏe**, **Tiết kiệm**, **Cài đặt** và deploy lên Vercel.
* **Phase 2 — Learning Workflow:** Xây dựng **Kanban Board** (Folder filter, WIP limit, `outputNote`), **Weekly Calendar** kéo thả và đồng bộ 1 chiều **Google Calendar**.
* **Phase 3 — Wallpaper Studio:** Render & xuất PNG chuẩn Safe Zone cho Desktop / Mobile / Fold + 3 theme (Dark Pastel, Light Pastel, Photo Overlay).
* **Phase 4 — Android App & 4 Glance Widgets:** Khởi tạo project Android trong `apps/android`, dựng 4 màn check-in nhanh (bao gồm Kanban `HorizontalPager`) và 4 Glance Widgets (Read-Only + `↻ Reload` + Deep Links).
