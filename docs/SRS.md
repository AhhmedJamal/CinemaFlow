# Software Requirements Specification (SRS)

**Project Name:** CinemaFlow (`adv-learn`)
**Version:** 1.0
**Domain:** Cinema Ticket Booking, Seat Locking, In-App Wallet Credits & Mobile App
**Backend Stack:** Laravel API (`PHP 8.4+`, Sanctum, Queues, Redis, Reverb, Pest)
**Mobile Stack:** React Native (`Expo`, TypeScript, Expo Router, TanStack Query, SecureStore)
**Database & Infrastructure:** PostgreSQL / MySQL, Redis, Docker Compose

---

## 1. المقدمة ونطاق النظام (Introduction & Scope)

### 1.1 الغرض من الوثيقة
تحدد هذه الوثيقة المتطلبات الوظيفية وغير الوظيفية، ومعمارية المشروع، ونموذج قاعدة البيانات، وواجهات البرمجة (`REST API`) لتطبيق **CinemaFlow**، وهو نظام لحجز تذاكر السينما واختيار المقاعد، يعتمد على **عملة/رصيد داخل التطبيق (`Credits / Wallet Ledger`)**، ومنع حجز المقعد أكثر من مرة في نفس اللحظة (`Seat Concurrency & Hold`)، مع تطبيق موبايل مبني بـ **React Native** متوافق مع تصميم شاشات السينما (استعراض الأفلام، تفاصيل الفيلم، خريطة المقاعد، الحجز، والتذكرة الرقمية).

### 1.2 نطاق النظام
* **إدارة السينمات والقاعات والحفلات (`Cinemas, Halls & Showtimes`):** فروع السينما، قاعات العرض، خريطة الصفوف والمقاعد، أنواع المقاعد (`Standard`, `VIP`, `Couple`)، وجدولة حفلات العرض (`Showtimes`).
* **محرك اختيار وحجز المقاعد (`Seat Selection, Hold & Concurrency`):** حجز مؤقت للمقاعد المختارة لمدة محددة (`held_until`) ومنع التزامن (`Double Booking`) عند ضغط أكثر من مستخدم على نفس الكرسي في نفس الوقت.
* **محفظة الرصيد والسجل المحاسبي (`In-App Credits & Ledger`):** شحن الرصيد، الدفع من المحفظة، استرداد الرصيد عند الإلغاء، وتسجيل كل حركة في سجل غير قابل للتعديل (`Immutable Ledger`) يدعم `Idempotency`.
* **التذاكر والدخول (`Tickets & QR Check-in`):** إصدار تذكرة برمز `QR` بعد تأكيد الحجز، ومسح الكود عند بوابة القاعة لتسجيل الحضور (`check-in`).
* **تطبيق الموبايل (`React Native`):** استعراض الأفلام والحفلات، اختيار المقاعد، متابعة عدّاد الحجز المؤقت، إدارة المحفظة، عرض التذكرة، استقبال الإشعارات والتحديثات اللحظية.

---

## 2. الهيكل التنظيمي للمشروع (Project Structure)

يعتمد المشروع هيكلة `Monorepo` تفصل الباك إند (`Laravel`) عن تطبيق الموبايل (`React Native`) والوثائق (`docs/`) وإعدادات الحاويات (`docker/`):

