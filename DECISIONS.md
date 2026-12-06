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

## 13. Atomic task ordering and concurrent moves

**Decision:** Treat task movement and ordering as a backend-owned data operation rather than relying only on the order of cards currently rendered in the browser.

**Reasoning:**
- A drag-and-drop action can affect more than one task: the moved task changes position and other tasks in the affected ordering range may need new order values.
- Persisting the related ordering changes atomically prevents partially applied reorder operations.
- MongoDB transactions provide all-or-nothing persistence for multi-document ordering updates.
- Coordinating ordering updates for the same user's board helps prevent overlapping requests from applying incompatible positions.
- The client must handle rapid interactions and failed requests without leaving duplicate cards or a permanently incorrect visual order.

**Implemented behavior:**
- The `Board` model stores one board document per user, with a monotonically increasing `revision`.
- `GET /api/tasks` returns the user's tasks and the current board revision.
- A move request must include the revision it was based on. The controller rejects missing or stale revisions with HTTP 409 rather than applying an outdated position.
- The move controller reads the task and both affected column orderings in a MongoDB session, writes the complete ordering with `bulkWrite`, and increments the user's board revision inside the same transaction.
- The transaction is all-or-nothing. Concurrent moves for the same user contend on the same board revision document; a losing stale request is rejected and must reload before retrying.
- Activity logging occurs after the ordering transaction commits and is best-effort; it is not part of the atomic ordering guarantee.

**Operational requirement:** MongoDB transactions require a replica set or a compatible sharded cluster. A standalone MongoDB instance is insufficient for this workflow.

## 14. Frontend state and failed operations

**Decision:** Keep the Kanban interface responsive while ensuring that the displayed state can recover when a task operation fails.

**Reasoning:**
- Drag-and-drop applies an immediate optimistic visual update.
- Move requests are serialized in a client-side promise queue and each request uses the latest known board revision, avoiding overlapping stale move submissions from this client.
- The client does not restore a captured pre-move snapshot after a failed request. It reloads the server's authoritative board instead, because earlier queued moves may already have committed.
- A monotonically increasing client move identifier prevents an older move response from replacing the UI state produced by a newer interaction.
- Board snapshots carry revisions. The client updates its known revision whenever it loads the board after initial load, task creation, task editing/movement, deletion, or move reconciliation.
- A monotonically increasing load request identifier prevents an older overlapping initial board load from publishing after a newer load.
- A server-side HTTP 409 indicates that another tab, browser, or client changed the board after this client's revision. The client reconciles from the server rather than silently overwriting the newer ordering. The rejected drag is not automatically replayed; the user can retry against the refreshed board.
- The move queue serializes requests within the current browser application instance. It does not coordinate separate tabs or devices; the server-side board revision check is the cross-client concurrency guard.
- The queue continues after an individual failure so one rejected move does not permanently block subsequent actions.
- Task ordering and the board revision are committed together. Activity logging is performed after the transaction commits, so activity history is not part of the atomic ordering transaction.

## 15. Separate Render services

**Decision:** Deploy the frontend and backend independently on Render.

**Reasoning:**
- The client is built and published from the `client/` directory.
- The API runs from the `server/` directory.
- The frontend receives the API base URL through `VITE_API_URL`.
- The backend receives its database URI, JWT secret, port, and allowed frontend origin through environment variables.
- Independent services make it possible to deploy frontend changes without rebuilding the API, and vice versa.

## 16. Documentation reflects implemented behavior

**Decision:** Document the current implementation and distinguish available backend capabilities from features actually consumed by the frontend.

**Reasoning:**
- The backend has notification routes and a MongoDB notification model, while the current notification panel's displayed list is browser-local.
- Documenting that distinction avoids implying cross-device notification synchronization that the current panel does not provide.
- Setup instructions call out the MongoDB replica-set requirement because it is necessary for transactional ordering.
- The seed script's destructive behavior is explicitly documented so it is not accidentally run against valuable or production data.

