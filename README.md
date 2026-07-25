# Subscription Billing Platform - Production Deployment Guide

A production-quality Subscription Billing Platform built with Node.js, Express, PostgreSQL (Neon / Supabase), Prisma ORM, Stripe Test Mode, Nodemailer, PDFKit, and a React (Vite) + Tailwind CSS frontend.

---

## Deployment Architecture Overview

```
                        ┌──────────────────────────────┐
                        │   Vercel Edge CDN           │
                        │   React + Vite Frontend     │
                        └──────────────┬───────────────┘
                                       │
                                       │ HTTPS / JWT Auth
                                       ▼
                        ┌──────────────────────────────┐
                        │   Render Web Service         │
                        │   Node.js / Express Backend  │
                        └──────┬───────────────┬───────┘
                               │               │
      Prisma SSL Connections   │               │ Webhooks
                               ▼               ▼
┌─────────────────────────────────┐   ┌───────────────────┐
│  Neon / Supabase PostgreSQL     │   │  Stripe Test Mode │
│  Serverless Database            │   │  Payment Gateway  │
└─────────────────────────────────┘   └───────────────────┘
```

---

## 1. Required Environment Variables

### Backend Environment Variables (`Render`)

| Variable Name | Required Value / Description | Example Value |
|---|---|---|
| `PORT` | Web server port (Render defaults to 10000) | `10000` |
| `NODE_ENV` | Environment mode | `production` |
| `DATABASE_URL` | Neon/Supabase pooled PostgreSQL connection string with SSL | `postgresql://user:pass@ep-pooler.aws.neon.tech/neondb?sslmode=require` |
| `DIRECT_URL` | Neon/Supabase direct PostgreSQL connection string for migrations | `postgresql://user:pass@ep-direct.aws.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | Secret key used to sign JWT tokens | `generate_strong_secret_key_12345` |
| `JWT_EXPIRES_IN` | JWT token expiration duration | `7d` |
| `FRONTEND_URL` | Deployed Vercel domain(s), comma-separated if multiple | `https://subscription-billing-frontend.vercel.app` |
| `STRIPE_SECRET_KEY` | Stripe Test Mode Secret Key | `sk_test_51...` |
| `STRIPE_WEBHOOK_SECRET` | Stripe Test Mode Webhook Endpoint Signing Secret | `whsec_...` |
| `SMTP_HOST` | Nodemailer SMTP hostname | `smtp.gmail.com` or `smtp.ethereal.email` |
| `SMTP_PORT` | Nodemailer SMTP port | `587` |
| `SMTP_USER` | SMTP authentication username | `your_email@gmail.com` |
| `SMTP_PASS` | SMTP authentication password / App password | `your_app_password` |
| `EMAIL_FROM` | Sender address for system emails | `"Subscription Billing" <no-reply@yourdomain.com>` |

### Frontend Environment Variables (`Vercel`)

| Variable Name | Required Value / Description | Example Value |
|---|---|---|
| `VITE_API_BASE_URL` | Deployed Render Backend API live URL | `https://subscription-billing-backend.onrender.com` |
| `VITE_STRIPE_PUBLIC_KEY` | Stripe Test Mode Publishable Key | `pk_test_51...` |

---

## 2. Step-by-Step Production Deployment

### Step A: Provision Neon PostgreSQL Database

1. Sign up / log in to [Neon Tech](https://neon.tech) or [Supabase](https://supabase.com).
2. Create a new PostgreSQL database named `subscription_billing_db`.
3. Copy the **Pooled Connection String** to set as `DATABASE_URL`:
   `postgresql://[user]:[password]@[host]-pooler.neon.tech/neondb?sslmode=require`
4. Copy the **Direct Connection String** to set as `DIRECT_URL`:
   `postgresql://[user]:[password]@[host].neon.tech/neondb?sslmode=require`

---

### Step B: Deploy Backend API to Render

#### Option 1: Deploy with Render Blueprint (`render.yaml`)
1. Push your repository to GitHub / GitLab.
2. In [Render Dashboard](https://dashboard.render.com), click **New +** -> **Blueprint**.
3. Connect your repository. Render will automatically detect `backend/render.yaml`.
4. Fill in the required secret environment variables (`DATABASE_URL`, `DIRECT_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FRONTEND_URL`).
5. Click **Apply**. Render will automatically run build and start commands.

#### Option 2: Deploy Manually as Render Web Service
1. Create a new **Web Service** on Render connected to `backend/`.
2. Environment: `Node`
3. Build Command: `npm install && npx prisma generate`
4. Start Command: `node src/server.js`
5. Add the Environment Variables listed in Section 1 above.

#### Run Database Migrations & Initial Plan Seeding:
Once your Render backend is deployed or from your local machine with `DATABASE_URL` pointing to Neon:
```bash
cd backend
npx prisma migrate deploy
node prisma/seed.js
```
*This populates the database with the `Basic` ($9/mo), `Pro` ($29/mo), and `Enterprise` ($99/mo) plans.*

---

### Step C: Deploy Frontend App to Vercel

1. Log in to [Vercel Dashboard](https://vercel.com).
2. Click **Add New** -> **Project** and import your Git repository.
3. Set **Root Directory** to `frontend`.
4. Framework Preset: **Vite**.
5. Add Environment Variables:
   - `VITE_API_BASE_URL` = `https://<your-render-backend>.onrender.com`
   - `VITE_STRIPE_PUBLIC_KEY` = `pk_test_...`
6. Click **Deploy**.
7. Once deployed, copy your live Vercel URL (e.g. `https://subscription-billing-frontend.vercel.app`).
8. Go back to Render Dashboard -> Backend Environment Variables -> set `FRONTEND_URL` to your Vercel URL.

---

### Step D: Configure Stripe Webhooks in Production

1. Log in to [Stripe Dashboard](https://dashboard.stripe.com) and ensure **Test Mode** is toggled ON.
2. Navigate to **Developers** -> **Webhooks** -> **Add Endpoint**.
3. Set Endpoint URL to:
   `https://<your-render-backend>.onrender.com/webhook`
4. Select the following events to listen to:
   - `checkout.session.completed`
   - `payment_intent.payment_failed`
   - `invoice.payment_succeeded`
5. Copy the **Signing Secret** (starts with `whsec_...`) and update `STRIPE_WEBHOOK_SECRET` in Render environment variables.

---

## 3. Local Development Setup

### Backend:
```bash
cd backend
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

### Frontend:
```bash
cd frontend
npm install
npm run dev
```

### Run Tests:
```bash
cd backend
npm test
```

---

## 4. Verification & Testing Checklist

- [x] `GET /health` returns `{ "status": "UP" }` on live backend URL.
- [x] CORS properly allows requests originating from Vercel domain.
- [x] User Registration (`POST /register`) creates bcrypt-hashed user in Neon PostgreSQL and returns JWT token.
- [x] User Login (`POST /login`) authenticates credentials and returns valid session.
- [x] Pricing page (`GET /plans`) fetches active plans.
- [x] Stripe Checkout session creation (`POST /checkout`) successfully returns checkout URL.
- [x] Idempotent Webhook (`POST /webhook`) processes Stripe callbacks without duplicate events.
- [x] Dashboard (`GET /subscription`) displays active plan, project limits, and renewal dates.
- [x] PDF Invoice Download (`GET /invoices/:id/pdf`) streams formatted PDF receipt to browser.
