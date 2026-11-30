# Pojangmacha Order and Sales Logging System — Frontend

Frontend application built with React, Vite, and CSS. It connects to the Pojangmacha backend API for authentication, staff management, menu management, POS orders, inventory, stock receiving, sales reports, and cash reconciliation.

## Requirements
- Node.js 20+
- npm
- Running Pojangmacha backend API

## Setup
1. Navigate to the `frontend` folder.
2. Install packages:
   ```bash
   npm install
   ```
3. Create a `.env` file:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open the local URL displayed by Vite in your browser.

For production, set `VITE_API_URL` to your deployed backend API URL.

## Build
Create a production build:
```bash
npm run build
```

Preview the production build locally:
```bash
npm run preview
```

## Main Features

- Owner and staff login
- Role-based access for OWNER and STAFF
- Owner dashboard
- Staff account management
- Create, edit, activate and deactivate staff accounts
- Staff password management
- Forgot-password and password-reset flow
- Menu and category management
- Menu image uploads
- POS order creation
- CASH and GCASH payment recording
- Order history
- Inventory management
- Stock replenishment
- Low-stock monitoring
- Stock receiving and receipt history
- Daily sales reports
- Cash reconciliation
- Responsive interface for desktop and supported screen sizes

## Backend API Integration

The frontend communicates with the backend using the configured API URL.

Default local API URL:
```text
http://localhost:5000/api
```

Production API URL:
```text
https://pojangmacha-pos-api.onrender.com/api
```

Configure the API URL in the frontend `.env` file:
```env
VITE_API_URL=http://localhost:5000/api
```

The frontend uses JWT authentication for protected API requests. The authenticated user's role determines which features and operations are available.

## User Roles

**OWNER**
- Access owner dashboard
- Manage staff accounts
- Manage menu items and categories
- Upload menu images
- Manage inventory
- Record stock replenishment and stock receipts
- View sales reports
- Perform cash reconciliation
- View orders

**STAFF**
- Access POS functions
- View menu items
- Create orders
- View their own order history
- View inventory and stock receipt information where permitted

## Important Integration Notes

- The frontend should call `/api/menu` to retrieve menu items.
- Order requests must use `menuItemId` and `quantity`.
- Payment methods accepted are `CASH` and `GCASH`.
- Protected API requests must include the JWT bearer token.
- Menu image uploads use multipart form data with the field name `image`.
- Password recovery requires the backend SMTP and frontend URL configuration.
- Staff management operations are restricted to OWNER accounts.

## Deployment

Recommended deployment using Vercel:

- Root directory: `frontend`
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

Set the following environment variable in Vercel:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://pojangmacha-pos-api.onrender.com/api` |

After changing environment variables, redeploy the frontend.

## Scope

The frontend provides the user interface for staff management, menu management, POS ordering, inventory tracking, stock receiving, daily sales reporting, and cash reconciliation.

Actual authentication, database operations, email delivery, and image storage are handled by the backend and its configured services.