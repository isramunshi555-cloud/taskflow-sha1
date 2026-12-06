# TaskFlow — Technical Decisions

This document records the architectural decisions, implementation choices, limitations, and future scalability considerations for TaskFlow. It distinguishes existing repository behavior from proposed improvements so that the documentation accurately represents the application.

## 1. Frontend and Backend Separation

**Decision:** Maintain separate frontend and backend applications in the `client/` and `server/` directories.

**Reasoning:**
- The frontend and backend can be developed, tested, and deployed independently.
- Each application maintains its own dependencies and configuration.
- The REST API can support additional clients in the future without requiring changes to the frontend architecture.
- Separating presentation from business logic makes the codebase easier to maintain.

## 2. React and Vite

**Decision:** Use React 19 with Vite for the frontend.

**Reasoning:**
- React supports reusable components and interactive user interfaces.
- Vite provides a fast development environment and production build process.
- Tailwind CSS 4 and project-specific CSS support interface styling.
- Lucide React provides consistent interface icons.

## 3. Express API

**Decision:** Use Node.js and Express 5 to implement the backend REST API.

**Reasoning:**
- REST endpoints separate data operations from frontend presentation.
- Middleware centralizes authentication, security headers, CORS, and request handling.
- Routes and controllers separate endpoint definitions from business logic.
- The API can evolve independently of the frontend.

## 4. MongoDB and Mongoose

**Decision:** Use MongoDB with Mongoose for persistent application data.

**Reasoning:**
- Mongoose schemas provide document structure and validation.
- MongoDB stores user and task data, along with board, activity, and notification records.
- User-scoped queries help isolate data belonging to different accounts.
- The document model supports evolving task attributes without requiring a rigid relational schema.

## 5. Authentication and Password Security

**Decision:** Use JSON Web Tokens (JWT) for authenticated API requests and bcryptjs for password hashing.

**Reasoning:**
- Protected routes verify bearer tokens before allowing access to restricted operations.
- Passwords are stored as hashes rather than plaintext.
- The JWT signing secret is supplied through backend environment configuration.
- User identity from the verified authentication context is used to scope protected data operations.

## 6. Kanban Workflow and Task Ordering

**Decision:** Organize tasks into three workflow columns: To Do, In Progress, and Done. Store ordering information so that tasks can be repositioned within and between columns.

**Reasoning:**
- The three-column workflow makes task progress easy to understand.
- Explicit ordering information supports drag-and-drop interactions.
- The backend handles persisted task movement and ordering updates.
- The frontend provides immediate visual feedback while the server remains authoritative for saved data.

## 7. Notification Architecture

**Decision:** Retain the frontend notification panel and backend notification infrastructure, while documenting their current integration limitations.

**Current implementation:**
- The displayed frontend notification list is stored in browser `localStorage`, scoped using the signed-in account token.
- The backend exposes authenticated notification endpoints backed by a MongoDB model.
- The current notification panel does not load or update its displayed list through those backend endpoints.

**Limitation:**

Browser-local notifications are not automatically synchronized between browsers or devices. Backend notification infrastructure does not, by itself, establish that the current frontend panel provides cross-device synchronization.

## 8. Search and Filtering

**Decision:** Provide task search and filtering by priority and workflow column.

**Reasoning:**
- Search helps users locate tasks without manually reviewing the entire board.
- Priority and column filters reduce the visible task list to relevant records.
- Flexible matching supports more convenient task discovery.

**Limitation:** The current frontend filtering approach operates on the task data available to the client. If task retrieval becomes paginated, search and filtering behavior will need to account for records that have not yet been loaded.

## 9. Environment-Based Configuration

**Decision:** Store environment-specific configuration in environment variables.

**Reasoning:**
- Database connection strings and JWT signing secrets must not be hardcoded.
- The frontend API base URL is configured through `VITE_API_URL`.
- Vite environment variables are exposed in the built browser application and must never contain private credentials.
- Example environment files document required configuration without exposing production secrets.

## 10. Database Seed Script

**Decision:** Provide a backend seed script to create a repeatable demonstration dataset.

**Reasoning:**
- A demo account and sample tasks make it easier to evaluate the application.
- Sample records demonstrate the workflow columns and different task priorities and tags.
- A repeatable dataset simplifies local development and demonstrations.

**Safety limitation:** The current seed script deletes existing application records before inserting demonstration data. It must only be run against a disposable database, never against a production database containing valuable records.