```text
adv-learn/
├── apps/
│   ├── backend/                               # مشروع Laravel API
│   │   ├── app/
│   │   │   ├── Actions/                       # عمليات الحجز والتأكيد والإلغاء وشحن الرصيد
│   │   │   │   ├── HoldSeatsAction.php
│   │   │   │   ├── ConfirmBookingAction.php
│   │   │   │   ├── CancelBookingAction.php
│   │   │   │   └── TopUpWalletAction.php
│   │   │   ├── Console/Commands/              # أوامر مجدولة (ReleaseExpiredSeatHolds, MarkCompletedShowtimes, SyncMoviesFromTmdb)
│   │   │   ├── Enums/                         # SeatType, ShowtimeSeatStatus, BookingStatus, TransactionType, UserRole
│   │   │   ├── Events/                        # أحداث النظام (SeatsHeld, BookingConfirmed, BookingCancelled, SeatMapUpdated)
│   │   │   ├── Exceptions/                    # استثناءات النطاق (SeatsUnavailableException, InsufficientCreditsException, InvalidStateTransitionException)
│   │   │   ├── Http/
│   │   │   │   ├── Controllers/Api/V1/        # Auth, Movie, Showtime, Booking, Wallet, Ticket, CheckIn, Webhook
│   │   │   │   ├── Middleware/                # EnsureIdempotentRequest, VerifyWebhookSignature, EnsureStaffRole
│   │   │   │   ├── Requests/Api/V1/           # Form Requests للتحقق من المدخلات
│   │   │   │   └── Resources/Api/V1/          # API Resources لتنسيق الاستجابات
│   │   │   ├── Listeners/                     # مستمعو الأحداث (BroadcastSeatMapUpdate, SendBookingNotification, RecordAuditLog)
│   │   │   ├── Models/                        # User, Cinema, Hall, Seat, Movie, Showtime, ShowtimeSeat, Booking,
│   │   │   │                                  # BookingItem, CreditTransaction, DeviceToken, WebhookEvent, AuditLog
│   │   │   ├── Observers/                     # AuditObserver لتسجيل التعديلات الحساسة
│   │   │   ├── Policies/                      # BookingPolicy, WalletPolicy
│   │   │   ├── Providers/                     # AppServiceProvider, AuthServiceProvider
│   │   │   └── Services/                      # PricingService, WalletLedgerService, SeatLockService, PushNotificationService, TmdbService
│   │   ├── bootstrap/
│   │   ├── config/
│   │   ├── database/
│   │   │   ├── factories/
│   │   │   ├── migrations/
│   │   │   └── seeders/
│   │   ├── routes/
│   │   │   ├── api.php                        # مسارات /api/v1
│   │   │   └── channels.php                   # قنوات Reverb الخاصة بكل حفلة (showtime.{id})
│   │   └── tests/
│   │       ├── Feature/                       # التزامن، الحجز، المحفظة، Idempotency، Webhooks، الصلاحيات
│   │       └── Unit/                          # حساب الأسعار، قواعد الاسترداد، حالات التحول
│   │
│   └── mobile/                                # تطبيق React Native (Expo + TypeScript)
│       ├── app/                               # شاشات Expo Router
│       │   ├── (auth)/                        # login, register
│       │   ├── (tabs)/                        # home (Now Showing), bookings (My Tickets), wallet
│       │   ├── movies/[id].tsx                # تفاصيل الفيلم واختيار الحفلة
│       │   ├── showtimes/[id]/seats.tsx       # خريطة المقاعد وحساب السعر والحجز المؤقت
│       │   ├── bookings/[uuid]/ticket.tsx     # التذكرة الرقمية QR Code
│       │   ├── staff/scanner.tsx              # شاشة مسح QR للموظفين (Check-in)
│       │   └── _layout.tsx
│       ├── src/
│       │   ├── api/                           # Axios client + Interceptors (Bearer Token, Idempotency-Key)
│       │   ├── components/                    # MovieCard, SeatMapGrid, HoldTimerBanner, QrTicketView, WalletBalanceCard
│       │   ├── hooks/                         # useMovies, useSeatMap, useHoldSeats, useConfirmBooking, useWallet
│       │   ├── realtime/                      # Reverb / Echo listener لتحديث المقاعد لحظيًا
│       │   ├── storage/                       # expo-secure-store لحفظ التوكنات بأمان
│       │   └── types/                         # TypeScript types للـ API والشاشات
│       ├── app.json
│       ├── package.json
│       └── tsconfig.json
│
├── docs/
│   └── SRS.md                                 # هذه الوثيقة
└── docker/
    ├── compose.yaml                           # PostgreSQL / MySQL + Redis + Queue Worker + Scheduler + Reverb
    └── nginx/
```

---

## 3. الأدوار والصلاحيات (Roles & Permissions)

