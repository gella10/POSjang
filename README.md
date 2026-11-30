# Pojangmacha Order and Sales Logging System

A web-based Point-of-Sale (POS) application for a Korean instant noodle store. The system supports staff management, menu management, order processing, sales reports, inventory management, and cash reconciliation.

## Live Links

- **Live Frontend:** https://pojangmacha-pos.vercel.app
- **Backend API Health:** https://pojangmacha-backend.onrender.com/api/health
- **GitHub Repository:** https://github.com/gella10/POSjang
- **GitHub Actions:** https://github.com/gella10/POSjang/actions

## Team

| Member | Role / Contribution |
|---|---|
| Angela | Project development, system integration, backend/frontend implementation, deployment and CI/CD |
| Mae | Team collaborator and system architecture diagram contributor |

## Tech Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Node.js
- Express.js
- JWT Authentication
- Zod validation

**Database**
- PostgreSQL
- Raw SQL

**Deployment and Development Tools**
- GitHub and GitHub Actions
- Render for backend hosting
- Vercel for frontend hosting
- Cloudinary for menu image uploads
- Vitest and React Testing Library

## Run It on Your Laptop

### Requirements

- Node.js 20+
- PostgreSQL 14+
- npm
- Cloudinary account for menu image uploads
- Gmail SMTP or compatible email service for password recovery

### 1. Clone the repository

```bash
git clone https://github.com/gella10/POSjang.git
cd POSjang
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file in the backend folder and configure the required environment variables.

### 3. Initialize the database

For a new database:

```bash
npm run db:init
```

For an existing database:

```bash
npm run db:migrate
```

### 4. Start the backend

```bash
npm run dev
```

The backend runs locally at:

`http://localhost:5000`

### 5. Configure and start the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local frontend address displayed by Vite, usually:

`http://localhost:5173`

## Environment Variables

Configure the following variables in the appropriate deployment platforms. Never commit actual credentials, passwords, tokens, or database connection strings.

### Backend — Render

| Variable | Purpose |
|---|---|
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `DATABASE_URL` | PostgreSQL connection string |
| `DB_POOL_MAX` | Maximum database connection pool size |
| `DB_SSL` | Enables database SSL when required |
| `FRONTEND_URL` | Deployed frontend URL |
| `JWT_EXPIRES_IN` | JWT expiration setting |
| `JWT_SECRET` | Secret used for JWT signing |
| `MAIL_FROM` | Password recovery sender address |
| `NODE_ENV` | Application environment |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PASS` | SMTP password |
| `SMTP_PORT` | SMTP server port |
| `SMTP_SECURE` | SMTP secure connection setting |
| `SMTP_USER` | SMTP username |

### Frontend — Vercel

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Deployed backend API URL |

## Running the Tests

The project uses automated backend and frontend tests.

### Backend tests

```bash
cd backend
npm test
```

**Current backend test coverage:** 6 tests.

### Frontend tests

```bash
cd frontend
npm test
```

**Current frontend test coverage:** 3 tests.

### Frontend production build

```bash
npm run build
```

**Current automated test total: 9 tests** (6 backend and 3 frontend).

## How CI/CD Works

The project uses GitHub Actions to automatically test code whenever a developer pushes to `main` or creates a pull request targeting `main`. Two jobs run in parallel: Backend Tests and Frontend Tests and Build. Both jobs must pass before a pull request can be merged, and a teammate reviews the changes. After changes are merged into `main`, Render deploys the backend after CI checks pass, while Vercel deploys the frontend.

[View GitHub Actions workflows](https://github.com/gella10/POSjang/actions).

## Diagrams

### System Architecture

The architecture diagram shows how the browser, Vercel frontend, Render backend, PostgreSQL database, and GitHub repository connect within the Pojangmacha POS system.

![Pojangmacha System Architecture](docs/pojangmacha-architecture.png)

### CI/CD Pipeline

The CI/CD pipeline diagram illustrates the development workflow, automated backend and frontend testing, pull request review, merging, and deployment to Render and Vercel.

![Pojangmacha CI/CD Pipeline](docs/pojangmacha-cicd-pipeline.png)

