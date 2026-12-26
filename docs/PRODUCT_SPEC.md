# Product & Design Specification: Yearly Goal & Habit Planner

## 1. Tổng quan sản phẩm (Product Overview)
* **Mục tiêu:** Xây dựng hệ thống quản lý kế hoạch năm (12 tháng) kết hợp theo dõi 3 thói quen cốt lõi (**Học tập**, **Sức khỏe**, **Tiết kiệm**) cho nhu cầu cá nhân, hỗ trợ quản lý qua nhiều năm (`2026`, `2027`, ...).
* **Nền tảng:**
  * **Web App (Next.js trên Vercel — Desktop-first):** Dùng để lập kế hoạch tổng thể 12 tháng, quản lý học tập dạng **Kanban Board**, kéo thả lịch học tuần, xem biểu đồ chi tiết và thiết kế/xuất Wallpaper.
  * **Android App (Kotlin Compose — Mobile-first & Glance Widgets):** Dùng để check-in cực nhanh hằng ngày (dưới 10 giây) trong app và hiển thị tổng quan trực quan qua **4 Jetpack Glance Widgets (Read-Only + nút Reload + chạm mở thẳng màn tương ứng)**.
* **Hệ thống thiết kế (Design System):** *Chronicle Slate* (trên Google Stitch) — Minimalist, Modern, Clean lấy cảm hứng từ Notion: Dark Mode mặc định (`#131313` / `#1F1F1F`), hỗ trợ Light Mode, pastel accents cho danh mục/trạng thái, và Material You Dynamic Color cho Android Widgets.

---

## 2. Kiến trúc thông tin (Sitemap)

### 2.1. Web Navigation (Sidebar / Topbar)
* Bộ chọn năm ở đầu thanh điều hướng (VD: `2026`).
* 5 mục điều hướng chính:
  1. `Home (Overall 12 Tháng)`
  2. `Học tập (Kanban Board & Weekly Calendar)`
  3. `Sức khỏe (Health & Streaks)`
  4. `Tiết kiệm (Saving & Rank)`
  5. `Cài đặt (Settings: Khoản cố định, Mốc Rank, Mục tiêu cân nặng, WIP Limit, Google Calendar)`

### 2.2. Android Navigation (Bottom Bar + Widget Deep Links)
* 4 tab chính gọn nhẹ cho check-in nhanh:
  1. `Home` (Tổng quan tiến độ năm & deadline tháng hiện tại)
  2. `Học tập` (`HorizontalPager` từng cột Kanban, mặc định mở thẳng cột `Đang học`)
  3. `Sức khỏe` (Check-in Gym, Ăn ngoài, Cân nặng + hoàn tác/sửa sai trực tiếp)
  4. `Tiết kiệm` (Xem Rank năm & check-in tiết kiệm tháng)

---

## 3. Chi tiết từng màn hình (Web App)

### 3.1. Trang Home: Overall 12 Tháng & Xuất Wallpaper
**Mục đích:** Nhìn toàn cảnh kế hoạch cả năm, so sánh tiến độ hoàn thành theo thời gian thực và xuất ảnh làm hình nền.

* **Header (Progress Comparison Bar):**
  * 2 thanh tiến độ đặt song song:
    * `% Thời gian năm đã trôi qua` (VD: `42%`).
    * `% Mục tiêu đã hoàn thành` = `Số mục tiêu Hoàn thành / Tổng số mục tiêu của năm` (mọi mục tiêu trọng số bằng nhau; không đếm trùng mục tiêu đã dời lịch).
  * Nút CTA nổi bật: **`Xuất Wallpaper`**.
* **Main View (12-Month Grid):**
  * Lưới 4 cột × 3 hàng (Tháng 1 → Tháng 12).
  * Mỗi ô tháng hiển thị:
    * Tên tháng + Badge tỷ lệ hoàn thành (VD: `3/4`).
    * Danh sách 3–5 mục tiêu/deadline quan trọng nhất (chấm màu phân loại: *Học tập*, *Sức khỏe*, *Tiết kiệm*, *Khác*).
    * Huy hiệu Rank Tiết kiệm của tháng đó (nhỏ gọn ở góc thẻ).
    * Nút `+` để thêm nhanh mục tiêu.
  * **Trạng thái mục tiêu:**
    * `Chưa bắt đầu` (`todo`)
    * `Đang chạy` (`in_progress`)
    * `Hoàn thành` (`done` — gạch ngang + làm mờ)
    * **Thao tác `Dời lịch (Roll-over)`:** Chuyển hẳn mục tiêu sang tháng kế tiếp (lưu thêm nhãn `Từ T<tháng cũ>` để theo dõi lịch sử mà không làm trùng mẫu số của tháng cũ và cả năm).
  * **Quy tắc đồng bộ trạng thái:**
    * Mục tiêu *Học tập* được ghim từ Kanban Card sẽ tự động chuyển `Hoàn thành` khi card sang cột `Đã nắm vững (Mastered)`.
    * Mục tiêu *Sức khỏe*, *Tiết kiệm*, *Khác* trên Home được tick cập nhật thủ công.