| الدور (Role) | الوصف | الصلاحيات الأساسية |
|---|---|---|
| **Customer** | مستخدم التطبيق | استعراض الأفلام والحفلات، اختيار وحجز المقاعد، شحن الرصيد، الدفع بالرصيد، إلغاء الحجوزات، عرض QR التذكرة |
| **Cinema Staff / Usher** | موظف الدخول والتشغيل | مسح QR التذاكر وتأكيد الحضور (check-in)، متابعة حالة المقاعد والحفلات |
| **Admin** | مدير النظام | إدارة الأفلام والقاعات والحفلات والأسعار، مراجعة سجل الرصيد والـ Webhooks وسجل التدقيق |

---

## 4. المتطلبات الوظيفية (Functional Requirements)

### 4.1 المصادقة وإدارة الأجهزة (FR-01)
* **FR-01.1:** يدعم النظام تسجيل الدخول والخروج عبر Laravel Sanctum Personal Access Tokens مع ربط التوكن باسم الجهاز (`device_name`).
* **FR-01.2:** تسجيل وتحديث `device_token` (Expo Push Token / FCM) في جدول `device_tokens` لإرسال الإشعارات الفورية للموبايل.

### 4.2 الأفلام، القاعات، والحفلات (FR-02)
* **FR-02.1:** إدارة بيانات الفيلم (`title`, `poster_url`, `backdrop_url`, `synopsis`, `duration_minutes`, `rating`, `cast`, `release_date`, `is_now_showing`).
* **FR-02.2:** إدارة القاعات (`halls`) والمقاعد (`seats` عبر `row_label` مثل A-J و`seat_number` و`seat_type`: standard, vip, couple).
* **FR-02.3:** إدارة حفلات العرض (`showtimes`) بربط الفيلم بالقاعة وتحديد `starts_at` و`base_price` ومعاملات التسعير حسب نوع المقعد أو وقت الحفلة.
* **FR-02.4:** إرجاع خريطة المقاعد لحفلة معينة (`GET /api/v1/showtimes/{showtime}/seats`) متضمنة حالة كل مقعد (`available`, `held`, `booked`) مع كاش في Redis وتحديث فوري عند تغير الحالة.
* **FR-02.5 (مزامنة TMDB):** لا يتصل تطبيق الموبايل بـ TMDB مباشرة؛ بل يقوم أمر مجدول في Laravel (`SyncMoviesFromTmdb`) عبر `TmdbService` بسحب الأفلام المعروضة حالياً (`/3/movie/now_playing`) وتفاصيل كل فيلم (`/3/movie/{id}`) وطاقم العمل (`/3/movie/{id}/credits`)، وحفظها/تحديثها في جدول `movies` اعتماداً على `tmdb_id`:

| عمود `movies` | حقل TMDB |
|---|---|
| `tmdb_id` | `id` |
| `title` | `title` |
| `synopsis` | `overview` |
| `poster_url` | `https://image.tmdb.org/t/p/w500/{poster_path}` |
| `backdrop_url` | `https://image.tmdb.org/t/p/w780/{backdrop_path}` |
| `duration_minutes` | `runtime` |
| `rating` | `vote_average` |
| `release_date` | `release_date` |
| `cast` | `credits.cast` (الأسماء/الشخصيات الأساسية كـ JSON) |

### 4.3 حجز المقاعد المؤقت ومنع التزامن (FR-03)
* **FR-03.1:** عند طلب حجز مجموعة مقاعد (`seat_ids`) في حفلة، ينشئ النظام حجزًا مؤقتًا (booking بحالة `held`) لمدة **5 دقائق** (`held_until`) ويحول المقاعد المختارة إلى `held`.
* **FR-03.2:** يُنفذ حجز المقاعد داخل `DB::transaction()` مع قفل سجلات `showtime_seats` المستهدفة عبر `lockForUpdate()`. إذا كان أي مقعد غير متاح يُرفض الطلب بالكامل (`409 Conflict`) ولا يُحجز جزء من المقاعد.
* **FR-03.3:** إذا انتهت مهلة الـ 5 دقائق دون تأكيد الدفع، يقوم Job أو الأمر المجدول بتحويل الحجز إلى `expired` وإعادة المقاعد إلى `available` وبث التحديث لحظيًا.

