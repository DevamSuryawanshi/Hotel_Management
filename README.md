# Atithya — Hotel Booking & Room Management System

A production-grade **React.js (Vite)** frontend application for hotel discovery, dynamic room pricing, reservation locking, payment verification, and multi-role hospitality management, backed by a deterministic `/api/v1` mock service layer and relational in-memory dataset.

---

## 1. What Was Built

### Guest & Public Portal
- **Hotel Search & Discovery (`/search`):** Search across **Pune, Mumbai, Jaipur, Goa, and Udaipur** by city, check-in/check-out dates, and room count, with quick date presets (*Tonight*, *This Weekend*, *Next Month*, *95+ Days Out*), star category, exact guest rating, INR min/max price filters, price sorting (`ASC`/`DESC`), pagination, and skeleton loaders.
- **Hotel Details & Dynamic Pricing (`/hotels/:id`):** Property showcase, verified guest reviews, room availability, and an expandable **View Dynamic Price Calculation** breakdown per night.
- **3-Step Booking Checkout (`/book/:bookingId`):** Live 15:00 room-hold countdown timer, sticky `BookingSummary`, companion selection/creation with duplicate-name validation, edge-case simulators (*Simulate 15-min Expiry*, *Simulate Concurrent Room Lock*), and a simulated Stripe Checkout modal (Pay / Cancel / Late Payment Auto-Refund).
- **Authoritative Payment Verification (`/payments/:bookingId/status`):** Independently verifies payment and hold state from the service layer (`bookingApi.getStatus()`), displaying confirmation receipts or auto-refund details.
- **User Account (`/account`) & Auth (`/login`, `/signup`):** Profile management, `Request Hotel Manager Role` workflow, saved guest companion CRUD, paginated booking history, cancellation + refund workflow, and 1-time verified reviews that recalculate hotel ratings immediately.

### Hotel Manager Portal (`/manager`)
- View owned properties (`ACTIVE` / `INACTIVE`) and onboard new properties (starting `INACTIVE` with `0.0` rating).
- Create and edit room types (`type`, `basePrice`, `totalCount`, `capacity`, `amenities`), propagating price and unit updates to future inventory.
- Interactive **Day-Wise Inventory Calendar** showing `totalCount`, `bookedCount`, `reservedCount`, `available`, calculated `price`, live `surgeFactor` slider, and `closed` toggle.
- Booking ledger and date-range **Revenue Report** (**Confirmed Bookings**, **Total Revenue (`₹`)**, **Average Booking Value (`₹`)**).

### Platform Admin Console (`/admin`)
- Approve `PENDING_HOTEL_MANAGER` requests to `HOTEL_MANAGER`.
- Activate newly onboarded hotels (generating 365-day inventory and precomputed `hotel_min_price` rows) or delete hotels and room types with confirmation dialogs.

### Design & Usability Lab Drawer
- Slide-over drawer accessible from the top navigation bar (**Design & Usability Lab**):
  - **Architecture & Pattern Inspector:** 3-tier architecture overview, live `/api/v1` request/envelope log, JWT expiry/refresh tester, design patterns, and architectural trade-offs.
  - **Usability Testing & Evaluation Tracker (CO3):** Shneiderman's 8 Golden Rules checklist, NFR15 screen-count benchmark, and JSON/Markdown evaluation report export.

---

## 2. System Design Principles & Patterns Used

| Principle / Pattern | Where Implemented | How It Works |
| :--- | :--- | :--- |
| **Layered Architecture & One-Way Data Flow** | `src/pages/`, `src/components/`, `src/context/`, `src/services/`, `src/data/` | UI pages pass props down to reusable components and emit callbacks up to contexts and `/api/v1` services; presentation has no direct DB mutation. |
| **Relational Schema Modeling** | `src/data/seedData.js` | Mirrors 9 PostgreSQL entities: `app_user`, `user_roles`, `guest`, `hotel`, `room`, `inventory`, `hotel_min_price`, `booking`, and `hotel_review`. |
| **CQRS-Style Dual Search Read Path** | `src/services/hotelApi.js` | Queries `< 90 days` out use precomputed `hotel_min_price` (`FAST_PATH_MIN_PRICE`); queries `>= 90 days` out scan `inventory` directly (`FULL_INVENTORY_SCAN`). |
| **Strict API Contract & Envelope** | `src/services/apiClient.js`, `hotelApi.js` | Wraps responses in `{ timestamp, data, msg }`, simulates 250ms latency, maps HTTP `400/401/403/404/409/500`, rejects unknown search filter keys (`400`), and omits guest count from search per API spec. |
| **Decorator / Strategy Pricing Engine** | `src/services/pricingEngine.js` | Computes nightly tariffs via `Price = BasePrice × s_d (surge) × o_d (1.2 if >80% booked) × u_d (1.15 if <=7d) × h_d (1.5 holiday)`. |
| **Finite State Machine & Pessimistic Locking** | `src/services/bookingApi.js` | `RESERVED` (simulates `SELECT ... FOR UPDATE` on `inventory` for 15 minutes) $\rightarrow$ `GUESTS_ADDED` $\rightarrow$ `PAYMENT_PENDING` $\rightarrow$ `CONFIRMED`, with `EXPIRED` lock release and `CANCELLED` refund transitions. |
| **Server-Authoritative Checkout** | `src/pages/PaymentStatusPage.jsx` | Never trusts URL query parameters after Stripe redirect; fetches authoritative booking state via `GET /api/v1/bookings/:id/status`. |
| **Late-Payment Webhook Safeguard** | `src/services/bookingApi.js` | If a payment completes after the 15-minute hold expires, the webhook handler keeps the booking `EXPIRED` and issues an automatic refund reference (`refundId`). |
| **Stateless JWT & RBAC** | `src/context/AuthContext.jsx`, `src/components/ProtectedRoute.jsx` | Stores in-memory JWT with role claims (`USER`, `GUEST`, `HOTEL_MANAGER`, `PENDING_HOTEL_MANAGER`, `ADMIN`), enforces route/API access, and refreshes expired tokens on `401`. |