* **Modal / Trang: Wallpaper Studio (Chỉnh sửa & Xuất Wallpaper):**
  * Cho phép chọn thiết bị đích, đổi giao diện (**Dark Pastel**, **Light Pastel**, **Photo Overlay** — chọn ảnh nền từ máy ngay trên trình duyệt), bật/tắt khung xem trước **Safe Zone**, tự động cắt gọn tiêu đề dài (`ellipsis`) để không tràn chữ:

| Thiết bị | Tỷ lệ / Độ phân giải | Bố cục & Yêu cầu Safe Zone |
| :--- | :--- | :--- |
| **Desktop** | `16:9` (2560×1440 / 4K 3840×2160) | Lưới 4×3; chừa lề trái 10% (icon desktop) và cạnh dưới 8% (taskbar). |
| **Mobile (Thường)** | `9:20` (1080×2400) & `9:16` (1080×1920) | Chừa **28% phía trên** cho đồng hồ Lockscreen; hiển thị lưới 2×6 gọn hoặc phóng lớn Quý hiện tại. |
| **Fold (Màn ngoài)** | `21:9` / `23:9` | Màn dọc hẹp: chỉ hiện **Tháng hiện tại + 3 deadline gần nhất** + thanh tiến độ năm. |
| **Fold (Màn trong)** | `~6:5` (1812×2176) | Lưới 4×3 hoặc 2 cột lớn; **bắt buộc chừa khoảng trống (gutter) 4–6% ngay trục giữa** tránh bản lề gập. |

---

### 3.2. Page 1: Học tập (Kanban Board + Folder Filter + Weekly Calendar)
**Mục đích:** Tổ chức kiến thức cần học theo thư mục, quản lý tiến độ trực quan qua Kanban Board, kéo thả xếp lịch theo tuần và đồng bộ sang Google Calendar.

* **Bố cục 3 khu vực linh hoạt trên Web:**
  1. **Sidebar trái (Folders = Board Filter):**
     * Chế độ **"Tất cả"** xem toàn bộ card trên 1 bảng Kanban chung.
     * Danh sách các **Folder** (*Android*, *System Design*, *Ngoại ngữ*...) có chấm màu riêng. Bấm vào Folder nào thì bảng Kanban lọc theo Folder đó.
  2. **Khu vực chính (Kanban Board — 4 cột chuẩn):**
     * **Cột 1 — Backlog (Muốn học):** Kho ý tưởng & topic gom vào nhanh từ Web hoặc Mobile.
     * **Cột 2 — Đang học (Learning):** Các topic đang tập trung. Hỗ trợ **WIP Limit** cấu hình được trong Cài đặt (mặc định 3–4 card, đổi màu cảnh báo nếu vượt quá).
     * **Cột 3 — Thực hành (Practicing):** Đang làm bài tập / mini-project / viết tóm tắt đầu ra.
     * **Cột 4 — Đã nắm vững (Mastered):** Cột đích; khi kéo card vào đây sẽ yêu cầu nhập **Ghi chú đầu ra (`outputNote`)** (nếu đang trống) và tự động đánh dấu `Hoàn thành` cho mục tiêu tương ứng trên trang Home (nếu có ghim).
     * **Thiết kế 1 Kanban Card:**
       * *Dòng trên:* Nhãn màu Folder + Badge deadline tháng nếu có ghim lên Home (`📌 T4`).
       * *Nội dung chính:* Tên Topic + thanh tiến độ nhỏ của Micro-checklist (`3/5`).
       * *Dòng dưới:* Thời lượng ước tính (`60p`) + số buổi đã xếp tuần này (`📅 2 buổi`) + nút nhanh `+ Lịch`.
       * *Click vào card:* Mở Modal chi tiết (Micro-checklist, Link tài liệu, Ghi chú đầu ra `outputNote`).
  3. **Ngăn kéo Lịch tuần (Weekly Calendar Drawer — Split View bên phải hoặc chuyển Tab):**
     * Lưới lịch chuẩn ISO từ **Thứ 2 → Chủ nhật** (06:00 – 23:00).
     * **Tương tác:** Kéo thả (Drag & Drop) trực tiếp một Card từ Kanban vào khung giờ trống trên lịch tuần để tạo buổi học (`StudySession`, không làm mất card trên Kanban); kéo cạnh dưới block để đổi thời lượng; mỗi buổi học có checkbox **hoàn thành buổi (`isCompleted`)** riêng biệt với cột Kanban.
     * **Toolbar:** Điều hướng `< Tuần trước | Tuần này | Tuần sau >` và nút **`Sync Google Calendar`** (đồng bộ 1 chiều lên một sub-calendar riêng tên *"Yearly Study Plan"* để không làm nhiễu lịch cá nhân chính).

