
# TaskFlow

TaskFlow is a full-stack task management application built with React, Node.js, Express, and MongoDB. It provides a Kanban-style workspace for organizing tasks, tracking progress, and managing task-related notifications.

## Features

- **Authentication:** User registration and login with JWT-based authentication.
- **Kanban Board:** Organize tasks across To Do, In Progress, and Done columns.
- **Task Management:** Create, edit, delete, and move tasks.
- **Drag and Drop:** Move and reorder tasks between columns.
- **Priority Management:** Organize tasks by High, Medium, and Low priority.
- **Tags:** Categorize tasks using custom tags.
- **Search:** Search tasks using regular text and wildcard patterns.
- **Filtering:** Filter tasks by priority and column.
- **Notifications:** Receive and manage persistent task activity notifications.
- **Theme:** Switch between light and dark themes.
- **Responsive Interface:** Use the application across different screen sizes.

## Tech Stack

### Frontend
- React 19
- Vite
- JavaScript
- CSS
- Lucide React
- Zustand

### Backend
- Node.js
- Express 5
- MongoDB
- Mongoose
- JSON Web Tokens
- bcryptjs
- Zod
- Helmet
- Morgan
- CORS

## Project Structure

```text
taskflow/
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── Auth.jsx
│   │   ├── Auth.css
│   │   ├── NotificationBell.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
│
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
│
├── .env.example
├── DECISIONS.md
└── package.json
```

## Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB (local installation or MongoDB Atlas)
- Git

## Installation

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd taskflow
```

### 2. Install dependencies

Install root dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd server
npm install
cd ..
```

Install frontend dependencies:

```bash
cd client
npm install
cd ..
```

### 3. Configure environment variables

Copy `.env.example` to `server/.env`.

On Windows PowerShell:

```powershell
Copy-Item .env.example server/.env
```

Update the values in `server/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=replace_with_a_long_random_secret
PORT=5000
CLIENT_URL=http://localhost:5173
```

Use a strong, private JWT secret. Never commit your actual `.env` file.

### 4. Start MongoDB

Make sure your MongoDB service is running or that your MongoDB Atlas connection string is configured correctly.

### 5. Seed the database

From the project root:

```bash
npm run seed
```

**Warning:** The seed script deletes existing application data before inserting demo data. Do not run it against a database containing data you need to preserve.

The seed script creates:

- One demo user
- Nine sample tasks
- Three tasks in each Kanban column
- Different priorities and tags
- One main board

Demo login:

| Field | Value |
|---|---|
| Email | demo@taskflow.com |
| Password | Demo@12345 |

### 6. Start the backend

Open a terminal in the project root:

```bash
npm run dev:server
```

The backend runs at:

```text
import.meta.env.VITE_API_URL
```

API health check:

```text
import.meta.env.VITE_API_URL
```

### 7. Start the frontend

Open another terminal in the project root:

```bash
npm run dev:client
```

Open the Vite development URL:

```text
http://localhost:5173
```

## Available Scripts

Run these commands from the project root.

| Command | Description |
|---|---|
| `npm run seed` | Reset and populate the database with demo data |
| `npm run dev:server` | Start the backend in development mode |
| `npm run start:server` | Start the backend in production mode |
| `npm run dev:client` | Start the frontend development server |
| `npm run build` | Build the frontend for production |
| `npm run lint` | Run frontend lint checks |

## API Overview

The backend exposes the following API route groups:

| Endpoint | Purpose |
|---|---|
| `/` | API health check |
| `/api/auth` | Authentication |
| `/api/tasks` | Task management |
| `/api/notifications` | Notification management |

Protected routes require a valid JWT authentication token.

## Development Notes

- The frontend uses Vite for local development.
- The backend connects to MongoDB through Mongoose.
- Authentication uses JWT tokens.
- Passwords are hashed using bcryptjs.
- Helmet provides HTTP security headers.
- Morgan provides HTTP request logging.
- CORS is configured through the `CLIENT_URL` environment variable.

## Future Improvements

- Automated backend and frontend tests.
- Improved deployment configuration.
- More advanced collaboration features.
- Additional dashboard analytics.

## License

This project is developed for educational and portfolio purposes.