### Documented Architectural Trade-offs
- **Precomputed Search vs. Exact Availability:** `< 90 day` searches trade per-night room-count granularity on search cards for fast `hotel_min_price` lookups, then verify exact multi-night room availability on `/hotels/:id`.
- **Search Parameter Discipline:** Search filters by `roomsCount` rather than guest headcount to match the backend search contract.

---

## 3. HCI (Shneiderman's 8 Golden Rules) & WCAG 2.1 AA

- **1. Strive for Consistency:** Shared `StatusBadge` tokens, `1px solid #E5E2DC` hairline cards, uniform INR formatting (`JetBrains Mono`), and identical table/button hierarchy across Guest, Manager, and Admin portals.
- **2. Enable Shortcuts:** Quick date presets (*Tonight*, *This Weekend*, *Next Month*, *95+ Days Out*), `Esc`-closable modals with focus trap, and one-click top-bar **Role Switcher**.
- **3. Offer Informative Feedback:** 250ms skeleton loaders, live 15:00 hold countdown (`aria-live="polite"`), `< 90d` vs `>= 90d` search path badge, toast notifications, and exact HTTP `400` validation messages.
- **4. Design Dialogs to Yield Closure:** 4-stage booking stepper (`1. Room Hold` $\rightarrow$ `2. Guest Details` $\rightarrow$ `3. Stripe Checkout` $\rightarrow$ `4. Verified Status`) ending in an authoritative confirmation receipt (4 screens total, beating the NFR15 $\le 6$ screen target).
- **5. Simple Error Handling & Prevention:** Date guards prevent past check-ins or check-out $\le$ check-in, in-flight submit buttons disable to prevent duplicate bookings, and expired holds provide clear recovery actions.
- **6. Permit Easy Reversal of Actions:** Step back between booking stages without losing draft data, 1-click filter reset, and cancellation + refund workflow for `CONFIRMED` bookings.
- **7. Support Internal Locus of Control:** Direct sorting, filtering, saved companion CRUD, and explicit edge-case test controls (*Simulate 15-min Expiry*, *Simulate Concurrent Room Lock*, *Test Unknown Filter HTTP 400*).
- **8. Reduce Short-Term Memory Load:** Sticky `BookingSummary` keeps hotel, room, dates, nights, itemized GST breakdown, and hold timer visible throughout checkout.
- **WCAG 2.1 AA:** Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<aside>`), $\ge 4.5:1$ contrast ratios, visible `:focus-visible` rings, explicit `<label>` associations, and responsive layout from `360px` to `1920px`.

---

## 4. Tech Stack & Folder Structure

- **Stack:** React 18, React Router v6, Tailwind CSS v3, Lucide React, Vite 6
- **Fonts:** `Playfair Display` (editorial headings), `Plus Jakarta Sans` (UI & body), `JetBrains Mono` (booking IDs, INR prices, timers, API logs)

```text
src/
├── components/   # SearchForm, FilterPanel, HotelCard, RoomCard, GuestForm,
│                 # BookingSummary, StatusBadge, DataTable, ProtectedRoute,
│                 # Navbar, ArchitectureDrawer, Modal, ToastContainer
├── context/      # AuthContext, BookingDraftContext, SystemEvalContext
├── data/         # Seeded 9-entity relational store (seedData.js)
├── pages/        # SearchPage, HotelDetailsPage, BookingPage, PaymentStatusPage,
│                 # AccountPage, AuthPage, ManagerDashboard, AdminDashboard
└── services/     # apiClient.js, pricingEngine.js, dateUtils.js, authApi.js,
                  # hotelApi.js, bookingApi.js, userApi.js, managerApi.js, adminApi.js
```

---

## 5. Quick Role Switcher & Demo Credentials

Use the **Quick Role Switcher** in the top utility bar to switch immediately between `Guest / User`, `Hotel Manager`, and `Platform Admin`, or sign in at `/login` using password `Demo@123`:

- **Guest:** `aarav.kulkarni@example.in`
- **Pending Manager:** `rohan.malhotra@heritagehospitality.in`
- **Hotel Manager:** `ananya.iyer@deccanhospitality.in`
- **Platform Admin:** `priya.nair@atithya.in`

---

## 6. Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
