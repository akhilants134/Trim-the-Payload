# Baseline Measurements

This file records the Phase 1–3 measurement artifacts for the "Trim the Payload" assignment.

Files saved in the repository:

- Phase 1 (broken endpoint, uncompressed): [phase1.json](phase1.json) — 1,742,648 bytes
- Phase 2 (optimized, uncompressed): [phase2.json](phase2.json) — 45,302 bytes
- Phase 3 (optimized + gzip): [phase3.gz](phase3.gz) — 4,045 bytes (gzipped)

Curl commands used to capture each phase:

```
# Phase 1 (broken, uncompressed)
curl -sS "http://localhost:3001/api/orders-broken" -o phase1.json

# Phase 2 (optimized, uncompressed)
curl -sS "http://localhost:3001/api/orders" -o phase2.json

# Phase 3 (optimized + gzip)
curl -sS -H "Accept-Encoding: gzip" "http://localhost:3001/api/orders" --compressed -o phase3.gz
```

Notes:

- The saved artifacts are the exact outputs returned by the server during measurements.
- Use the files listed above when preparing the assignment report or PR description.
