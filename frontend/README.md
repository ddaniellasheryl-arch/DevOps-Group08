# Smart Family Service Management System (SFSMS)

A centralized frontend web application that helps households find, request, schedule, track, review, and account for domestic services—including plumbing, electrical repairs, cleaning, laundry, gardening, and vehicle maintenance—in one shared workspace.

---

## Problem & Solution

Families often coordinate home maintenance across scattered phone calls, text messages, and memory—making it hard to find vetted providers, track active appointments, or keep an accurate record of completed work and costs.

**SFSMS** gives each household a shared operational space where members can submit service requests with photos, route member requests for Family Admin approval, book provider time slots, track job progress from submission to completion, settle and export monthly expenses, and maintain a searchable household service history.

---

## User Roles & Capabilities

| Role | Implemented Workspace & Actions |
| --- | --- |
| **Family Admin** | Creates or manages the family space, invites members, updates member roles, sets the monthly service budget, approves or declines member service requests, tracks expenses, and leaves reviews. |
| **Family Member** | Submits service requests with urgency and photos, books provider time slots, tracks live job progress, reschedules or cancels appointments, and rates completed services. |
| **Service Provider** | Manages business profile, bio, hourly rates, and flat/hourly service offerings; toggles weekly availability windows; accepts or declines incoming requests with price quotes; and advances jobs (`Accepted → Scheduled → In Progress → Completed`). |
| **Platform Admin** | Verifies or suspends service providers, creates and toggles service categories, and moderates flagged or published household reviews. |

---

## Core Features Implemented

- **Authentication & Family Onboarding (`src/components/auth/AuthPortal.tsx`)**:
  - Sign in, register a new account, create a new Family Space, or join an existing household using an invite code.
  - Built-in role switcher in the sidebar and quick-launch buttons on the sign-in screen to explore all four user roles.
- **Service Catalog (`src/components/views/ServiceCatalogView.tsx`)**:
  - Searchable directory across 6 default household categories (`Plumbing`, `Electrical Repairs`, `Home Cleaning`, `Laundry & Garment Care`, `Gardening & Grounds`, `Vehicle Maintenance`).
  - Provider profile drawer displaying verification status, published service menus, open appointment windows, and verified household reviews.
- **Service Requests & 5-Stage Progress Tracking (`src/components/views/RequestsWorkflowView.tsx`, `src/components/modals/NewRequestModal.tsx`)**:
  - Create requests with category, optional preferred provider, urgency (`Standard`, `Urgent`, `Emergency`), preferred date/slot, and photo attachments.
  - Full workflow progression: `Pending → Accepted → Scheduled → In Progress → Completed` (or `Cancelled`), backed by a timestamped activity log.
- **Scheduling & Availability (`src/components/views/ScheduleCalendarView.tsx`)**:
  - Multi-day agenda view for upcoming visits with inline rescheduling and cancellation, plus weekly slot availability toggles for providers.
- **Expense Tracking & Analytics (`src/components/views/ExpensesAnalyticsView.tsx`)**:
  - Monthly spend bar chart compared against the household budget cap, category spend breakdown, itemized service ledger, payment settlement, month filtering, and CSV export.
- **Service History & Receipts (`src/components/views/ServiceHistoryView.tsx`)**:
  - Searchable log of completed and cancelled services with work summaries, ratings, and printable/viewable household service receipts.
- **In-App Notifications (`src/components/layout/TopBar.tsx`)**:
  - Role-scoped notification center triggered by new requests, approvals, status updates, schedule changes, payments, and reviews, with mark-all-read and email digest toggle controls.

---

## Tech Stack

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4 (`Plus Jakarta Sans`, `Public Sans`, `JetBrains Mono`)
- **Icons**: `lucide-react`
- **State Persistence**: Client-side React Context (`AppStateContext`) persisted in `localStorage` with one-click demo data reset.

---

## Project Structure

```text
├── index.html                  # Document entry, metadata, and typography links
├── package.json                # Dependencies and npm scripts
├── vite.config.ts              # Vite + Tailwind v4 configuration
└── src/
    ├── App.tsx                 # Root workspace shell and role-based view routing
    ├── index.css               # Tailwind v4 theme tokens and accessibility styles
    ├── types.ts                # Domain models for roles, requests, providers, reviews
    ├── context/
    │   └── AppStateContext.tsx # Client state, workflow transitions, and localStorage sync
    ├── data/
    │   └── seedData.ts         # Initial household, provider, request, and ledger data
    ├── assets/images/          # Generated local image assets
    └── components/
        ├── auth/               # Login, registration, and family space onboarding
        ├── layout/             # Sidebar navigation and TopBar with notifications
        ├── modals/             # New service request modal with photo upload
        ├── ui/                 # Resilient image and inline status components
        └── views/              # Role dashboards, catalog, schedule, expenses, history, admin
```

---

## Getting Started

### Prerequisites

- Node.js 18+ and npm (or bun)

### Installation & Development

```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev
```

### Verification Commands

```bash
# Type-check with TypeScript
npm run lint

# Build production bundle into dist/
npm run build
```

---

## Team & Planned Full-Stack Scope

This repository implements the **frontend interfaces** for SFSMS. In the broader system architecture, these views connect to a Django + Django REST Framework API backed by PostgreSQL and SimpleJWT authentication:

- **Duplex Landry** — Backend (requests, scheduling, expenses)
- **Daniella Sheryl** — Frontend (provider dashboard, reviews)
- **Sheva King** — Frontend (family dashboard)
- **CJay** — Backend (auth, families, roles)