## 11. Security Middleware

**Decision:** Use Helmet, CORS configuration, JWT verification, and bcryptjs as part of the application's security architecture.

**Reasoning:**
- Helmet adds commonly used HTTP security headers.
- CORS restricts browser access to configured origins.
- JWT verification protects authenticated routes.
- bcryptjs hashes passwords before storage.

These controls provide useful baseline protection, but they do not replace authorization checks, input validation, secure deployment configuration, or ongoing security testing.

## 12. State Architecture and Library Selection

**Decision:** Use React's built-in state-management capabilities, primarily `useState`, `useEffect`, and `useRef`, rather than introducing a separate state-management library.

**Current implementation:**
- Task and interface state are managed using React hooks.
- State includes tasks, loading and saving indicators, errors, notifications, search and filters, menus, forms, drag interactions, and theme preferences.
- Functional state updates are used where appropriate.
- Authentication state is maintained in the frontend application.

### Alternatives considered

**Zustand**

Zustand provides a lightweight centralized store with relatively little setup. It would make shared state easier to access across components and could reduce prop drilling.

However, introducing it would add another dependency and migration effort. The current application does not yet demonstrate a requirement that justifies that additional architecture.

**Redux Toolkit**

Redux Toolkit provides a structured approach to shared state, reducers, actions, middleware, and predictable state transitions. It can be valuable for large applications with complex state dependencies and extensive debugging requirements.

For TaskFlow's current scope, its additional structure and setup would create unnecessary complexity compared with React's existing hooks.

**React Context**

Context can share values such as authentication or theme state across component trees without passing props through every intermediate component.

However, Context alone does not provide all the organizational and update-management features of a dedicated state store. Frequently changing shared values can also cause unnecessary component updates if the context architecture is not carefully designed.

### Why React state was selected

React's built-in hooks are sufficient for the current application size and interaction requirements. They avoid an additional dependency and keep state close to the components that use it.

The decision is based on the actual implementation rather than claiming that Zustand or Redux Toolkit is already being used.

### Architectural limitations

- State distributed across components can become harder to maintain as the application grows.
- A large application component can accumulate unrelated state and responsibilities.
- Passing shared values through multiple component levels can create prop-drilling problems.
- There is no dedicated centralized store for coordinating complex cross-component state.
- Asynchronous operations require careful handling to avoid stale responses overwriting newer state.
- React hooks alone do not guarantee consistency between simultaneous server requests.

**Future direction:** Extract related behavior into custom hooks and smaller components as complexity increases. Consider Zustand if shared client state becomes difficult to coordinate. Consider Redux Toolkit if the application develops substantially more complex state transitions, middleware requirements, or debugging needs.

## 13. Task Movement, Race Conditions, and Concurrency

**Decision:** Treat the backend as the authority for persisted task positions and column assignments. The frontend provides optimistic visual updates, but persisted ordering must be confirmed by the server.

### Current implementation

**Frontend behavior:**
1. The frontend saves the previous task state.
2. It calculates an optimistic task arrangement.
3. It updates the interface immediately using React state.
4. It sends a PATCH request containing the task ID, destination column, and destination index.
5. After the move request succeeds, it retrieves the task list again and updates the interface from the response data.

**Backend behavior:**
1. The controller validates the task ID, destination column, and destination index.
2. It retrieves the task using both its ID and the authenticated user's ID.
3. It loads the source and destination column tasks.
4. It recalculates the affected ordering.
5. It uses MongoDB `bulkWrite` operations to update ordering indices and the moved task's column.
6. It retrieves the updated task and records activity for cross-column moves.

### Five rapid moves over a high-latency 3G connection

If five cards are moved within one second, network latency can cause the requests to reach or finish on the server in a different order from the user's drag actions.

Several problems are possible:

- Two requests may calculate ordering from overlapping or outdated task data.
- A later request may overwrite ordering produced by an earlier request.
- Responses may arrive in a different order from the original requests.
- A frontend refresh may display an intermediate result if another operation is still running.
- A failed request may leave the optimistic interface inconsistent until it is reconciled.

### Current protection and limitations

The existing implementation provides:
- Immediate optimistic frontend updates.
- Authenticated, user-scoped task retrieval and movement.
- Backend-side ordering recalculation.
- Bulk updates for affected task records.
- A task refresh after a successful move.

