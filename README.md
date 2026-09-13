# LegalFlow — Legal Practice Management Platform

[![Live app](https://img.shields.io/badge/live-law--ten--iota.vercel.app-brightgreen)](https://law-ten-iota.vercel.app)
![React](https://img.shields.io/badge/react-18-blue)
![Convex](https://img.shields.io/badge/backend-convex-orange)
![M-Pesa](https://img.shields.io/badge/payments-M--Pesa-green)

A full-featured, modern legal practice management SaaS for law firms to manage cases, clients, billing, documents, scheduling, communications, reporting, and compliance — all from a single real-time web application.

**Live:** [law-ten-iota.vercel.app](https://law-ten-iota.vercel.app)

## Tech Stack

| Frontend | Backend | Infrastructure |
|----------|---------|----------------|
| React 18, TypeScript, Vite 7 | Convex (serverless) | Vercel (hosting) |
| Tailwind CSS 3, shadcn/ui | Clerk (auth) | Convex Cloud |
| Framer Motion, FullCalendar | Resend + Mailjet (email) | GitHub |
| PWA, Vitest, Testing Library | Paystack + M-Pesa (payments) | Sentry (monitoring) |

## Features

### Case & Matter Management
Matter list with search, filters, sort, list/grid views; matter detail with tabs (Overview, Time, Tasks, Documents, Notes, Status History); kanban drag-and-drop board; matter templates with pre-defined tasks, milestones, custom fields; case status timeline; court date tracking with reminders; deadline rules engine; risk scoring per matter.

### Client Relationship Management
Client list with health scoring (Excellent / Good / Fair / At Risk); full client detail with billing, documents, communication log; conflict-of-interest checking against existing clients and matters; related parties (opposing counsel, co-counsel, witnesses); client portal for secure access.

### Intake & Lead Management
Lead capture with status pipeline (New → Contacted → Qualified → Converted → Lost); lead source tracking; practice area selection; convert leads to clients and matters; conflict check integration; automated email workflows.

### Billing & Invoicing
Billable time entry per matter with rates; invoice creation (line items, subtotal, tax, totals); invoice status workflow (draft → sent → paid → overdue); payment recording and receipts; payment reminders (automated + manual); recurring invoices with cron-based generation; billing summary stats; payment plans; retainer tracking.

### Trust Accounting (IOLTA)
Trust account management per client/matter; transactions (deposits, withdrawals, transfers, fees, refunds); running balance; bank reconciliation with statement/ledger comparison and discrepancy detection; full audit trail for compliance.

### Document Management
Document library with folders, tags, favorites, versioning; inline preview (PDF, DOCX); drag-and-drop upload with AI classification; document automation — AI-powered generation from templates with variable substitution; template gallery with categories, practice areas, difficulty ratings; clause library; AI document intelligence (party extraction, deadline detection, risk flags, compliance checks); version diff tracking; comments with mentions and resolution workflow.

### E-Signatures
Signature requests with full audit trail; browser-based signature pad; status tracking (pending, sent, viewed, signed, declined, expired); email + SMS delivery; certificate generation for legal validity.

### Calendar & Scheduling
Multi-view calendar (month, week, day, list); appointments linked to matters/clients; configurable appointment types; attorney availability with buffer times; Google Calendar and Outlook Calendar two-way sync (OAuth); auto-generated video conference links; quick-add appointment creation.

### Email & Communication
Transactional emails via Resend (invoices, receipts, appointment confirmations, client welcome, case updates, team invites); email campaigns via Mailjet (bulk with HTML templates, open/click tracking); AI-powered client email drafting (OpenRouter); Gmail OAuth integration; customizable email templates with variables; lead automation workflows. Nodemailer Gmail-SMTP is a deprecated fallback only.

### SMS Messaging (planned — currently DB-only, no live gateway)
Two-way SMS conversations schema via `smsConversations/smsMessages/smsTemplates`; UI quarantined until a real Twilio send is wired. Conversation threading with unread counts; SMS templates with variables; delivery status tracking (queued, sent, delivered, failed, read); conversation archiving.

### AI & Intelligence
AI insights panel (deadline risks, unbilled opportunities, cash flow predictions); multi-agent AI system with activity stream, critical alerts, practice health score; matter intelligence (case strength, risk factors, recommendations); time suggestions from activity patterns; document analysis (parties, dates, clauses, risk flags); deadline calculator from court rules; client chatbot; natural language query; case outcome predictions; interactive interview agent for document drafting; AI-assisted document refinement; automation rules engine with triggers and actions.

### Reports & Analytics
Report library with saved reports; custom report builder (data sources, fields, filters, group-by, sorting, visualization); financial reports (revenue, expenses, profitability); matter reports (status, workload, practice area distribution); staff reports (productivity, utilization); trend metrics and forecasting charts; gauge charts; drill-down from charts to source data; export to PDF/CSV; scheduled report generation and email delivery; industry benchmark comparisons.

### Client Portal
Secure login via Clerk; dashboard with case overview and updates; case viewing with milestones and documents; secure messaging; document sharing; invoice viewing and payment; self-serve appointment scheduling; notification preferences and profile settings.

### Team Management
Role-based access (Admin, Attorney, Paralegal, Staff, Viewer); team invitations; permission management; active/invited/inactive status tracking; last active timestamps.

### Settings
Firm profile, billing configuration (rates, currency, invoice prefix, payment terms), appearance (light/dark/system theme, accent color), notification toggles, integrations (Gmail, Google Calendar, Outlook Calendar), team management, account security (2FA, sessions, audit log), payment methods, subscription management (Paystack + M-Pesa), data export and deletion.

### Search
Global advanced search across matters, clients, documents, invoices, tasks, messages; saved searches with filters.

## Getting Started

### Prerequisites
- Node.js >= 20
- Bun (recommended) or npm

### Quick Start

```bash
git clone https://github.com/garymike07/law.git
cd law
npm install
cp .env.example .env.local
```

Edit `.env.local` with your Clerk publishable key and Convex URL.

```bash
npx convex dev     # Terminal 1 — backend
npm run dev        # Terminal 2 — frontend (http://localhost:8080)
```

### Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start dev server (port 8080) |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run test:run` | Run all tests |
| `npm run test:coverage` | Tests with coverage |
| `npx convex deploy` | Deploy backend |
| `npx tsc --noEmit` | Type check |

## Environment Variables

Set these locally in `.env.local`:

| Variable | Required | Purpose |
|----------|----------|---------|
| `VITE_CLERK_PUBLISHABLE_KEY` | Yes | Clerk auth |
| `VITE_CONVEX_URL` | Yes | Convex backend URL |
| `VITE_SENTRY_DSN` | No | Error tracking |

Server-side variables go in Convex dashboard > Environment Variables.

## Deployment

**Frontend:** Connect repo to Vercel, add `VITE_*` env vars, deploy.

**Backend:** `npx convex deploy -y`

---

Built by [Mike Waitindi](https://mikeships.vercel.app).
