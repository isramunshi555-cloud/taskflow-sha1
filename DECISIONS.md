# TaskFlow — Technical Decisions

This document records the main implementation choices visible in the current TaskFlow repository.

## 1. Separate frontend and backend

**Decision:** Keep the React/Vite client in `client/` and the Express API in `server/`.

**Reasoning:**
- The browser application and API can be developed and deployed independently.
- Each side has its own dependencies and scripts.
- The API can serve more than one client in the future.

## 2. React and Vite

**Decision:** Use React 19 with Vite for the browser interface.

**Reasoning:**
- React supports reusable interactive UI components.
- Vite provides the development server and production build.
- Tailwind CSS 4, project CSS, and Lucide React are used for styling and interface icons.

## 3. Express API

**Decision:** Use Node.js and Express 5 for the backend.

**Reasoning:**
- A REST API separates data operations from presentation.
- Middleware provides a central place for authentication, security headers, CORS, and request logging.
- Route and controller modules keep API responsibilities organized.

## 4. MongoDB and Mongoose

**Decision:** Use MongoDB with Mongoose models for persistent application data.

**Reasoning:**
- Mongoose schemas provide structured models and validation.
- MongoDB stores user and task data, along with board, activity, and notification records.
- User-scoped queries help keep account data separate.

## 5. JWT authentication and password hashing

**Decision:** Authenticate API requests with JSON Web Tokens and hash passwords with bcryptjs.

**Reasoning:**
- Protected routes verify bearer tokens before allowing access.
- Passwords are stored as hashes rather than plaintext.
- The signing secret is supplied through the backend environment.

## 6. Kanban workflow and ordering

**Decision:** Organize tasks into To Do, In Progress, and Done columns, with explicit ordering information.

**Reasoning:**
- The three-column workflow makes task progress easy to understand.
- Explicit order indices support drag-and-drop and reordering.
- The backend coordinates task movement and ordering updates.

## 7. Notifications

**Decision:** Provide an in-app notification panel and notification API/model support.

**Current implementation detail:**
- The displayed frontend notification list is stored in browser `localStorage`, scoped using the signed-in account token.
- The backend also exposes authenticated notification endpoints backed by a MongoDB model.
- The current notification panel does not load or update its displayed list through those backend endpoints. Consequently, its browser-local notifications are not automatically synchronized across browsers or devices.

This distinction is documented so that the behavior is clear to maintainers and evaluators.

## 8. Search and filtering

**Decision:** Provide task search and filters for priority and board column.

**Reasoning:**
- Search helps users locate tasks.
- Filters reduce the visible task list to relevant priorities or workflow states.
- Wildcard matching supports flexible searches.

## 9. Environment-based configuration

**Decision:** Keep runtime configuration in environment variables.

**Reasoning:**
- MongoDB connection strings and JWT signing secrets must not be hardcoded.
- The frontend API base URL is configured with the Vite variable `VITE_API_URL`.
- Vite variables are public in the built browser bundle; they must never contain secrets.
- Example files document required keys without containing production credentials.

## 10. Database seed script

**Decision:** Provide a backend seed script for a repeatable demo dataset.

**Reasoning:**
- A demo account and sample tasks make it easier to explore the application.
- Sample tasks demonstrate the three workflow columns and different priorities/tags.

**Safety note:** The current seed script deletes existing application records before inserting demo data. It must only be run against a disposable database.

## 11. Security middleware

**Decision:** Use Helmet, CORS, JWT verification, and bcryptjs.

**Reasoning:**
- Helmet adds common HTTP security headers.
- CORS restricts browser origins to configured values.
- JWT verification protects authenticated routes.
- bcryptjs hashes user passwords.

## 12. Independent deployment

**Decision:** Deploy the frontend and backend as separate services.

**Reasoning:**
- The frontend receives the backend base URL through `VITE_API_URL`.
- The backend receives its MongoDB URI, JWT secret, port, and allowed frontend origin through server environment variables.
- This allows deployment configuration to differ from local development without changing source code.
