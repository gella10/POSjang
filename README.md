# Pojangmacha Order and Sales Logging System

POS application with a React frontend and a Node.js, Express, and PostgreSQL backend using JWT authentication and raw SQL.

## Requirements
- Node.js 20+
- PostgreSQL 14+
- npm
- Cloudinary account for menu image uploads
- Gmail SMTP or compatible email service for password recovery

## Setup
1. Create a PostgreSQL database named `pojangmacha_pos`.
2. Configure the backend `.env` with your PostgreSQL connection string and a random JWT secret (at least 32 characters).
3. Configure SMTP and Cloudinary credentials in the backend `.env`.
4. Install backend packages:
   ```bash
   cd backend
   npm install
   ```
5. Create tables for a new database:
   ```bash
   npm run db:init
   ```
   For an existing database, apply migrations:
   ```bash
   npm run db:migrate
   ```
6. Create the first OWNER account (see below).
7. Start the backend:
   ```bash
   npm run dev
   ```
8. Open another terminal and install frontend packages:
   ```bash
   cd frontend
   npm install
   ```
9. Create `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
10. Start the frontend:
    ```bash
    npm run dev
    ```

Backend API base URL: `http://localhost:5000/api`

## Create the first owner
For safety, public registration is disabled. Create the initial owner once in a terminal from the backend folder:
```bash
node --input-type=module
```

Then paste:
```js
import "dotenv/config";
import bcrypt from "bcryptjs";
import pool from "./src/config/db.js";
const passwordHash = await bcrypt.hash("ChooseAStrongPassword123!", 12);
await pool.query(
  "INSERT INTO users(full_name,email,password_hash,role) VALUES($1,$2,$3,'OWNER')",
  ["Store Owner", "owner@example.com", passwordHash]
);
await pool.end();
```

Replace the sample name, email and password. Do not commit real credentials.

## API routes

All routes except health, login, forgot-password and reset-password require authentication where indicated.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/login` | Public | Login |
| POST | `/api/auth/register` | Public, disabled | Registration intentionally blocked |
| GET | `/api/auth/me` | Signed-in | Current account |
| GET | `/api/auth/users` | Owner | List users |
| POST | `/api/auth/users` | Owner | Create staff/owner account |
| PATCH | `/api/auth/users/:id` | Owner | Update staff account |
| PATCH | `/api/auth/users/:id/status` | Owner | Activate/deactivate staff account |
| PATCH | `/api/auth/users/:id/password` | Owner | Change staff password |
| POST | `/api/auth/forgot-password` | Public | Request password-reset email |
| POST | `/api/auth/reset-password` | Public | Reset password using token |
| GET | `/api/menu` | Signed-in | List menu |
| POST | `/api/menu` | Owner | Create menu item |
| PATCH | `/api/menu/:id` | Owner | Edit item / availability |
| GET | `/api/menu/categories` | Signed-in | List categories |
| POST | `/api/menu/categories` | Owner | Create category |
| POST | `/api/uploads/menu-image` | Owner | Upload menu image to Cloudinary |
| GET | `/api/orders` | Signed-in | List orders (staff sees own) |
| POST | `/api/orders` | Signed-in | Save order |
| GET | `/api/inventory` | Signed-in | List inventory items |
| POST | `/api/inventory` | Owner | Create inventory item |
| PATCH | `/api/inventory/:id` | Owner | Update inventory item |
| POST | `/api/inventory/:id/restock` | Owner | Record stock replenishment |
| GET | `/api/inventory/receipts` | Signed-in | List stock receipts |
| GET | `/api/inventory/receipts/:id` | Signed-in | View stock receipt details |
| POST | `/api/inventory/receipts` | Owner | Record received stock |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Owner | Daily sales |
| GET | `/api/reports/reconciliations` | Owner | Reconciliation history |
| POST | `/api/reports/reconciliations` | Owner | Save cash count |

## Create order request
```json
{
  "items": [
    { "menuItemId": 1, "quantity": 2 }
  ],
  "paymentMethod": "CASH"
}
```

`paymentMethod` accepts `CASH` or `GCASH`. GCash is only recorded; this system does not process payments. Order rows, item snapshots and payment are committed in one SQL transaction. Historical item names and prices are snapshotted in `order_items`.

## Frontend integration note
The frontend should call `/api/menu` (not `/api/products`) and send `menuItemId` (not `productId`) in order requests. Set `CLIENT_ORIGIN` to the frontend's origin.

Set `VITE_API_URL` in the frontend `.env` to the backend API URL.

For menu image uploads, use multipart form data with the field name `image`. Cloudinary credentials must be configured in the backend environment.

Password recovery requires SMTP settings and `FRONTEND_URL` to be configured in the backend environment.

## Deployment

**Backend — Render**
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`

**Frontend — Vercel**
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`

Set `VITE_API_URL` in Vercel to the deployed backend API URL.

## Scope
Includes staff management, authentication, password recovery, menu and category management, menu image uploads, POS orders, CASH and GCASH payment recording, inventory management, stock replenishment, stock receiving, daily sales reports and cash reconciliation.

No automatic ingredient deduction from menu sales, supplier CRUD management, online orders, delivery, GCash payment processing, payroll, employee scheduling or full accounting software.