# TaskFlow

TaskFlow is a full-stack task management application with a React Kanban board and an Express/MongoDB API. It supports authenticated accounts, task organization, drag-and-drop movement, search and filters, and an in-app notification panel.

## Live application

- **Frontend:** https://taskflow-frontend-jrnw.onrender.com
- **Backend health check:** https://taskflow-backend-ob7d.onrender.com/

The backend health endpoint should return a JSON success response when the service is available.

## Features

- User registration and login using JWT authentication.
- Kanban workflow with **To Do**, **In Progress**, and **Done** columns.
- Create, edit, delete, and move tasks.
- Drag-and-drop task movement and ordering.
- Task priorities, tags, descriptions, and due dates.
- Search, including wildcard matching, and filters for priority and column.
- Light and dark themes.
- In-app notifications for task activity, with unread counts, mark-as-read, mark-all-as-read, and clear-all actions.
- Responsive interface.

### Notification storage note

The current frontend notification panel stores its notification list in browser `localStorage`, scoped using the signed-in account token. The backend also contains authenticated notification API routes and a MongoDB notification model; the current notification panel does not use those API routes for its displayed list. Browser-local notifications are therefore not synchronized between browsers or devices.

## Technology stack

### Frontend

- React 19
- Vite
- JavaScript
- Tailwind CSS 4 (Vite plugin) and project CSS
- Lucide React

### Backend

- Node.js
- Express 5
- MongoDB and Mongoose
- JSON Web Tokens
- bcryptjs
- Zod
- Helmet, CORS, and Morgan
- dotenv

## Repository layout

```text
taskflow/
├── client/
│   ├── src/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── Auth.jsx
│   │   ├── NotificationBell.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seed.js
│   │   └── server.js
│   └── package.json
├── .env.example
└── DECISIONS.md
```

There is no root-level `package.json`; install and run the frontend and backend from their respective directories.

## Prerequisites

- Node.js (a current LTS release)
- npm
- MongoDB running locally, or a MongoDB Atlas connection string
- Git

## Local setup

### 1. Clone the repository

```bash
git clone https://github.com/isramunshi555-cloud/taskflow-sha1.git
cd taskflow-sha1
```

### 2. Configure the backend

Create the backend environment file from the root example.

**Windows PowerShell:**

```powershell
Copy-Item .env.example server/.env
```

**macOS/Linux:**

```bash
cp .env.example server/.env
```

Set the values in `server/.env`:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Long, random, private signing secret |
| `PORT` | Backend port; defaults to `5000` |
| `CLIENT_URL` | Frontend origin allowed by CORS |

Never commit `server/.env` or share its values. Use a different strong JWT secret for each environment.

### 3. Configure the frontend

Create `client/.env.local` using the frontend example.

**Windows PowerShell:**

```powershell
Copy-Item client/.env.example client/.env.local
```

**macOS/Linux:**

```bash
cp client/.env.example client/.env.local
```

For local development, the example points to `http://localhost:5000`. For a deployed frontend, set `VITE_API_URL` to the deployed backend base URL. Vite environment variables are included in the client bundle, so do not put secrets in frontend variables.

### 4. Install backend dependencies

```bash
cd server
npm install
```

### 5. Install frontend dependencies

Open another terminal at the repository root:

```bash
cd client
npm install
```

### 6. Start the application

Make sure MongoDB is running and the backend environment variables are configured.

**Terminal 1 — backend:**

```bash
cd server
npm run dev
```

**Terminal 2 — frontend:**

```bash
cd client
npm run dev
```

Open the Vite URL shown in the frontend terminal (normally http://localhost:5173).

## Optional: seed demo data

The backend seed script creates a demo account and sample tasks. It **deletes existing TaskFlow application records** (tasks, activity, notifications, users, and boards) before inserting the demo data. Run it only against a disposable development database whose data can be erased.

```bash
cd server
npm run seed
```

Demo credentials created by the seed script:

| Field | Value |
|---|---|
| Email | `demo@taskflow.com` |
| Password | `Demo@12345` |

Do not run the seed script against a production database or any database containing data you need to keep.

## Available commands

Run each command from the directory shown.

| Directory | Command | Purpose |
|---|---|---|
| `server/` | `npm run dev` | Start the API with Node watch mode |
| `server/` | `npm start` | Start the API |
| `server/` | `npm run seed` | Reset and populate the database with demo data |
| `client/` | `npm run dev` | Start the Vite development server |
| `client/` | `npm run build` | Create the production frontend build |
| `client/` | `npm run preview` | Preview the production build locally |
| `client/` | `npm run lint` | Run Oxlint |

## API route groups

The backend exposes these route groups:

| Route | Purpose |
|---|---|
| `GET /` | API health check |
| `/api/auth` | Registration and login |
| `/api/tasks` | Task operations and task activity |
| `/api/notifications` | Authenticated notification operations |

Protected endpoints require a valid JWT in the `Authorization: Bearer <token>` header.

## Deployment configuration

The production frontend is configured with the backend base URL through the Render environment variable:

```text
VITE_API_URL=https://taskflow-backend-ob7d.onrender.com
```

The backend uses `MONGODB_URI`, `JWT_SECRET`, `PORT`, and `CLIENT_URL` as environment variables. Configure production values in the hosting provider's environment settings; do not commit production secrets to Git.

## Security notes

- Passwords are hashed with bcryptjs.
- Protected API routes verify JWTs.
- Helmet adds HTTP security headers.
- CORS allows the configured frontend origin and the local development origin.
- Keep real environment files and credentials out of the repository.
- If a real secret was ever committed, replace it in the hosting environment and update any local deployments that use it.

## Technical decisions

See [DECISIONS.md](./DECISIONS.md) for the rationale behind the application architecture and implementation choices.