However, the current `moveTask` controller does not demonstrate:
- A MongoDB transaction wrapping the related ordering writes.
- A board revision or equivalent optimistic concurrency check.
- A board-level lock or request coordination mechanism.
- A frontend request queue that guarantees sequential processing of rapid moves.
- Complete protection against stale asynchronous responses.

Consequently, the current implementation should not be described as guaranteeing atomic multi-document ordering or complete protection against concurrent moves.

### Proposed improvements

**1. Transactional persistence**

Wrap related ordering changes in a MongoDB transaction so that a failed operation cannot leave only part of the ordering update committed.

MongoDB transactions require a replica set or a compatible sharded cluster; a standalone MongoDB instance is insufficient.

**2. Concurrency control**

Introduce a board revision or equivalent concurrency-control mechanism. Each operation should verify that it is based on the expected board state. Conflicting or stale requests should be rejected or retried against the latest state.

**3. Request coordination**

Coordinate conflicting operations on the same board or column. A frontend queue can preserve the order of local user actions, while backend concurrency control protects against edits from other users and browser sessions.

**4. Frontend reconciliation**

Track pending operations, prevent stale responses from replacing newer state, and reload authoritative task data after conflicts or unrecoverable failures.

**5. Failure recovery**

If a move fails, restore or reload a consistent server state rather than leaving an uncommitted optimistic change displayed as permanent.

These improvements describe the required direction for stronger concurrency guarantees; they must not be represented as completed until they are implemented and verified.

## 14. Frontend State Recovery and Failed Operations

**Decision:** Keep task interactions responsive while treating persisted server data as authoritative.

**Reasoning:**
- Optimistic updates make drag-and-drop interactions feel immediate.
- The server determines the persisted task state.
- Failed requests require state recovery so that the interface does not permanently display uncommitted changes.
- Asynchronous operations must be coordinated to prevent stale responses from overwriting newer interactions.

**Limitation:** The existing optimistic-update and refresh approach does not, by itself, guarantee correct recovery from every overlapping request or network failure. Stronger request coordination and concurrency checks are required for that guarantee.

## 15. AI-Assisted Development and Debugging Retrospective

**Decision:** Treat AI-generated code as a proposal that must be reviewed and tested, rather than assuming generated code is correct.

### Real debugging incident

During interface development, AI-generated code introduced an unnecessary three-dot menu and incorrect CSS/layout behavior.

During testing, a form was clipped and displayed correctly only when the related task appeared at the first or last position. The layout therefore behaved differently depending on the task's position.

### How the problem was identified

The issue became apparent during manual interface testing. Comparing the same form at different task positions revealed that the problem was position-dependent rather than a general rendering failure.

### Root cause

The generated implementation contained unnecessary interface complexity and incorrect layout styling. The resulting CSS did not allow the form to behave consistently in different positions.

### Resolution

- Removed the unnecessary three-dot menu.
- Corrected the CSS and layout behavior.
- Tested the form in different task positions to verify consistent display.

### Lessons learned

- AI-generated code can introduce unnecessary components and incorrect assumptions about the existing interface.
- A successful build does not prove that a UI behaves correctly.
- Position-dependent bugs require testing with different data arrangements.
- Generated code should be checked against the actual project structure and requirements.
- Manual testing and debugging remain necessary even when AI accelerates development.

The incident demonstrates why AI assistance should support engineering judgment rather than replace code review and verification.

## 16. High-Scale Failure Analysis

**Scenario:** TaskFlow grows to 50,000 active tasks, with 100 team members making edits simultaneously.

**Decision:** The first major scaling concerns are database query volume, write amplification, and concurrent ordering updates. The frontend's ability to retrieve and render large task collections is another significant limitation.

### First likely bottleneck

The MongoDB workload is the first likely bottleneck, particularly when many users edit the same board.

The current implementation has two important scaling limitations:

- The task retrieval controller fetches all tasks belonging to a user and sorts them without pagination. Large task collections therefore increase database work, API response sizes, network transfer, and frontend memory usage.
- The task movement controller loads affected source and destination tasks, recalculates ordering, and performs bulk updates. Reordering large columns can generate substantial database reads and writes.

When multiple users move cards simultaneously, overlapping operations may also calculate ordering from outdated data.

The exact bottleneck depends on the distribution of tasks and editing activity. A heavily edited shared board is more likely to experience write contention than users editing completely separate boards.

### Why the current architecture would struggle

**1. Large task retrievals**