### 4.4 العملة / الرصيد داخل التطبيق والسجل المحاسبي (FR-04)
* **FR-04.1:** يمتلك كل مستخدم رصيدًا (`credit_balance`) في محفظته داخل التطبيق، وكل عملية شحن أو خصم أو استرداد تُسجل كقيد في `credit_transactions` (`deposit`, `booking_debit`, `cancellation_refund`, `admin_adjustment`) مع حفظ `balance_after`.
* **FR-04.2:** عند تأكيد الحجز (`POST /api/v1/bookings/{booking}/confirm`):
  1. يُقفل سجل المستخدم (`lockForUpdate()`) والحجز وصفوف المقاعد داخل `DB::transaction()`.
  2. يُتحقق من أن الحجز لا يزال `held` ولم تنتهِ مهلة `held_until`.
  3. يُخصم إجمالي المبلغ من `credit_balance` مع تسجيل قيد `booking_debit` مرتبط بـ `idempotency_key`.
  4. تتحول حالة الحجز إلى `confirmed` والمقاعد إلى `booked` ويُصدر `ticket_code` / `qr_payload`.
* **FR-04.3:** سياسة إلغاء الحجز واسترداد الرصيد:

| وقت الإلغاء | نسبة الاسترداد | المقاعد |
|---|---|---|
| قبل موعد الحفلة بأكثر من 3 ساعات | 100% | تُتاح فورًا |
| قبل الحفلة بـ 1 إلى 3 ساعات | 50% | تُتاح فورًا |
| قبل الحفلة بأقل من ساعة أو بعد بدئها | 0% | لا استرداد |

### 4.5 التذاكر ومسح الحضور (FR-05)
* **FR-05.1:** كل حجز مؤكد يمتلك رمز دخول فريد (`checkin_code`) يعرضه تطبيق الموبايل كـ QR Code.
* **FR-05.2:** يستطيع موظف الدخول مسح الرمز عبر `POST /api/v1/check-in` لتأكيد الحضور (`checked_in_at`) ومنع استخدام نفس التذكرة أكثر من مرة.

### 4.6 الـ Idempotency، الـ Webhooks، الطوابير، والتحديث اللحظي (FR-06)
* **FR-06.1:** دعم ترويسة `Idempotency-Key` على طلبات شحن الرصيد وتأكيد الحجز لمنع التكرار عند إعادة المحاولة من الموبايل.
* **FR-06.2:** استقبال إشعارات الدفع الخارجية عبر `POST /api/v1/webhooks/payments` مع التحقق من توقيع HMAC وتسجيل `event_id` الفريد في `webhook_events` لمنع التكرار.
* **FR-06.3:** تشغيل الإشعارات ومهام انتهاء الحجز المؤقت عبر Redis Queues مع إعادة المحاولة (`tries` و`backoff`)، وبث تحديثات المقاعد لحظيًا عبر Reverb على قناة `showtime.{showtimeId}`.

---

## 5. نموذج قاعدة البيانات (Database Schema)

| الجدول | الأعمدة |
|---|---|
| `users` | id, name, email (unique), password, role (customer, staff, admin), credit_balance (decimal 10,2), timestamps |
| `device_tokens` | id, user_id (FK), platform (ios, android), token (unique), last_used_at, timestamps |
| `cinemas` | id, name, city, address, is_active, timestamps |
| `halls` | id, cinema_id (FK), name, rows_count, cols_count, timestamps |
| `seats` | id, hall_id (FK), row_label, seat_number, seat_type (standard, vip, couple), timestamps — فهرس فريد (hall_id, row_label, seat_number) |
| `movies` | id, tmdb_id (nullable, unique), title, slug (unique), synopsis, poster_url, backdrop_url, duration_minutes, rating (decimal 3,1), cast (json), release_date, is_now_showing (boolean), timestamps |
| `showtimes` | id, movie_id (FK), hall_id (FK), starts_at (timestamp), base_price (decimal 10,2), vip_multiplier (decimal 4,2), couple_multiplier (decimal 4,2), status (scheduled, cancelled, completed), timestamps |
| `showtime_seats` | id, showtime_id (FK), seat_id (FK), booking_id (nullable FK), price (decimal 10,2), status (available, held, booked), held_until (nullable timestamp), timestamps — فهرس فريد (showtime_id, seat_id) وفهرس (showtime_id, status) |
| `bookings` | id, uuid (unique), checkin_code (unique), user_id (FK), showtime_id (FK), status (held, confirmed, cancelled, expired), total_amount (decimal 10,2), refunded_amount (decimal 10,2 default 0), held_until, confirmed_at, cancelled_at, checked_in_at (كلها nullable timestamp), timestamps |
| `credit_transactions` | id, user_id (FK), booking_id (nullable FK), type (deposit, booking_debit, cancellation_refund, admin_adjustment), amount (decimal 10,2), balance_after (decimal 10,2), idempotency_key (unique), description (nullable), created_at |
| `webhook_events` | id, provider, event_id (unique), payload (json), status (processed, failed), processed_at, created_at |
| `audit_logs` | id, actor_id (nullable FK), action, auditable_type, auditable_id, old_values (json), new_values (json), ip_address (nullable), created_at |

