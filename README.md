# SHORYA MART ERP — Phase 1 Starter

## Included now
- Responsive React dashboard for desktop and mobile
- Product catalogue: add, search and delete products
- Product category, brand, unit, barcode, purchase/selling rates and stock fields
- Low-stock dashboard alerts
- Local browser persistence using localStorage

## Run locally
1. Install Node.js (LTS) on your computer.
2. Extract this ZIP.
3. Open this folder in VS Code.
4. Open Terminal and run:
   ```bash
   npm install
   npm run dev
   ```
5. Open the local URL printed by Vite (usually http://localhost:5173).

## Important current limitation
This is the first frontend prototype, not the complete cloud ERP yet. Data is stored in the current browser only. Login, PostgreSQL, purchase/sales transaction engine, audit logs, cloud backup, multi-store separation, exports, printing and AI integrations are not connected yet.

## Next development phases
1. Backend API + PostgreSQL + authentication and roles
2. Purchase, sales, stock movements, returns and unit conversions
3. Customer/supplier ledgers, payments, expenses and profit calculation
4. Alerts, purchase orders, reports and exports
5. AI voice billing and business assistant
6. Multi-store, offline sync, backup and production deployment

## Before using with real business records
Do not use this prototype as the sole accounting or stock record. Add and test the backend, backups, permissions, transaction validation and audit trail first.
