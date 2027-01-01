# Asterion Nexus

Asterion Nexus is a coursework implementation of the Asterion Nexus case study and its component-based mobile web application design. The implementation uses a React and TypeScript client with a Laravel REST API.

This repository implements the practical workflows defined by Coursework 1 / Assignment 1, rather than being an enterprise-scale platform.

## Assignment 1 model mapping

The Asterion Nexus case study models four main functional areas. The application provides implementations for all four areas.

| Coursework 1 / Assignment 1 area | Implemented workflow |
|---|---|
| Security and Audit | Sanctum authentication, role and permission checks, project-context restrictions, audit events, audit-chain verification and evidence export |
| Specialist Allocation | Specialist requests, suitable specialist selection, reservation creation, certification/availability checks, booking conflicts and cancellation |
| Knowledge Management | Resource discovery, document upload, revisions, independent review decisions, review conflicts, steward resolution and contribution withdrawal |
| Field Inspection and Offline Support | Inspection drafts, on-device finding/evidence storage, client signature capture, conflict-safe synchronization and signed-record protection |

The implementation also represents the cross-cutting contextual access requirement: an authenticated user is not automatically authorized to access every project, resource or inspection.

## Functional demonstrations

### 1. Security and contextual access

- Users register and sign in.
- The API is protected with Laravel Sanctum.
- Spatie roles and permissions restrict administrative and workflow actions.
- Project membership limits access to assigned projects.
- Security-sensitive actions are written to the audit log.
- Audit entries are linked into a hash chain so that changes can be detected.
- Project managers and administrators can review audit evidence.

Relevant implementation:

- API routes: `asterion_backend/routes/api.php`
- Authentication controller: `asterion_backend/app/Http/Controllers/Api/AuthController.php`
- Permission catalog: `asterion_backend/app/Support/PermissionCatalog.php`
- Audit model and service: `asterion_backend/app/Models/AuditLog.php` and `asterion_backend/app/Services/`
- Audit UI: `asterion_frontend/src/page/audit-log/audit-log.tsx`

### 2. Specialist allocation

- An authorized user creates a specialist assistance request.
- The system lists suitable specialists for the request.
- Reservations record start and end times.
- Certification, client acceptance and availability rules are considered.
- Competing reservations are detected.
- The review queue supports allocation review.
- Confirmed reservations can be cancelled while they are still future reservations.

Relevant implementation:

- Specialist request controller: `asterion_backend/app/Http/Controllers/Api/SpecialistRequestController.php`
- Reservation controller: `asterion_backend/app/Http/Controllers/Api/ReservationController.php`
- Specialist UI: `asterion_frontend/src/page/special-request/`
- Reservation UI: `asterion_frontend/src/page/reservations/reservations.tsx`
- Review UI: `asterion_frontend/src/page/review-queue/review-queue.tsx`

### 3. Knowledge management

- Users discover knowledge resources associated with their permitted projects.
- Authors upload an initial document and submit revisions.
- Reviewers record independent review decisions.
- Independent conflicting decisions are retained for resolution.
- Knowledge stewards resolve review conflicts.
- A partner contribution can be withdrawn without deleting its historical audit trail.

Relevant implementation:

- Knowledge controller: `asterion_backend/app/Http/Controllers/Api/KnowledgeResourceController.php`
- Knowledge UI: `asterion_frontend/src/page/knowledge-library/knowledge-library.tsx`
- Document and contribution models: `asterion_backend/app/Models/DocumentVersion.php` and `asterion_backend/app/Models/Contribution.php`

### 4. Field inspection and offline support

- Inspection drafts can be created for an authorized project.
- Draft data and selected evidence are retained in browser IndexedDB.
- Site teams can record findings while offline.
- Client sign-off is captured on the device.
- Stable client identifiers make repeated synchronization attempts idempotent.
- Server and submitted inspection snapshots are retained when a sync conflict occurs.
- A signed original remains unchanged and corrections are linked as separate records.

Relevant implementation:

- Inspection controller: `asterion_backend/app/Http/Controllers/Api/InspectionController.php`
- Offline inspection UI: `asterion_frontend/src/page/inspections/`
- IndexedDB storage: `asterion_frontend/src/page/inspections/inspectionStore.ts`
- Offline app shell: `asterion_frontend/public/sw.js`
- Inspection UI: `asterion_frontend/src/page/inspections/inspections.tsx`

## Architecture

```text
React / TypeScript client
        |
        | HTTP + Bearer token / REST API
        v
Laravel 12 API
        |
        | Eloquent
        v
SQLite in local development / configured SQL database in deployment
```

The frontend is a Vite application. The backend provides versioned API endpoints under `/api/v1` and uses Laravel Sanctum personal access tokens. Project membership and role/permission middleware provide access control around the modeled workflows.

## Technology choices

