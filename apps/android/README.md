# Chronicle Android App (`apps/android`)

Android companion app (Kotlin + Jetpack Compose + Material 3 + Jetpack Glance Widgets) cho **Yearly Goal & Habit Planner**.

## Tính năng
- **4 màn hình check-in nhanh (<10s):** Home (12 Tháng), Học tập (*Tuần & Braindump* khớp Stitch), Sức khỏe (Gym / Ăn ngoài / Đóng băng tuần / Cân nặng), Tiết kiệm (Monthly Check-in & 5 bậc Rank).
- **4 Jetpack Glance Widgets (Read-Only + nút `↻ Reload` + Deep Link):**
  - `YearProgressGridWidget (4×2)` (`SizeMode.Responsive` cho màn thường & Fold màn ngoài)
  - `WeeklyStudyFocusWidget (4×2)`
  - `HealthStreakWidget (4×2)`
  - `SavingRankWidget (2×2)`

## Kết nối Firebase (Tuỳ chọn — mặc định chạy Local Preview)
1. Trong Firebase Console → Project Settings → Add Android App với package `com.phunnmoc.newyearnewme`.
2. Tải `google-services.json` đặt vào `apps/android/app/google-services.json`.
3. Build lại: plugin `com.google.gms.google-services` sẽ tự động kích hoạt khi phát hiện `google-services.json`.