Retrieving every task increases database processing, network transfer, memory consumption, and frontend state updates.

**2. Write amplification**

A single movement can update multiple task records when ordering indices are recalculated.

**3. Concurrent writes**

Multiple editors modifying the same column can produce overlapping ordering operations and conflicting updates.

**4. Request overhead**

Refreshing the entire task collection after individual moves increases database reads and network traffic.

**5. Frontend rendering**

Rendering and filtering tens of thousands of cards in one interface can cause unnecessary React work and slow interactions.

### Proposed re-architecture

**1. Improve database access**

- Add and verify compound indexes for common user-scoped board and column queries, including ordering fields.
- Introduce cursor-based pagination or another suitable pagination strategy.
- Retrieve only the records required for the current board view.
- Use projections to avoid transferring unnecessary fields.
- Measure query performance with realistic datasets before selecting indexes.

**2. Improve task ordering**

- Avoid rewriting every task's order index for each movement.
- Consider fractional or rank-based ordering values so that most moves update only the moved task.
- Rebalance ordering values periodically when available gaps become too small.
- Use board revisions or equivalent concurrency control to detect stale updates.

**3. Protect concurrent operations**

- Execute related ordering changes inside MongoDB transactions.
- Coordinate conflicting writes at board level.
- Use revision checks to reject or retry operations based on outdated state.
- Preserve authenticated user and board authorization checks for every operation.

**4. Scale the backend**

- Run multiple stateless Express API instances behind a load balancer.
- Keep authentication and application configuration consistent across instances.
- Use database connection pooling and monitor connection limits.
- Move suitable non-critical operations, such as activity processing and notification delivery, to background jobs.
- Introduce caching for appropriate read-heavy data with explicit invalidation rules after updates.

**5. Improve frontend performance**

- Load tasks in pages or smaller board segments.
- Use list virtualization so that only visible cards are rendered.
- Avoid refreshing the entire board after every move when a reliable authoritative response is available.
- Coordinate optimistic updates and ignore stale responses.
- Reconcile the interface with the latest server state after conflicts or failed operations.

### Consistency and reliability

The backend must remain the source of truth for persisted task positions and column assignments.

Transactions protect related database updates from partial commits. Revision checks detect stale operations, while request coordination prevents conflicting ordering changes from silently overwriting one another.

The frontend can continue providing immediate optimistic feedback, but it must reconcile with authoritative server state after confirmed operations, conflicts, or failures.

### Conclusion

At 50,000 active tasks and 100 concurrent editors, the current all-task retrieval and ordering-update approach would become increasingly expensive.

The primary risks are database query volume, write amplification, concurrent ordering conflicts, and large frontend rendering workloads.

The proposed architecture addresses these risks through indexed and paginated queries, rank-based ordering, transactional updates, revision checks, horizontal API scaling, background processing, and frontend virtualization.

These are proposed scaling improvements, not claims that the mechanisms are already implemented in the current repository.

## 17. Deployment Architecture

**Decision:** Deploy the frontend and backend as independent Render services.

**Reasoning:**
- The frontend is built and published from the `client/` directory.
- The API runs from the `server/` directory.
- The frontend receives its backend base URL through `VITE_API_URL`.
- The backend receives its MongoDB URI, JWT secret, port, and allowed frontend origin through environment variables.
- Independent services allow frontend and backend changes to be deployed separately.

This arrangement keeps deployment configuration separate from application source code and supports independent maintenance of the two applications.

## 18. Documentation and Implementation Accuracy

**Decision:** Documentation must describe verified repository behavior and clearly distinguish implemented features from proposed improvements.

**Reasoning:**
- The backend has notification routes and a MongoDB notification model, while the current notification panel uses browser-local storage.
- The current task movement controller uses bulk writes but does not demonstrate transactional ordering updates or board-level concurrency coordination.
- The current frontend uses React hooks rather than Zustand or Redux Toolkit.
- The current task retrieval approach does not provide pagination in the inspected controller.
- The seed script deletes existing application records and therefore requires a disposable database.
- MongoDB transaction support must be configured before transactional ordering can be relied upon.

**Documentation standard:**

A feature must not be described as implemented merely because it is proposed, documented as a future improvement, or partially supported by another layer of the application.

Changes to implementation claims should be made only after reviewing the relevant source code and verifying the behavior.

This keeps TaskFlow's technical documentation consistent with the actual repository and provides a reliable foundation for future development.
