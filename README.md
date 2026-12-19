# BeaconOps

**A calmer incident response workspace for small engineering teams.** BeaconOps gives on-call responders one place to record incidents, assign an owner, communicate updates, and move each issue through resolution.

## Features

- Create, edit, and delete incidents with validated titles, services, owners, severity, and descriptions.
- Move an incident through Investigating, Identified, Monitoring, and Resolved.
- Search by incident, service, or owner; filter by status and severity.
- Live summary counts for active, critical, monitoring, and recently resolved incidents.
- Helpful empty, loading, offline, and validation states; responsive layout and keyboard-friendly forms.
- MongoDB persistence through Mongoose. A built-in MongoDB demo mode lets reviewers try the workflows without installing a database; demo data is temporary.

## Technology

- **MongoDB + Mongoose** for incident records, indexes, and persistence
- **Express + Node.js** for the REST API, input validation, security headers, and error handling
- **React + Vite** for the responsive single-page interface
- **Zod, Vitest, Supertest, and mongodb-memory-server** for request validation and API/database workflow checks

## Architecture

```mermaid
flowchart LR
  U[Responder] --> R[React dashboard]
  R -->|HTTP JSON| E[Express API]
  E --> Z[Zod validation]
  E --> M[Mongoose model]
  M --> D[(MongoDB)]
  T[Vitest + Supertest] --> E
  T -->|isolated test database| D
```

`src/` contains the React page and styles. `server/src/routes/` exposes the incident endpoints, `models/` defines the MongoDB document, `lib/validation.js` validates request bodies, and `middleware/errors.js` turns common failures into clear API responses.

## Quick start

### Try it with demo data

The first demo run downloads a MongoDB binary for the temporary test database. The demo database lives only while the API process is running.

```bash
npm install
npm run dev:demo
```

In a second terminal:

```bash
npm run dev:web
```

Open <http://localhost:5173>. The demo API listens on <http://localhost:4000>.

### Use a persistent MongoDB database

Install MongoDB locally, or create a MongoDB Atlas database. Copy `.env.example` to `.env` and set `MONGO_URI` to your connection string. Keep `.env` private; it is ignored by Git.

```bash
npm install
npm run seed       # optional, inserts sample records only into an empty database
npm run dev
```

`npm run dev` starts the API and Vite frontend together. Visit <http://localhost:5173>.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Check API availability |
| `GET` | `/api/incidents` | List incidents; supports `q`, `status`, and `severity` query parameters |
| `GET` | `/api/incidents/summary` | Return dashboard totals |
| `POST` | `/api/incidents` | Create a validated incident |
| `PATCH` | `/api/incidents/:id` | Update incident fields and status |
| `DELETE` | `/api/incidents/:id` | Delete an incident |

API errors return JSON with a useful message and, for field validation, a `details` array. List responses are capped at 100 records. Search terms are escaped before use in MongoDB regular expressions.

## Build and checks

```bash
npm test
npm run build
```

The API tests exercise record creation, validation, search and filters, status transitions, summary counts, and deletion against an isolated MongoDB instance. The frontend can also be opened with the demo command to verify the end-to-end workflows.

Manual browser verification in demo mode: loaded the seeded queue, created an incident, searched for it, edited its title, resolved it and confirmed the summary counts changed, then deleted the disposable test record. The dashboard returned to the five seeded incidents.

## Short demo

Run the demo mode above. The dashboard starts with five sample incidents and summary counts. To walk through the main workflow:

1. Search for `auth` to find the identity gateway incident, then clear the search.
2. Filter by **High** severity and change a row's status from **Investigating** to **Identified**.
3. Select **Report incident**, enter a title, service, severity, owner, and description, then create it.
4. Open the new incident to edit it, move it to **Resolved**, and confirm the 24-hour summary updates.

Demo records are stored in a temporary MongoDB instance for the duration of the demo API process. Restarting it resets the sample data.

## AI development experience — Code0

I used Code0 in VS Code during development and recorded the three activities below. I approved sharing the project graph and, separately, sending relevant BeaconOps source and review prompts to the Codex provider.

1. **Project context:** I opened BeaconOps in Code0 and checked its repository context and graph readiness. Before the GitHub remote was added, Code0 reported that the project could not join the team's graph. After publishing the repository, Code0 showed BeaconOps as open with 20 files indexed; I independently confirmed that status in the extension.
2. **Toolchain setup:** I registered the installed Codex CLI with Code0 and selected it for the review workflow. I independently confirmed that Code0 detected the CLI and showed it as available.
3. **Architecture review request:** After approving source transfer, I submitted a read-only prompt to trace the application's request flow and identify validation or error-handling gaps. The first attempt could not create a thread because CodeZero's Windows sandbox runtime provisioning service was unavailable. After Code0 indexed the project graph, I retried; Code-Zero stayed in its working state for about three minutes and warned that it could not save the session. I stopped the stalled attempt. Neither attempt returned review findings or changed code, so I did not attribute any implementation suggestions to Code0.

I independently verified the project with the API workflow tests, production build, dependency audit, and browser walkthrough for create, search, edit, resolve, summary refresh, and delete. The Code0 graph indexed the project, but its requested AI review did not complete in this environment.

## Known limitations

- This assessment build is a single-team prototype: it has no authentication, role controls, or team membership model.
- Demo-mode data is ephemeral and resets when the API exits.
- Search is limited to title, service, and owner; the list endpoint returns at most 100 records.
- The dashboard is an operational queue, not a paging system: it does not send notifications or integrate with monitoring providers.

## License

MIT
