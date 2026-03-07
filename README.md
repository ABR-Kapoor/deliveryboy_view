# AuraLogistics -- Delivery Partner Portal

[![Next.js](https://img.shields.io/badge/Next.js-16.1.6-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.tech/)
[![Kinde Auth](https://img.shields.io/badge/Auth-Kinde-6C47FF)](https://kinde.com/)
[![Port](https://img.shields.io/badge/Port-3005-green)]()
[![License](https://img.shields.io/badge/License-Private-red)]()

---

**AuraLogistics** is the Delivery Partner Portal of the **AuraSutra** e-pharmacy platform. It provides delivery agents with a dedicated interface to receive, accept, track, and complete medicine deliveries. Built with Next.js 16.1.6 using the App Router, it runs as a standalone service on port **3005**.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Features](#features)
- [Order Status Flow](#order-status-flow)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Authentication and Authorization](#authentication-and-authorization)
- [UI Components](#ui-components)
- [Custom Theme and Styling](#custom-theme-and-styling)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Deployment Notes](#deployment-notes)

---

## Architecture Overview

```
+-------------------------------------------------------------------+
|                        AuraSutra Platform                         |
+-------------------------------------------------------------------+
|                                                                   |
|   +-----------------+   +-----------------+   +----------------+  |
|   |  Customer App   |   |   Admin Panel   |   |  AuraLogistics |  |
|   |   (Patient)     |   |   (Dashboard)   |   |  (This App)    |  |
|   |   Port: 3000    |   |   Port: 3001    |   |  Port: 3005    |  |
|   +-----------------+   +-----------------+   +----------------+  |
|          |                      |                     |           |
|          +----------------------+---------------------+           |
|                                 |                                 |
|                    +------------+------------+                    |
|                    |   Shared PostgreSQL DB  |                    |
|                    |       (Neon Cloud)      |                    |
|                    +------------+------------+                    |
|                                 |                                 |
|                    +------------+------------+                    |
|                    |   Nhost File Storage    |                    |
|                    |   (Image Uploads)       |                    |
|                    +-------------------------+                    |
+-------------------------------------------------------------------+
```

```
+------------------------------------------------------+
|              AuraLogistics Internal Flow              |
+------------------------------------------------------+
|                                                      |
|   Browser (Port 3005)                                |
|       |                                              |
|       v                                              |
|   +------------------+                               |
|   |   Kinde Auth     |  <-- Middleware gate           |
|   |   Middleware      |      (protects all pages)    |
|   +--------+---------+                               |
|            |                                         |
|            v                                         |
|   +------------------+     +---------------------+   |
|   |   /login         | --> |  /api/auth/[kind]   |   |
|   |   (Login Page)   |     |  (Kinde Handler)    |   |
|   +--------+---------+     +---------------------+   |
|            |                                         |
|            v                                         |
|   +------------------+     +---------------------+   |
|   |   /dashboard     | --> |  /api/sync-user     |   |
|   |   (Single Page)  |     |  (User + Agent Sync)|   |
|   |                  |     +---------------------+   |
|   |  [Dashboard Tab] | --> |  /api/delivery/stats |   |
|   |  [Orders Tab]    | --> |  /api/delivery/orders|   |
|   |  [Accepted Tab]  | --> |  /api/delivery/orders|   |
|   |  [Delivered Tab]  | --> |  /api/delivery/orders|   |
|   |  [Ignored Tab]   | --> |  /api/delivery/orders|   |
|   |  [Profile Tab]   |     +---------------------+   |
|   +------------------+            |                  |
|                                   v                  |
|                           +---------------+          |
|                           |  PostgreSQL   |          |
|                           |  (Neon)       |          |
|                           +---------------+          |
+------------------------------------------------------+
```

---

## Tech Stack

| Category           | Technology                                      |
|--------------------|--------------------------------------------------|
| **Framework**      | Next.js 16.1.6 (App Router)                      |
| **UI Library**     | React 19.2.3                                     |
| **Language**       | TypeScript 5                                     |
| **Styling**        | Tailwind CSS v4, custom glassmorphism utilities   |
| **Icons**          | Lucide React 0.563.0                             |
| **Animation**      | Framer Motion 12.33.0, CSS keyframe animations   |
| **Authentication** | Kinde Auth (`@kinde-oss/kinde-auth-nextjs` 2.11) |
| **Database**       | PostgreSQL via Neon (`postgres` 3.4.8)            |
| **File Storage**   | Nhost (`@nhost/nhost-js` 4.5.0)                  |
| **Fonts**          | Geist Sans, Geist Mono (via `next/font/google`)  |
| **Utilities**      | clsx, tailwind-merge, date-fns 4.1.0             |
| **Dev Server**     | Port 3005                                        |

---

## Project Structure

```
deliveryboy_view/
|
|-- app/
|   |-- api/
|   |   |-- auth/
|   |   |   +-- [kindeAuth]/
|   |   |       +-- route.ts            # Kinde auth handler (login/logout/callback)
|   |   |-- sync-user/
|   |   |   +-- route.ts                # Sync Kinde user to DB as delivery_boy role
|   |   |-- delivery/
|   |   |   |-- orders/
|   |   |   |   +-- route.ts            # GET: Fetch orders assigned to agent
|   |   |   |-- stats/
|   |   |   |   +-- route.ts            # GET: Aggregate delivery statistics
|   |   |   +-- update-status/
|   |   |       +-- route.ts            # POST: Update order delivery status
|   |   +-- upload/
|   |       +-- route.ts                # POST: Upload images to Nhost storage
|   |
|   |-- dashboard/
|   |   +-- page.tsx                    # Main dashboard (single-file SPA with all tabs)
|   |-- login/
|   |   +-- page.tsx                    # Branded login page with Kinde sign-in
|   |-- layout.tsx                      # Root layout (Geist fonts, global CSS)
|   |-- page.tsx                        # Root redirect -> /dashboard
|   |-- globals.css                     # Tailwind v4 config, custom utilities, theme
|   +-- favicon.ico
|
|-- lib/
|   |-- db.ts                           # PostgreSQL connection pool (Neon, SSL)
|   +-- upload.ts                       # Client-side upload helper function
|
|-- middleware.ts                        # Kinde auth middleware (protects all pages)
|-- next.config.ts                      # Next.js config (Nhost image domains)
|-- tsconfig.json                       # TypeScript config (bundler resolution)
|-- postcss.config.mjs                  # PostCSS with Tailwind v4
|-- eslint.config.mjs                   # ESLint configuration
|-- package.json                        # Dependencies and scripts
+-- public/
    +-- landing-bg.jpg                  # Background image used in card overlays
```

---

## Features

### 1. Login Page

- Branded as "AuraLogistics - Delivery Partner Portal"
- Emerald/green gradient theme with a truck icon
- Kinde-powered "Sign In with ID" button
- Restricted access notice for non-delivery personnel
- Glassmorphism card design with frosted-glass effects

### 2. Dashboard (Single-Page with Sidebar Navigation)

The entire portal is built as a single `dashboard/page.tsx` client component with tab-based navigation:

```
+----------+------------------------------------------+
|          |                                          |
| Sidebar  |   Main Content Area                      |
|          |                                          |
| [Dash]   |   Welcome, {Agent Name}                  |
| [Orders] |   Here's your delivery overview          |
| [Accept] |                                          |
| [Deliver]|   +----------+ +----------+ +----------+ |
| [Ignored]|   | Accepted | | Delivered| | Ignored  | |
| [Profile]|   |  (ring)  | |  (ring)  | |  (ring)  | |
|          |   |   12     | |    8     | |    3     | |
|  -----   |   +----------+ +----------+ +----------+ |
| [Logout] |                                          |
|          |   Available Orders                       |
|          |   +--------+ +--------+ +--------+       |
|          |   | Order1 | | Order2 | | Order3 |       |
|          |   +--------+ +--------+ +--------+       |
+----------+------------------------------------------+
```

**Dashboard Tab**
- Three statistics cards with circular SVG progress rings
- Displays accepted, delivered, and ignored order counts with percentages
- Lists available (ASSIGNED) orders below the stats

**Orders Tab**
- New order requests with ASSIGNED status
- Each card shows order number, item count, total amount, pickup/delivery info
- "View Details" button to accept orders

**Accepted Tab**
- Active deliveries (ACCEPTED_FOR_DELIVERY, OUT_FOR_DELIVERY)
- "Start Delivery" action button for accepted orders

**Delivered Tab**
- Completed delivery history (DELIVERED status)
- Read-only cards with delivery dates

**Ignored Tab**
- Rejected orders history (REJECTED_BY_DELIVERY status)
- Read-only cards for reference

**Profile Tab**
- User avatar (first letter), full name, email
- Role displayed as "Delivery Partner"
- Join date and active agent status badge

### 3. Order Management Workflow

Delivery agents can perform the following actions on orders:

| Current Status           | Action Available       | New Status              |
|--------------------------|------------------------|-------------------------|
| ASSIGNED                 | Accept Order           | ACCEPTED_FOR_DELIVERY   |
| ASSIGNED                 | Reject Order           | REJECTED_BY_DELIVERY    |
| ACCEPTED_FOR_DELIVERY    | Start Delivery         | OUT_FOR_DELIVERY        |
| OUT_FOR_DELIVERY         | Mark as Delivered      | DELIVERED               |

Each status transition includes a confirmation dialog and triggers a page refresh.

### 4. Stats Tracking

- Real-time aggregation of all orders assigned to the delivery agent
- Three metrics: Accepted (in-progress), Delivered (completed), Ignored (rejected)
- Visual progress rings showing percentage of total assignments

### 5. Responsive Design

- Desktop: Fixed sidebar with main content area
- Mobile: Hamburger menu with slide-in sidebar overlay
- Responsive grid: 1 column (mobile) -> 2 columns (tablet) -> 3 columns (desktop)

---

## Order Status Flow

```
                              ORDER STATUS LIFECYCLE
    =========================================================================

    +------------+       +-----------------------+       +------------------+
    |            |       |                       |       |                  |
    |  ASSIGNED  +------>+ ACCEPTED_FOR_DELIVERY +------>+ OUT_FOR_DELIVERY |
    |            |       |                       |       |                  |
    +-----+------+       +-----------------------+       +--------+---------+
          |                                                       |
          |                                                       |
          v                                                       v
    +-----+------------------+                           +--------+---------+
    |                        |                           |                  |
    | REJECTED_BY_DELIVERY   |                           |    DELIVERED     |
    |                        |                           |                  |
    +-----------+------------+                           +--------+---------+
                |                                                 |
                v                                                 v
          [Ignored Tab]                                    [Delivered Tab]


    Legend:
    -------
    ASSIGNED                -> Order assigned to delivery agent by admin/system
    ACCEPTED_FOR_DELIVERY   -> Agent accepted the order (accepted_at timestamp set)
    OUT_FOR_DELIVERY        -> Agent started the delivery run
    DELIVERED               -> Order successfully delivered (delivered_at timestamp set)
    REJECTED_BY_DELIVERY    -> Agent rejected/ignored the order
```

---

## API Reference

### Authentication

| Endpoint                    | Method | Description                                              |
|-----------------------------|--------|----------------------------------------------------------|
| `/api/auth/[kindeAuth]`     | GET    | Kinde auth handler -- handles login, logout, register, and OAuth callback routes automatically |

### User Sync

| Endpoint          | Method | Description                                                                              |
|-------------------|--------|------------------------------------------------------------------------------------------|
| `/api/sync-user`  | GET    | Syncs the authenticated Kinde user into the database. Creates a `users` record with `delivery_boy` role and a corresponding `delivery_agents` record. If the user already exists with a different role, it is force-converted to `delivery_boy` (demo behavior). Updates `last_login` timestamp on each call. |

**Response:**
```json
{
  "user": {
    "uid": "uuid",
    "auth_id": "kinde_id",
    "email": "agent@example.com",
    "name": "Agent Name",
    "role": "delivery_boy",
    "is_active": true,
    "is_verified": true
  }
}
```

### Delivery Operations

| Endpoint                       | Method | Auth Required | Description                                              |
|--------------------------------|--------|---------------|----------------------------------------------------------|
| `/api/delivery/orders`         | GET    | Yes           | Fetch orders assigned to the authenticated delivery agent |
| `/api/delivery/stats`          | GET    | Yes           | Get aggregate delivery statistics for the agent           |
| `/api/delivery/update-status`  | POST   | Yes           | Update the status of an assigned order                    |

#### GET `/api/delivery/orders`

**Query Parameters:**

| Parameter | Values                    | Description                                                        |
|-----------|---------------------------|--------------------------------------------------------------------|
| `status`  | `new`                     | Returns orders with `ASSIGNED` status                              |
| `status`  | `active`                  | Returns orders with `ASSIGNED`, `ACCEPTED_FOR_DELIVERY`, or `OUT_FOR_DELIVERY` status |
| `status`  | `history`                 | Returns orders with `DELIVERED`, `CANCELLED`, or `REJECTED_BY_DELIVERY` status |
| `status`  | _(empty or omitted)_      | Returns all orders assigned to the agent                           |

**Response:**
```json
{
  "orders": [
    {
      "id": "uuid",
      "order_number": "ORD-001",
      "status": "ASSIGNED",
      "customer_name": "...",
      "customer_phone": "...",
      "shipping_address": { ... },
      "total_amount": 450.00,
      "created_at": "2026-03-07T...",
      "delivery_notes": "...",
      "order_items": [
        {
          "id": "uuid",
          "order_id": "uuid",
          "medicine_id": "uuid",
          "quantity": 2,
          "price_at_time": 225.00,
          "medicines": { "name": "...", "..." : "..." }
        }
      ]
    }
  ]
}
```

#### GET `/api/delivery/stats`

**Response:**
```json
{
  "stats": {
    "accepted": 12,
    "delivered": 8,
    "ignored": 3,
    "total": 23
  }
}
```

Where:
- `accepted` = count of orders in `ACCEPTED_FOR_DELIVERY` or `OUT_FOR_DELIVERY`
- `delivered` = count of orders in `DELIVERED`
- `ignored` = count of orders in `REJECTED_BY_DELIVERY`
- `total` = total count of all orders ever assigned to the agent

#### POST `/api/delivery/update-status`

**Request Body:**
```json
{
  "orderId": "uuid",
  "status": "ACCEPTED_FOR_DELIVERY"
}
```

**Valid Status Values:**
- `ACCEPTED_FOR_DELIVERY`
- `OUT_FOR_DELIVERY`
- `DELIVERED`
- `REJECTED_BY_DELIVERY`

**Side Effects:**
- Setting `ACCEPTED_FOR_DELIVERY` also records `accepted_at` timestamp
- Setting `DELIVERED` also records `delivered_at` timestamp
- All updates set `updated_at` to the current timestamp

**Response:**
```json
{ "success": true }
```

### File Upload

| Endpoint       | Method | Description                                                    |
|----------------|--------|----------------------------------------------------------------|
| `/api/upload`  | POST   | Upload an image file to Nhost storage (max 5 MB, images only)  |

**Request:** `multipart/form-data` with fields `file` (required) and `bucket` (optional, defaults to `avatars`).

**Response:**
```json
{
  "success": true,
  "url": "https://<subdomain>.storage.<region>.nhost.run/files/<file-id>"
}
```

---

## Database Schema

The application reads from and writes to the following shared PostgreSQL tables:

```
+------------------+          +--------------------+
|     users        |          |  delivery_agents   |
+------------------+          +--------------------+
| uid (PK)         |<---------| uid (FK -> users)  |
| auth_id          |          | id (PK)            |
| email            |          | name               |
| name             |          | email              |
| role             |          | is_active          |
| is_active        |          | is_available       |
| is_verified      |          | profile_image_url  |
| last_login       |          +--------------------+
| updated_at       |
+------------------+

+------------------+          +--------------------+          +------------------+
|     orders       |          |   order_items      |          |    medicines     |
+------------------+          +--------------------+          +------------------+
| id (PK)          |<---------| order_id (FK)      |--------->| id (PK)          |
| order_number     |          | id (PK)            |          | name             |
| status           |          | medicine_id (FK)   |          | ...              |
| customer_name    |          | quantity           |          +------------------+
| customer_phone   |          | price_at_time      |
| shipping_address |          +--------------------+
| total_amount     |
| delivery_notes   |
| assigned_to_     |
|  delivery_boy_id |--------> delivery_agents.id
| accepted_at      |
| delivered_at     |
| created_at       |
| updated_at       |
+------------------+
```

**Key Relationships:**
- `users.uid` <-> `delivery_agents.uid` (one-to-one)
- `orders.assigned_to_delivery_boy_id` -> `delivery_agents.id`
- `order_items.order_id` -> `orders.id`
- `order_items.medicine_id` -> `medicines.id`

---

## Authentication and Authorization

### Flow

```
  User visits /dashboard
        |
        v
  +-----+------+
  |  Middleware |  <-- Kinde withAuth()
  |  Check     |      Matcher: excludes /api, /_next, /favicon.ico
  +-----+------+
        |
        |  Not authenticated?
        +-------------------> Redirect to /api/auth/login (Kinde hosted)
        |
        |  Authenticated
        v
  +-----+------+
  |  Dashboard  |
  |  Page Load  |
  +-----+------+
        |
        v
  +-----+------+
  | sync-user  |  <-- GET /api/sync-user
  | API Call   |
  +-----+------+
        |
        |  Checks Kinde session server-side
        |  Finds or creates users record (role: delivery_boy)
        |  Finds or creates delivery_agents record
        |  Force-converts other roles to delivery_boy (demo)
        |
        v
  +-----+------+
  | Dashboard   |  <-- Fetches orders + stats via API
  | Rendered    |      Every API route independently verifies:
  +-------------+      1. Kinde authentication
                       2. User role = delivery_boy
                       3. delivery_agents record exists
```

### Security Details

- **Middleware Layer**: Kinde `withAuth` middleware protects all non-API page routes. Unauthenticated users are redirected to the Kinde login page.
- **API Layer**: Each API route independently calls `getKindeServerSession()` to verify the session. No API route trusts the middleware alone.
- **Role Enforcement**: API routes for delivery operations verify that `users.role === 'delivery_boy'` before proceeding.
- **Ownership Verification**: The `/api/delivery/update-status` route verifies that the order is assigned to the requesting agent before allowing status changes.
- **Demo Note**: The `sync-user` endpoint force-converts any existing user role to `delivery_boy`. This is intentional demo/development behavior and should be removed or gated in production.

---

## UI Components

All components are defined inline within `app/dashboard/page.tsx`:

### StatsCard

A statistics display component with a circular SVG progress ring.

| Prop    | Type            | Description                              |
|---------|-----------------|------------------------------------------|
| `title` | `string`        | Label displayed below the ring           |
| `value` | `number`        | Current count shown in the center        |
| `total` | `number`        | Total used to calculate percentage       |
| `color` | `string`        | Color theme: `"blue"`, `"green"`, or `"orange"` |
| `icon`  | `LucideIcon`    | Lucide icon component shown above ring   |
| `bgStyle` | `CSSProperties` | Background style with image overlay     |

The progress ring uses SVG `strokeDasharray` and `strokeDashoffset` to render a circular progress indicator. The percentage is calculated as `Math.round((value / total) * 100)`.

### OrderCard

A card component displaying order details with contextual action buttons.

| Prop             | Type       | Description                                      |
|------------------|------------|--------------------------------------------------|
| `order`          | `Order`    | Order object with items, status, address          |
| `onUpdateStatus` | `function` | Callback `(orderId, newStatus) => void`           |
| `showActions`    | `boolean`  | Whether to show action buttons                    |
| `bgStyle`        | `CSSProperties` | Background style with image overlay          |

**Status-based actions rendered:**
- `ASSIGNED` status: Shows "View Details" button (triggers accept)
- `ACCEPTED_FOR_DELIVERY` status: Shows "Start Delivery" button
- `DELIVERED` / `REJECTED_BY_DELIVERY`: No action buttons (read-only)

---

## Custom Theme and Styling

The application uses Tailwind CSS v4 with custom theme extensions defined in `app/globals.css`:

### Color Palette

| Token              | Value     | Usage                          |
|--------------------|-----------|--------------------------------|
| `--color-primary`     | `#10b981` | Emerald green, primary brand   |
| `--color-primary-50`  | `#f0fdf4` | Lightest green background      |
| `--color-primary-100` | `#dcfce7` | Light green accents            |
| `--color-primary-500` | `#10b981` | Primary buttons and links      |
| `--color-primary-600` | `#059669` | Hover states                   |

### Custom Utility Classes

| Class              | Description                                                              |
|--------------------|--------------------------------------------------------------------------|
| `glass-card`       | Glassmorphism effect: `bg-white/80`, `backdrop-blur-sm`, subtle border   |
| `glass-card-hover` | Same as `glass-card` with hover lift and scale transition                |
| `gradient-text`    | Emerald-to-teal gradient applied to text via `bg-clip-text`             |
| `btn-primary`      | Emerald gradient button with shadow, hover lift, and active press effect |
| `animate-fadeIn`   | Fade-in with upward slide animation (0.4s ease-out)                     |

### Scrollbar

Custom WebKit scrollbar: 6px width, transparent track, rounded gray thumb with hover state.

---

## Environment Variables

Create a `.env.local` file in the project root with the following variables:

```bash
# -------------------------------------------------------
# Database (Neon PostgreSQL)
# -------------------------------------------------------
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require

# -------------------------------------------------------
# Kinde Authentication
# -------------------------------------------------------
KINDE_CLIENT_ID=your_kinde_client_id
KINDE_CLIENT_SECRET=your_kinde_client_secret
KINDE_ISSUER_URL=https://your-app.kinde.com
KINDE_SITE_URL=http://localhost:3005
KINDE_POST_LOGOUT_REDIRECT_URL=http://localhost:3005/login
KINDE_POST_LOGIN_REDIRECT_URL=http://localhost:3005/dashboard

# -------------------------------------------------------
# Nhost File Storage
# -------------------------------------------------------
NEXT_PUBLIC_NHOST_SUBDOMAIN=your_nhost_subdomain
NEXT_PUBLIC_NHOST_REGION=ap-south-1
NHOST_ADMIN_SECRET=your_nhost_admin_secret
```

| Variable                          | Required | Description                                  |
|-----------------------------------|----------|----------------------------------------------|
| `DATABASE_URL`                    | Yes      | Neon PostgreSQL connection string             |
| `KINDE_CLIENT_ID`                | Yes      | Kinde OAuth application client ID             |
| `KINDE_CLIENT_SECRET`            | Yes      | Kinde OAuth application client secret         |
| `KINDE_ISSUER_URL`              | Yes      | Kinde tenant issuer URL                       |
| `KINDE_SITE_URL`                | Yes      | Base URL of this application                  |
| `KINDE_POST_LOGOUT_REDIRECT_URL`| Yes      | Redirect URL after logout                     |
| `KINDE_POST_LOGIN_REDIRECT_URL` | Yes      | Redirect URL after successful login           |
| `NEXT_PUBLIC_NHOST_SUBDOMAIN`   | Yes      | Nhost project subdomain                       |
| `NEXT_PUBLIC_NHOST_REGION`      | Yes      | Nhost project region (e.g., `ap-south-1`)     |
| `NHOST_ADMIN_SECRET`            | Yes      | Nhost admin secret for server-side uploads    |

---

## Getting Started

### Prerequisites

- **Node.js** >= 18.x
- **npm** (included with Node.js)
- **PostgreSQL** database (Neon recommended) with the required tables created
- **Kinde** account with an application configured for this portal
- **Nhost** project for file storage

### Installation

1. **Clone the repository** (if not already part of the monorepo):

   ```bash
   cd aurasutra-v1/deliveryboy_view
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Configure environment variables**:

   ```bash
   cp .env.example .env.local
   # Edit .env.local with your actual credentials
   ```

   Refer to the [Environment Variables](#environment-variables) section for all required values.

4. **Ensure database tables exist**:

   The application expects the following tables in your PostgreSQL database: `users`, `delivery_agents`, `orders`, `order_items`, and `medicines`. These are shared across the AuraSutra platform and should be created via the platform's migration scripts.

5. **Start the development server**:

   ```bash
   npm run dev
   ```

   The application will be available at **http://localhost:3005**.

6. **Open in browser** and sign in through the Kinde authentication flow.

---

## Available Scripts

| Command          | Description                                        |
|------------------|----------------------------------------------------|
| `npm run dev`    | Start development server on port 3005 with hot reload |
| `npm run build`  | Create an optimized production build                |
| `npm run start`  | Start the production server                         |
| `npm run lint`   | Run ESLint across the project                       |

---

## Deployment Notes

- **Port Configuration**: The dev server is hardcoded to port 3005 via `next dev -p 3005`. For production, configure the port through your hosting provider or use the `PORT` environment variable with `next start`.
- **Image Domains**: The `next.config.ts` whitelists the Nhost storage domain (`ynwkhelqhehjlxlhhjfj.storage.ap-south-1.nhost.run`) for `next/image` optimization. Update this if your Nhost subdomain or region differs.
- **SSL**: The database connection is configured with `ssl: { rejectUnauthorized: false }` for Neon compatibility. In strict production environments, provide a proper CA certificate.
- **Connection Pooling**: The PostgreSQL client is configured with `max: 10` connections, `idle_timeout: 20` seconds, and `connect_timeout: 10` seconds.
- **Role Conversion Warning**: The `sync-user` endpoint force-converts any user's role to `delivery_boy`. This is demo behavior. In production, implement proper role assignment through the admin panel or a separate onboarding flow.

---

## Related Services

This application is one component of the AuraSutra platform:

| Service              | Port | Description                          |
|----------------------|------|--------------------------------------|
| Customer App         | 3000 | Patient-facing e-pharmacy storefront |
| Admin Panel          | 3001 | Administrative dashboard             |
| **AuraLogistics**    | **3005** | **Delivery Partner Portal (this app)** |

---

*Built as part of the AuraSutra e-pharmacy platform.*
