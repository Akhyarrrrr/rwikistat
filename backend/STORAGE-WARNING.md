# Storage stream listener warning

Verified against the real local Storage emulator on 2026-10-23. This warning
comes from the upstream download stream, and reproduces without importing the
Express app, routing, file proxy, or test server.

Installed versions:

| Component | Version |
| --- | --- |
| Node | 24.18.0 |
| firebase-admin | 14.5.0 |
| @google-cloud/storage | 8.4.0 |
| teeny-request | 11.1.1 |
| retry-request | 9.1.0 |

Run from the repository root with the local emulators and seeded chapter 1:

```powershell
rtk proxy node --trace-warnings backend/tests/storage-warning.diagnostic.js
```

The diagnostic only reads `modules/chapter-01/module.pdf` five times. It does
not call Gemini, write data, modify dependencies, suppress warnings, or increase
listener limits. The normal Node warning output remains enabled.
Each read has a 10-second deadline; failure exits only the diagnostic process,
so SDK retry timers cannot leave a stalled diagnostic running indefinitely.

Observed result for each download: 505,060 bytes, two warnings (`error` and
`close`) at 11 listeners on the request's PassThrough. After completion, each
count is 8 and the stream has `destroyed`, `closed`, and `readableEnded` set to
true. Five downloads use five distinct warned streams; all five buffers have
identical SHA-256 hashes.

Relevant warning stack:

```text
PassThrough.addListener (node:events:608:10)
Readable.on (node:internal/streams/readable:1135:35)
pipelineImpl (node:internal/streams/pipeline:286:14)
pipeline (node:internal/streams/pipeline:183:10)
PassThrough.<anonymous> (teeny-request/build/src/index.js:461:43)
```

The `close` warning includes `eos` at
`node:internal/streams/end-of-stream:218:10` and `pipe` at
`node:internal/streams/pipeline:447:3`. In teeny-request's stream mode, the
`response` handler starts `pipeline(responseStream, requestStream, callback)`.
Google Cloud Storage also pipelines the resulting response stream through its
validation/decompression streams in `@google-cloud/storage/build/cjs/src/file.js`
line 1134. The transient warning occurs inside this nested upstream pipeline.

The measured impact is repeated warning noise for these downloads. This
reproduction shows bounded listeners on individual completed streams; it does
not constitute a long-duration heap-leak assessment. No failed or changed file
bytes were observed. The full API emulator integration suite also passed 11/11
under `--trace-warnings` in about 22 seconds, including private graph downloads
and PDF proxy bytes.

No application change or dependency upgrade is justified by the observed
behavior. Keep warnings visible and re-run this diagnostic when upgrading the
Storage SDK or Node. Do not use global `setMaxListeners`, disable validation, or
patch node_modules to hide the warning.