---

## 6. واجهات البرمجة الرئيسية (Core REST API Endpoints)

| Method | Endpoint | الوصف | الحماية / الترويسات |
|---|---|---|---|
| POST | `/api/v1/auth/register` | إنشاء حساب مستخدم جديد | Public + Rate Limit |
| POST | `/api/v1/auth/login` | تسجيل الدخول وإصدار Sanctum Token | Public + Rate Limit |
| POST | `/api/v1/auth/logout` | إلغاء التوكن الحالي | auth:sanctum |
| POST | `/api/v1/devices/register` | تسجيل Push Token للجهاز | auth:sanctum |
| GET | `/api/v1/movies` | عرض الأفلام وحفلاتها المتاحة | Public / auth:sanctum |
| GET | `/api/v1/movies/{movie}` | تفاصيل الفيلم + طاقم العمل + مواعيد الحفلات | Public / auth:sanctum |
| GET | `/api/v1/showtimes/{showtime}/seats` | خريطة المقاعد وأسعارها وحالتها لحظيًا | auth:sanctum |
| POST | `/api/v1/showtimes/{showtime}/hold` | حجز مؤقت للمقاعد المختارة لمدة 5 دقائق | auth:sanctum, Idempotency-Key |
| POST | `/api/v1/bookings/{booking}/confirm` | تأكيد الحجز وخصم الرصيد من المحفظة | auth:sanctum, BookingPolicy, Idempotency-Key |
| PATCH | `/api/v1/bookings/{booking}/cancel` | إلغاء الحجز واسترداد الرصيد حسب السياسة | auth:sanctum, BookingPolicy |
| GET | `/api/v1/bookings` | حجوزات المستخدم الحالية والسابقة والتذاكر | auth:sanctum |
| GET | `/api/v1/wallet` | رصيد المحفظة وسجل حركات الرصيد (Ledger) | auth:sanctum |
| POST | `/api/v1/wallet/top-up` | شحن رصيد المحفظة | auth:sanctum, Idempotency-Key |
| POST | `/api/v1/check-in` | مسح رمز التذكرة وتأكيد الحضور | auth:sanctum, EnsureStaffRole |
| POST | `/api/v1/webhooks/payments` | استقبال إشعارات الدفع الخارجية | HMAC Signature |

---

## 7. معايير الجودة والاختبارات (NFR & Pest Testing)

### 7.1 المتطلبات غير الوظيفية
* **منع التزامن (Zero Double-Booking):** إرسال طلبات متزامنة لحجز نفس المقعد في نفس الحفلة ينجح في حجز واحد فقط ويرفض البقية بـ `409 Conflict`.
* **سلامة المحفظة والـ Idempotency:** إعادة إرسال نفس `Idempotency-Key` في شحن الرصيد أو تأكيد الحجز لا تكرر العملية ولا تغير الرصيد مرتين.

### 7.2 اختبارات Pest المطلوبة
* **Unit:**
  * حساب سعر المقاعد حسب النوع (standard / vip / couple).
  * نسب الاسترداد عند الإلغاء (100%، 50%، 0%).
* **Feature:**
  * حجز مقاعد مؤقت.
  * فشل الحجز عند تعارض مقعد واحد.
  * انتهاء مهلة الـ 5 دقائق وإرجاع المقاعد `available`.
  * الخصم والاسترداد من الرصيد.
  * صلاحيات المستخدم والموظف.
  * رفض استخدام QR التذكرة مرتين.