---

### 3.3. Page 2: Sức khỏe (Gym, Ăn ngoài & Cân nặng)
**Mục đích:** Giữ kỷ luật bằng 2 chỉ số tuần đơn giản (tạo Streak) và theo dõi xu hướng cân nặng.

* **Quy tắc tính tuần & Streak:**
  * Tuần tính theo chuẩn **ISO (Thứ 2 → Chủ nhật)**.
  * Cả 2 chuỗi **Streak được tính động (derived) từ lịch sử log các tuần** — nếu bấm nhầm và sửa lại trong app, Streak tự khôi phục chính xác.
  * Hỗ trợ nút **Đóng băng tuần (`Nghỉ phép / Ốm`)** cho tuần hiện tại để không bị gãy chuỗi ngoài ý muốn.
  * Tuần chưa có tương tác/xác nhận nào không tự cộng streak ăn uống ảo.
* **Khu vực 1: Weekly Habit Cards (2 thẻ lớn đặt cạnh nhau)**
  * **Thẻ Tập Gym (Mục tiêu: 3 buổi / tuần):**
    * Hiển thị 3 ô tròn lớn (`Buổi 1`, `Buổi 2`, `Buổi 3`) để tick trực tiếp, vẫn cho phép ghi nhận vượt mục tiêu (`4/3`, `5/3`) và giảm lại nếu bấm nhầm.
    * Huy hiệu **Gym Streak** (VD: `🔥 6 tuần liên tiếp`).
  * **Thẻ Ăn ngoài (Mục tiêu: Tối đa 1 lần / tuần):**
    * Hiển thị trạng thái Quota (`0/1` → `1/1`), hỗ trợ nút `+1` và `-1`.
    * Nếu vượt sang lần thứ 2 (`2/1`): Đổi viền thẻ sang màu đỏ/cam cảnh báo và làm gãy riêng chuỗi ăn uống.
    * Huy hiệu **Clean Eating Streak** (độc lập hoàn toàn với Gym Streak).
* **Khu vực 2: Mục tiêu Cân nặng (Weight Tracker)**
  * Thanh chỉ số tóm tắt: `Bắt đầu (kg)` → `Hiện tại (kg)` → `Mục tiêu (kg)` + Tháng đích.
  * Nút **`Cập nhật cân nặng tuần này`** (1 ô input số đơn giản).
  * **Biểu đồ đường (Line Chart):** Hiển thị biến động cân nặng qua các tuần trong năm, có đường nét đứt ngang đánh dấu mốc mục tiêu.

---

### 3.4. Page 3: Tiết kiệm (Monthly Check-in & Rank)
**Mục đích:** Check-in 1 lần mỗi cuối tháng, tự động trừ khoản cố định và gamification bằng hệ thống xếp hạng (Rank).

* **Khu vực 1: Tổng quan năm (Summary Header)**
  * Tổng tiền đã tiết kiệm lũy kế trong năm.
  * Số tháng đạt chuẩn (`>= mốc Hạng Đồng` cấu hình trong Settings, mặc định `10 triệu`) — VD: `5/12 tháng` + Chuỗi tháng đạt chuẩn liên tiếp.
  * Biểu đồ cột 12 tháng (màu sắc từng cột đổi theo bậc Rank đạt được; nếu tháng bị âm thì vẽ cảnh báo màu đỏ bên dưới trục 0).
* **Khu vực 2: Phiếu Check-in Tháng (Monthly Check-in Card)**
  * Chọn tháng cần check-in (mặc định tháng hiện tại).
  * **Cột trái — Danh sách Khoản cố định (Fixed Expenses):** Tự động load bản sao (snapshot) từ Cài đặt (Tiền nhà, Điện nước, Internet, Gửi gia đình...). Cho phép sửa nhanh riêng cho tháng đó mà không ảnh hưởng các tháng khác. Tự động tính `Tổng cố định`.
  * **Cột phải — Tính toán Tiết kiệm:**
    * Input: `Tổng thu nhập tháng`.
    * Hiển thị tự động: `- Tổng khoản cố định`.
    * Input: `Chi tiêu phát sinh khác`.
    * **Kết quả tự động:** `Số tiền tiết kiệm được` + **Huy hiệu Rank đạt được ngay lập tức** (lưu kèm snapshot Rank & mốc chuẩn của tháng đó để lịch sử không bị xáo trộn nếu thay đổi mốc Rank giữa năm).
