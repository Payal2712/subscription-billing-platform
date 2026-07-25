# Architecture Specification - Subscription Billing Platform

This document outlines the architectural design, database schemas, authentication lifecycle, payment processing, idempotent webhook engine, PDF invoice generation, email notification flows, and trade-offs of the Subscription Billing Platform.

---

## 1. System Design Architecture

```mermaid
graph TD
    Client[React + Vite Frontend] -->|REST API + Bearer JWT| API[Node.js / Express API Server]
    API -->|ORM Transactions| DB[(PostgreSQL Database)]
    API -->|Checkout Sessions| Stripe[Stripe API Gateway]
    Stripe -->|Async Webhook Callbacks| Webhook[POST /webhook Endpoint]
    Webhook -->|Idempotency Check| DB
    API -->|Dynamic PDF Generation| PDFEngine[PDFKit Invoice Stream]
    API -->|Notification Dispatch| Mailer[Nodemailer SMTP]
```

---

## 2. Database Design & Schema Relationships

The database is built on PostgreSQL via Prisma ORM.

### Entity Relationship Model

```mermaid
erDiagram
    User ||--o{ Subscription : "has"
    User ||--o{ Payment : "makes"
    User ||--o{ Invoice : "receives"
    Plan ||--o{ Subscription : "defines"
    Subscription ||--o{ Payment : "triggers"
    Subscription ||--o{ Invoice : "generates"
    Payment ||--o| Invoice : "settles"
    WebhookEvent
```

### Table Definitions

1. **users**: Primary user identity store containing `email`, `password` (bcrypt hash), `name`, and optional `stripeCustomerId`.
2. **plans**: Subscription offerings (`Basic` $9/mo, `Pro` $29/mo, `Enterprise` $99/mo) with `maxProjects` limit constraints and `supportTier`.
3. **subscriptions**: Active/pending/cancelled state tracking connecting a user to a plan, with `currentPeriodStart` and `currentPeriodEnd`.
4. **payments**: Immutable audit record for completed or pending Stripe payment intents and checkout sessions.
5. **invoices**: Invoice record containing sequential invoice numbers (`INV-YYYYMMDD-XXXX`), status, amount, and PDF generation metadata.
6. **webhook_events**: Idempotency ledger storing `stripeEventId`, processing timestamp, and event payload to guarantee duplicate event suppression.

---

## 3. Authentication & Authorization Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant React as React App (Vite)
    participant API as Express API
    participant DB as PostgreSQL DB

    User->>React: Fill Registration/Login Form
    React->>API: POST /register or POST /login
    API->>DB: Query User & verify password (bcrypt)
    DB-->>API: User Record
    API->>API: Sign JWT Token (Expires in 7 days)
    API-->>React: Return { user, token }
    React->>React: Persist Token in localStorage
    React->>API: Protected Request Header (Bearer Token)
    API->>API: Verify JWT signature & inject req.user
```

---

## 4. Payment & Stripe Checkout Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant React as Frontend
    participant API as Backend API
    participant Stripe as Stripe Gateway
    participant DB as PostgreSQL

    User->>React: Click "Select Plan"
    React->>API: POST /checkout { planId }
    API->>DB: Create Subscription (Status: PENDING)
    API->>Stripe: Create Checkout Session
    Stripe-->>API: Return Checkout URL
    API-->>React: Redirect to Stripe Hosted Checkout
    User->>Stripe: Complete Credit Card Payment
    Stripe-->>React: Redirect to /success?session_id=...
```

---

## 5. Webhook Engine & Idempotency Guarantee

Webhooks delivered by payment processors like Stripe can be retried multiple times due to network glitches. To guarantee zero duplicate processing and zero duplicate invoice generation, an idempotent handler pattern is implemented:

```mermaid
flowchart TD
    A[Stripe Webhook Delivered] --> B{Verify Signature}
    B -- Invalid --> C[Return 400 Bad Request]
    B -- Valid --> D[Extract stripeEventId]
    D --> E{Check webhook_events Table}
    E -- Event Exists & Processed --> F[Return 200 OK - Skipped Duplicate]
    E -- New Event --> G[Record Event in DB as Processed]
    G --> H{Event Type}
    H -- checkout.session.completed --> I[Activate Subscription & Generate Invoice & Send Email]
    H -- payment_intent.payment_failed --> J[Notify User & Mark Payment Failed]
    H -- invoice.payment_succeeded --> K[Extend Subscription Period]
    I --> L[Return 200 OK Success]
    J --> L
    K --> L
```

---

## 6. PDF Invoice & Email Notification Flow

1. Upon successful payment verification (via Webhook or Test Confirmation), `createInvoiceForPayment` is invoked.
2. An invoice record is generated with a formatted number `INV-YYYYMMDD-XXXX`.
3. `pdfGenerator.js` uses **PDFKit** to construct a clean invoice with brand logos, customer details, line items, and totals directly into a memory buffer stream.
4. **Nodemailer** attaches the PDF buffer directly to the confirmation email sent to the user's registered inbox.
5. Users can also navigate to `/invoices` at any time and click **PDF Download** to fetch their invoice directly.

---

## 7. Architectural Trade-offs & Decisions

| Decision | Chosen Solution | Trade-off / Rationale |
|---|---|---|
| **Database Access** | Prisma ORM | Provides strong type safety, schema migrations, and clean queries over raw SQL while maintaining full PostgreSQL capabilities. |
| **PDF Generation** | Server-side PDFKit | Generating PDFs server-side avoids client-side font rendering inconsistencies and guarantees print-ready receipts. |
| **Email Service** | Nodemailer with Transport Fallback | Supports live SMTP servers while falling back gracefully to JSON logging when SMTP credentials are unconfigured in development. |
| **Payment Gateway** | Stripe Checkout + Mock Fallback | Combining live Stripe Test Mode with a local test payment confirmation API ensures full functionality both with and without active Stripe CLI setups. |
| **State Management** | React Context API | Lightweight and built-in, avoiding unnecessary bundle bloat from heavier libraries like Redux for auth and notifications. |