- **React 19 and TypeScript:** component-based client UI.
- **Vite:** frontend development and production builds.
- **TanStack React Query:** server state loading and invalidation.
- **React Router:** protected application routes.
- **Laravel 12:** REST API, validation and domain persistence.
- **Laravel Sanctum:** API authentication.
- **Spatie Laravel Permission:** roles and permissions.
- **Pest:** backend feature and unit tests.
- **IndexedDB and a service worker:** browser-side offline inspection and app-shell support.
- **Docker:** deployment packaging for the Laravel application and assets.

## Local setup

### Requirements

- PHP 8.2 or newer
- Composer
- Node.js 20 or newer
- npm

### 1. Start the backend

```powershell
cd asterion_backend
composer install
Copy-Item .env.example .env
php artisan key:generate
New-Item database/database.sqlite -ItemType File -Force
php artisan migrate
php artisan db:seed --class=RoleSeeder
php artisan serve --host=127.0.0.1 --port=8000
```

The backend API will run at `http://127.0.0.1:8000`.

If a demonstration account is required, register it through the application or create one using the project seed/factory workflow.

### Demo login accounts

Unless `DEMO_PASSWORD` or `ADMIN_PASSWORD` is configured, the seeded password is **`password123`**.

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@asterion.local` | `password123` |
| Project Manager | `manager@asterion.local` | `password123` |
| Engineer | `engineer@asterion.local` | `password123` |
| Knowledge Steward | `steward@asterion.local` | `password123` |
| Knowledge Reviewer | `reviewer@asterion.local` | `password123` |

### 2. Start the frontend

In a second terminal:

```powershell
cd asterion_frontend
npm install
npm run dev
```

The frontend is configured for `http://localhost:3000`. Development API requests under `/api` are proxied to `http://127.0.0.1:8000`.

For a production frontend build, set `VITE_API_URL` to the backend origin (for example, `https://asterion-nexus-1.onrender.com`). This variable is embedded at build time; add it to the frontend host's environment variables and redeploy after changing it. The local `.env` file is intentionally ignored by Git, so it will not configure a hosted build.

## Database setup

The migrations create the Asterion data model, including:

- users and personal access tokens
- roles and permissions
- projects and project memberships
- specialist requests and reservations
- certifications
- knowledge resources and document versions
- contributions and review decisions
- inspections, findings, evidence and signatures
- corrections and synchronization conflicts
- tamper-evident audit-log records

For a fresh local database:

```powershell
cd asterion_backend
php artisan migrate:fresh
php artisan db:seed --class=RoleSeeder
```

Use `migrate:fresh` only for development; it deletes existing local database data.

## Running tests

### Backend

```powershell
cd asterion_backend
php artisan test
```

Current verification: **38 tests pass with 117 assertions**.

The test suite includes:

- authentication
- project membership and permissions
- audit visibility and tamper detection
- knowledge review conflicts and withdrawals
- signed inspection immutability
- inspection synchronization protection

### Frontend

```powershell
cd asterion_frontend
npm run build
npm run lint
```

The production build should pass. ESLint currently reports some React hook and fast-refresh issues that should be resolved before final submission.

## Docker deployment

The backend Docker image packages Composer dependencies and frontend assets, runs migrations, seeds the Asterion roles/demo users/projects/specialists, and starts Laravel. Seeding uses `updateOrCreate` and role synchronization, so restarting the container does not create duplicate seeded records.

The default demo password is `password123`. Configure `DEMO_PASSWORD` to change it. To use a custom administrator, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`; the custom account is assigned the `admin` role instead of creating the default `admin@asterion.local` account.

Build from the repository root:

```powershell
docker build -t asterion-nexus ./asterion_backend
docker run --rm -p 10000:10000 asterion-nexus
```

Configure the deployment database and application variables through environment variables. Do not commit secrets or real credentials.

For the Vercel frontend, set the Production environment variable `VITE_API_URL` to the backend service's public origin, without an `/api` suffix. The frontend calls API routes such as `/api/v1/login` on that origin. Redeploy the frontend after setting or changing the variable because Vite embeds it during the build. The backend currently permits cross-origin requests; if the frontend domain changes, verify browser CORS behavior after deployment.

## Assumptions and boundaries

- External HR, project membership and client authorization services are represented through the application database and role/project authorization logic.
- The mobile experience is a responsive browser application with offline app-shell support; it is not a native Android or iOS application.
- IndexedDB provides a browser-local offline inspection copy. It is not a replacement for server backup.
- The project demonstrates a selected component-based Coursework 1 scope. The report should describe assumptions, modeled interfaces and component responsibilities.
- Production deployment URLs must be rechecked and demonstrated independently of this repository documentation.

## Tutor demonstration order

1. Register or sign in and show role-based navigation.
2. Add or view project members.
3. Create a specialist request and reserve a suitable specialist.
4. Open the reservation review queue and cancel or review the reservation.
5. Upload a knowledge resource and submit a revision.
6. Record conflicting reviews and show steward conflict resolution.
7. Create an inspection, add findings/evidence and capture a signature.
8. Disconnect the browser and show that the inspection draft remains available.
9. Reconnect and synchronize the record.
10. Open the audit log and verify the audit chain.