* **Hệ thống 5 Huy hiệu Rank (mốc mặc định, có thể tuỳ chỉnh trong Cài đặt):**
  * `< 10 triệu`: **Chưa đạt** (Màu xám; hiện `%` tiến độ tới mốc đạt chuẩn, chặn dưới ở `0%` nếu số tiền âm).
  * `10 – < 15 triệu`: **Hạng Đồng (Bronze)** — Đạt chuẩn.
  * `15 – < 20 triệu`: **Hạng Bạc (Silver)** — Vượt chuẩn.
  * `20 – < 30 triệu`: **Hạng Vàng (Gold)** — Xuất sắc.
  * `>= 30 triệu`: **Kim Cương (Diamond)** — Đột phá.

---

### 3.5. Page 4: Cài đặt (Settings)
* Quản lý danh sách **Khoản cố định mặc định** (thêm/sửa/xoá).
* Cấu hình **Mốc Rank Tiết kiệm** (Đồng / Bạc / Vàng / Kim Cương).
* Cấu hình **Mục tiêu Cân nặng** (`Bắt đầu`, `Mục tiêu`, `Tháng đích`).
* Cấu hình **WIP Limit** cho cột `Đang học` trên Kanban.
* **Kết nối Google Calendar** (kết nối / ngắt kết nối, chọn hoặc tạo mới sub-calendar *"Yearly Study Plan"*).
* Quản lý tài khoản (Google Sign-In / Đăng xuất).

---

## 4. Trải nghiệm Android App & Widgets (Jetpack Glance)

### 4.1. Android App (Check-in nhanh < 10 giây)
* **Màn hình Học tập:** Dùng `HorizontalPager` vuốt ngang từng cột Kanban toàn màn hình (mặc định mở thẳng cột `Đang học`), chuyển cột nhanh bằng nút bấm/dropdown trên card, tick micro-checklist và tick hoàn thành buổi học hôm nay.
* **Màn hình Sức khỏe / Tiết kiệm / Home:** Giao diện tối giản tập trung vào thao tác check-in nhanh (Gym, Ăn ngoài, Cân nặng, check-in Tiết kiệm tháng) và sửa lại nếu bấm nhầm.

### 4.2. Bộ 4 Android Widgets — Chế độ Read-Only + Reload + Deep Link
*Bo góc chuẩn Android 12+ (`16dp`–`24dp`), hỗ trợ Material You Dynamic Color, hỗ trợ `SizeMode.Responsive` cho màn thường & màn ngoài Fold.*
* **Nguyên tắc tương tác chung cho cả 4 Widget:**
  * Chỉ hiển thị dữ liệu (**Read-Only**) để giữ đơn giản và tránh bấm nhầm làm sai streak.
  * Mỗi widget có **1 nút `↻ Reload` nhỏ ở góc trên phải** để kéo dữ liệu mới nhất từ Firestore theo yêu cầu (kèm giờ cập nhật gần nhất).
  * **Chạm vào nội dung widget** sẽ mở thẳng (Deep Link) vào đúng màn hình tương ứng trong Android App để thao tác check-in.
* **Danh sách 4 Widgets:**
  1. **Health & Streak (`4×2`):** Hàng 1 `Gym (2/3)` + `🔥 6w`; Hàng 2 `Ăn ngoài (0/1)` + `🥗 4w`; dòng phụ `Cân nặng: 68.5 / 65.0 kg`. *(Chạm → mở màn Sức khỏe)*
  2. **Weekly Study Focus (`4×2`):** Hiển thị 2 buổi học đã xếp lịch hôm nay (kèm trạng thái xong/chưa xong) + 1–2 card đang ở cột `Đang học` kèm `%` checklist. *(Chạm → mở màn Học tập)*
  3. **Saving Rank Badge (`2×2`):** Chính giữa là Icon Huy hiệu Rank tháng gần nhất (VD: *Vàng – 22tr*), dòng dưới là tổng tích lũy năm & số tháng đạt chuẩn (`5/12`). *(Chạm → mở màn Tiết kiệm)*
  4. **Year Progress Grid (`4×2`):** Nửa trái là lưới chấm 12 tháng + 2 thanh `% năm` vs `% mục tiêu`; nửa phải là 2 deadline gần nhất của tháng hiện tại (tự rút gọn gọn gàng trên màn ngoài Fold hẹp). *(Chạm → mở màn Home)*
