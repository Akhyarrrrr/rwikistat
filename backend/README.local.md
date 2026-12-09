# Local API

This entry point uses only `src/` and the `demo-rwikistat` Firebase emulators.
The old `.env`, service-account JSON, real student CSV/XLSX data and historical
seed scripts are not used.

Use Node 24. Start the repository's Docker emulator services first, then:

```powershell
npm --prefix backend ci
npm --prefix backend run seed:local
npm --prefix backend run dev
```

Optional configuration belongs in `backend/.env.local`; copy `.env.example`.
The API refuses other Firebase project IDs or non-loopback emulator hosts.
It uses an ephemeral dummy key generated in memory to satisfy Admin SDK type
checks, with all service traffic explicitly directed at local emulators.
It never discovers Application Default Credentials.

Dummy accounts (all use password `LocalDemo123!`):

| Role | NPM | Email | UID |
| --- | --- | --- | --- |
| Admin | 0000000000001 | 0000000000001@example.com | demo-admin |
| Member | 0000000000002 | 0000000000002@example.com | demo-member-1 |
| Member | 0000000000003 | 0000000000003@example.com | demo-member-2 |

Seed adds missing accounts/profiles, ten original chapters with Markdown/PDF/R,
and one dummy discussion with a comment and PNG. Re-running preserves existing
documents and objects, including edits and changed passwords. It never wipes a
collection. Forum posts and comments do not award points.

Firebase JS email/password sign-in supplies an ID token. Every protected API
request needs `Authorization: Bearer <ID token>`. Admin user creation happens
server-side and does not replace the administrator's client session. Admin
privileges come from Firebase custom claims. UID body/query fields are ignored.

Public module PDFs/forum images use fresh `/files/...` URLs. Personal graph
previews/downloads require authenticated fetch from `/api/history/download/:id`.
Clients must convert fetched image bytes into their platform's local image URL.
There are no expiring signed storage URLs.

Forum lists accept `page` (default 1), `limit` (1–50, default 5), `query` (or
`search`) substring search, and `sort=newest|oldest|mostLiked|mostBookmarked`.
Search and sorting apply before pagination across the full matching dataset.

Chat is unavailable with a clear 503 until a new `GEMINI_API_KEY` is configured
on the backend. `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`; missing model,
quota and timeout errors are surfaced without selecting a paid fallback.

```powershell
npm --prefix backend test
npm --prefix backend run test:integration
```

The first command runs unit checks and explicitly skips the real-emulator suite.
The second command requires all three real emulators and runs API integration
with temporary dummy records. Cleanup removes only records created by that run.
Root compiler integration tests cover R job/session behavior separately.

Dependency audit currently retains the upstream `http-proxy-middleware@3` /
`micromatch` / `braces` advisory. The proxy uses fixed server route patterns;
client input is never passed as a glob. The suggested npm force fix downgrades
the proxy to an incompatible 0.x API and has not been applied.
