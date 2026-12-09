# RWikiStat local revival

Approved 2026-10-22. Use current working tree, never restore HEAD as source.

1. Reproducible local infrastructure: secret-free backup, dedicated branch, Docker Firebase emulators with D-drive persistence, scripts and diagnostics.
2. Backend: local-only Firebase, dummy NPM accounts, consistent UID, ID tokens, server-side authorization, compatible module/forum/user/history endpoints, file proxy, idempotent seed.
3. R: isolated Docker jobs, text/plots/Shiny, 30-second job timeout, 15-minute sessions, two concurrent containers, proxy HTTP/WebSocket, graph history.
4. Web: preserve UI and existing flows, Next 15.5.28, compatible dependencies, one root AuthProvider, fresh tokens, all API consumers.
5. iPhone Expo Go: migrate 52 -> 53 -> 54, Firebase JS SDK, no native Google/Firebase imports, LAN API/Auth, all existing tabs.
6. Chat: backend-only new Gemini key, configurable model default gemini-3.5-flash-lite, per-user persisted conversation, bounded failure behavior.
7. Verify API integration, browser workflows, ten Shiny examples, restart persistence; physical iPhone checklist needs Yar's result. Native social auth, real cloud, deployment, Android, redesign deferred.

## Integration contract

- API http://localhost:8080; iPhone uses http://<LAN-IP>:8080. Auth emulator http://<same-host>:9099. project demo-rwikistat. Firestore8090, Storage9199, UI4000 localhost only. No old cloud credentials.
- NPM -> `<npm>@example.com` using Firebase JS email/password login; Firebase ID tokens (not custom tokens) on every API request, refreshed via getIdToken().
- POST /api/auth/me (Bearer token): ensures profile and returns profile. GET /api/user/:uid returns profile fields (displayName,email,photoURL,nim,score,role,verified); admin claim authoritative.
- Admin POST /api/user body {nim,nama,password,foto?}; POST /api/user/:uid verifies; DELETE /api/user/:uid deletes.
- Existing modul envelope `{id,data:{namaModul,judulModul,textData,textMarkdown,codeSampel,pdfPath,urlShiny}}`; list array of envelopes. Admin multipart POST /api/modul pdfFile and existing fields.
- Existing forum envelopes `{id,data:{title,topics,uid,createdAt,images,likes,likedBy,bookmarks},user:{displayName,photoURL,verified,...},commentsCount}`. /api/forum/page returns pagination envelope (match current consumers); /api/forum returns same. /search returns array. Comments array `{id,data:{text,uid,createdAt},user}`. Inspect existing consumers for exact pagination properties before changing.
- POST /api/compiler {code} returns text. POST /api/compiler/newshiny and /newshiny-web {code} return `{success,link,sessionId?,image?}`; link resolves via API and supports ordinary plots as well as full Shiny. POST /api/history can save PNG image multipart or `{sessionId,fileName}` (graph job) to authenticated owner; list/download/delete preserved.
- POST /api/chatbot/chat {userMessage} -> {response}; GET /api/chatbot/chats/:uid -> legacy array of chat records. Identity derives from token; never client-supplied uid. Missing key ->503, quota ->429.
- Media are read via backend /files/... URLs; do not use signed URLs. Public educational/forum media can load in image/PDF viewers; personal history requires scoped download.
- API errors return `{error:<Indonesian message>}` and proper HTTP status. Only access emulator data. Google/Apple native UI is unavailable for baseline, never fake authenticated.

## Verification

Meaningful integration against real emulators: authentication, ownership/admin enforcement, transactions, uploads, seed repeats, persistence, R results/errors/timeouts/proxy/WebSocket; browser smoke and live-device checklist. No blanket --force or --legacy-peer-deps; never disable type/build checks.
