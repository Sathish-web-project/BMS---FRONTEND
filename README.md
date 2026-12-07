# BMS – SR WEBWORKS (`BMS---FRONTEND`)

Authenticated Enterprise Business Management System (**SR WEBWORKS – ENTERPRISE BMS**) client application covering CRM, Sales Pipeline, Projects, Tasks, Finance & Billing, Team/HR, RBAC, Analytics, and NEXORA AI.

## Architecture Role

```text
Authenticated Team Members & Admins
        |
        v
BMS---FRONTEND (React 19 + Vite 8 + Recharts + Tailwind CSS v4)
        |  Authenticated REST API (JWT + RBAC)
        v
BMS---BACKEND API
```

## Core Modules
- **CRM & Delivery**: Leads, Contacts, Clients, Sales Pipeline, Meetings, Tasks, Projects, Services, Portfolio Manager
- **Finance & Enterprise Billing**: Expenses, GST Invoices (`CGST/SGST/IGST`), Payments & Receipts (`RazorPay` Checkout, `Gpay / PAYTM / PhonePe / BHIM` UPI QR, `Cash`), Billing Overview Dashboard, Client Billing Ledgers, Reports (PDF/CSV/Excel)
- **Intelligence & Analytics**: NEXORA AI Workspace, Smart Notification Center, Reports & Analytics
- **System & Security**: Team Management, Designations & Hierarchy, Roles & Permissions (20-module RBAC matrix), Users & Login Accounts, Complete 7-Module Settings (`Profile`, `Company`, `Users & Roles`, `Integrations`, `Billing`, `Security`, `API Keys`)

## Environment Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env` from example:**
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_API_URL=http://localhost:5001/api/v1
   VITE_PUBLIC_SITE_URL=http://localhost:5174
   ```
3. **Run development server:**
   ```bash
   npm run dev
   ```
4. **Build for production:**
   ```bash
   npm run build
   ```
   Outputs production assets to `dist/`.

## Deployment Notes
- Host `dist/` on Vercel, Netlify, Cloudflare Pages, or Nginx (`vercel.json` is preconfigured for SPA routing).
- Configure `VITE_API_URL` and `VITE_PUBLIC_SITE_URL` in your hosting environment variables, and whitelist your live Frontend domain in `BMS---BACKEND`'s `CORS_ORIGIN`.
