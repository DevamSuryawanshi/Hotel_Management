# Atithya — Hotel Booking & Room Management System

A frontend-only **React.js (Vite)** application for hotel discovery, dynamic room pricing, reservation locking, checkout verification, and multi-role hospitality operations, backed by a deterministic `/api/v1` mock service layer and relational in-memory dataset.

## Tech Stack

- **Frontend:** React 18, React Router v6, Tailwind CSS v3, Lucide React
- **Build Tool:** Vite 6
- **Typography:** Playfair Display, Plus Jakarta Sans, JetBrains Mono (via Google Fonts)
- **Architecture:** Layered frontend (`src/pages`, `src/components`, `src/context`, `src/services`, `src/data`) with simulated `/api/v1` REST envelopes (`{ timestamp, data, msg }`) and in-memory JWT role claims

## Key Features by Role

### 1. Guest & Public Workflows (`/search`, `/hotels/:id`, `/book/:bookingId`, `/payments/:bookingId/status`, `/account`)
- **Hotel Search & Discovery (`/search`):** Search by city (Pune, Mumbai, Jaipur, Goa, Udaipur), check-in/check-out dates, and room count, with quick date presets (*Tonight*, *This Weekend*, *Next Month*, *95+ Days Out*), star/exact rating/price filters, sorting (`ASC`/`DESC`), pagination, and strict HTTP `400` validation for unknown filter keys. Displays `< 90 days` fast path (`hotel_min_price`) vs `>= 90 days` full inventory scan indicator.
- **Dynamic Pricing Breakdown (`/hotels/:id`):** Expandable nightly pricing inspector implementing:
  `Price = BasePrice × s_d (surge) × o_d (1.2 if >80% booked) × u_d (1.15 if <=7 days) × h_d (1.5 holiday)`
- **3-Step Booking State Machine (`/book/:bookingId`):**
  1. `RESERVED`: Pessimistic inventory hold with a live 15:00 countdown timer, plus edge-case simulators (*Simulate 15-min Expiry*, *Simulate Concurrent Room Lock*).
  2. `GUESTS_ADDED`: Attach saved companions or add new guests with duplicate-name validation.
  3. `PAYMENT_PENDING` → Stripe Checkout modal (Pay / Cancel / Late Payment Auto-Refund) → `/payments/:bookingId/status`, which verifies status authoritatively via `bookingApi.getStatus()`.
- **Account Management (`/account`):** Edit profile, request `HOTEL_MANAGER` upgrade (`PENDING_HOTEL_MANAGER`), manage saved companions (CRUD), cancel `CONFIRMED` bookings for refund, and submit 1-time verified reviews that recalculate hotel ratings.

### 2. Hotel Manager Portal (`/manager`)
- View owned hotels (`ACTIVE` / `INACTIVE`) and create new properties (starting `INACTIVE` with `0.0` rating).
- Add and edit room types (`type`, `basePrice`, `totalCount`, `capacity`, `amenities`) with automatic future inventory recalculation.
- Day-wise inventory calendar to inspect `totalCount`, `bookedCount`, `reservedCount`, `available`, dynamic `price`, adjust `surgeFactor`, and toggle room `closed` status.
- Booking ledger and date-range revenue report (**Confirmed Bookings**, **Total Revenue**, **Average Booking Value**).

### 3. Platform Admin Console (`/admin`)
- Review `PENDING_HOTEL_MANAGER` requests and promote users to `HOTEL_MANAGER`.
- Activate inactive hotels (generating 365-day inventory and precomputed `hotel_min_price` rows) or delete hotels and rooms with confirmation dialogs.

### 4. Design & Usability Lab Drawer
- Accessible from the top navigation bar (`Design & Usability Lab`):
  - **Architecture & Pattern Inspector:** Live `/api/v1` request/envelope log, JWT refresh tester, design patterns overview, and Assignment 2 trade-offs.
  - **Usability Testing & Evaluation Tracker (CO3):** Heuristic evaluation against Shneiderman's 8 Golden Rules, NFR15 screen-count benchmark, and exportable JSON/Markdown evaluation log.

## Project Structure

```text
src/
├── components/   # Reusable UI, tables, modals, role guard, navbar, lab drawer
├── context/      # AuthContext, BookingDraftContext, SystemEvalContext
├── data/         # Seeded 9-entity relational store (seedData.js)
├── pages/        # Route-level views for Guest, Manager, and Admin portals
└── services/     # apiClient.js, pricingEngine.js, dateUtils.js, and domain APIs
```

## Quick Role Switcher & Demo Credentials

Use the **Quick Role Switcher** in the top utility bar to switch immediately between `Guest / User`, `Hotel Manager`, and `Platform Admin`, or sign in at `/login` using password `Demo@123`:

- **Guest:** `aarav.kulkarni@example.in`
- **Pending Manager:** `rohan.malhotra@heritagehospitality.in`
- **Hotel Manager:** `ananya.iyer@deccanhospitality.in`
- **Platform Admin:** `priya.nair@atithya.in`

## Running Locally

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
```
