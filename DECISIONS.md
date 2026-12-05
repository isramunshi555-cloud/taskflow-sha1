
# TaskFlow — Technical Decisions

This document records the main technical decisions made during the development of TaskFlow and the reasoning behind them.

## 1. React with Vite

**Decision:** Use React with Vite for the frontend.

**Reasoning:**
- Component-based architecture makes the interface easier to maintain.
- Vite provides a fast development server and production build process.
- React supports reusable components and interactive user interfaces.

## 2. Node.js and Express

**Decision:** Use Node.js with Express for the backend API.

**Reasoning:**
- JavaScript can be used across the frontend and backend.
- Express provides a straightforward REST API structure.
- Middleware makes authentication, security, and error handling easier to organize.

## 3. MongoDB with Mongoose

**Decision:** Use MongoDB as the database and Mongoose for data modeling.

**Reasoning:**
- Task data contains flexible fields such as descriptions, tags, priorities, and ordering information.
- Mongoose provides schema validation and structured database operations.
- MongoDB supports storing user-specific application data.

## 4. JWT Authentication

**Decision:** Use JSON Web Tokens for authentication.

**Reasoning:**
- JWT supports stateless authentication.
- Protected API endpoints can verify user identity.
- It allows authenticated users to access their own application data.

Passwords are hashed using bcryptjs rather than stored as plain text.

## 5. Three-Column Kanban Board

**Decision:** Organize tasks into three columns:
- To Do
- In Progress
- Done

**Reasoning:**
- The workflow is simple and familiar.
- Users can understand task progress at a glance.
- Drag-and-drop interactions make task organization more intuitive.

## 6. Task Ordering

**Decision:** Store task ordering information using an order index.

**Reasoning:**
- Tasks need a predictable order within the board.
- Explicit ordering supports drag-and-drop and manual task reordering.
- It avoids relying only on database retrieval order.

## 7. Server-Side Notifications

**Decision:** Store notifications in MongoDB and expose notification API endpoints.

**Reasoning:**
- Notifications should persist after page refreshes.
- Server-side storage allows notifications to be associated with users.
- Read status and notification management can be handled through API operations.

## 8. Search and Filtering

**Decision:** Provide task search and filters for priority and board column.

**Reasoning:**
- Search reduces the effort required to locate tasks.
- Filters help users focus on relevant work.
- Wildcard search supports more flexible matching.

## 9. Environment Variables

**Decision:** Store configuration values in environment variables.

**Reasoning:**
- Database credentials and JWT secrets should not be hardcoded.
- Different environments can use different configuration values.
- `.env.example` documents the required configuration without exposing real secrets.

## 10. Database Seeding

**Decision:** Provide a dedicated seed script through `npm run seed`.

**Reasoning:**
- A consistent demo environment makes evaluation easier.
- Sample tasks demonstrate all three workflow columns.
- Different priorities and tags demonstrate task organization.

**Important:** The seed script resets application collections before inserting sample data. It should only be used with a database that can safely be reset.

## 11. Security Middleware

**Decision:** Use Helmet, CORS, JWT authentication, and password hashing.

**Reasoning:**
- Helmet adds standard HTTP security headers.
- CORS restricts browser access to the configured frontend origin.
- JWT protects authenticated API operations.
- bcryptjs protects stored user passwords.

## 12. Development Tooling

**Decision:** Use npm scripts to manage frontend, backend, database seeding, builds, and linting.

**Reasoning:**
- Standardized commands make development easier.
- Separate frontend and backend processes simplify debugging.
- A root-level command interface makes project setup more convenient.

---

## Summary

TaskFlow uses a separated React frontend and Express backend, with MongoDB for persistent storage. The architecture prioritizes maintainability, straightforward task management, authenticated access, and a consistent development workflow.
