# 06. Deployment and Operations Plan

Created: Monday, December 28, 2026 · 11:19 PM PST

Hosting Model: 100% static edge distribution on Cloudflare Pages with zero mandatory backend servers, immutable content-hashed assets, and offline PWA support.

## 1. Build Artifacts and Size Budgets

Running `direnv exec . task release:build` compiles the WASM engine, packs atlases and audio, builds Vite production bundles, and verifies size budgets before emitting `web/dist/`:

| Artifact | Compression | Max Budget | Caching Policy |
| :--- | :--- | ---: | :--- |
| `index.html`, `sw.js`, `manifest.webmanifest` | Brotli | 25 KB | `no-cache, must-revalidate` |
| `assets/app-[hash].js` and CSS | Brotli | 180 KB | `public, max-age=31536000, immutable` |
| `wasm/nethack-[hash].wasm` fast build | Brotli | 2.5 MB | `public, max-age=31536000, immutable` |
| `wasm/nethack-async-[hash].wasm` fallback | Brotli | 3.2 MB | `public, max-age=31536000, immutable` |
| `wasm/nethack-[hash].data` containing `nhdat` | Brotli | 1.2 MB | `public, max-age=31536000, immutable` |
| `assets/atlas-*-[hash].png` and `atlas.json` | PNG / Brotli | 3.5 MB | `public, max-age=31536000, immutable` |
| `assets/audio/*-[hash].webm` | Opus 48 kbps | 1.5 MB | `public, max-age=31536000, immutable` |

## 2. Security and Isolation Headers

Deploy `web/public/_headers` to Cloudflare Pages so every route ships strict Cross-Origin Isolation required for `SharedArrayBuffer` plus tight browser security:

```text
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
  Cross-Origin-Resource-Policy: same-origin
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/wasm/*
  Cache-Control: public, max-age=31536000, immutable

/index.html
  Cache-Control: no-cache, must-revalidate

/sw.js
  Cache-Control: no-cache, must-revalidate
```

## 3. CI/CD Pipeline on GitHub Actions

### Workflow 1: Pull Request Validation
Triggered on every pull request targeting `main`:
1. Restore Nix store cache and Emscripten `EM_CACHE`.
2. Run `python3 scripts/audit_upstream.py --check` and atlas validation.
3. Build host utilities and NetHack 5.0.1 WASM binaries.
4. Run upstream NetHack Lua integration tests and Vitest unit/worker suites.
5. Build production `web/dist/` and enforce artifact size budgets.
6. Run Playwright E2E and golden screenshot tests across Chromium, WebKit, Firefox, and mobile viewports.
7. Publish an ephemeral Cloudflare Pages preview URL on the PR for real-device live testing.

### Workflow 2: Staging Deploy on `main`
Triggered automatically on every green merge to `main`:
1. Re-run full build with `-O3` optimizations and Brotli precompression.
2. Deploy to Cloudflare Pages staging branch `staging.nethack-web.pages.dev`.
3. Run post-deploy live smoke check asserting HTTP 200, `COOP`/`COEP` headers, WASM MIME type `application/wasm`, and live Playwright boot against the staging URL.

### Workflow 3: Production Release on Tag `vX.Y.Z`
Triggered only when a verified release tag `vX.Y.Z` is pushed:
1. Verify tag commit matches a green staging build and generate SHA-256 checksums for all WASM and atlas artifacts.
2. Promote the immutable build artifact to Cloudflare Pages production and custom domain.
3. Run live production smoke test verifying boot, headers, and zero console errors.
4. Publish GitHub Release with changelog, upstream NetHack version pin, and artifact checksums.

## 4. Rollback and Incident Runbook

* **Instant Edge Rollback:** Every Cloudflare Pages deployment is immutable. If a live regression appears, promote the prior verified deployment ID in Cloudflare Pages to restore production in under 10 seconds.
* **Save Compatibility Guardrail:** Never break NetHack 5.0.1 save format inside minor web releases. Tag every IndexedDB save entry with `engineVersion: "5.0.1"` and automatically warn plus offer `.nhsav` export before upgrading upstream NetHack major versions.
* **Zero-PII Telemetry:** Avoid invasive trackers. Record only aggregate Cloudflare Web Analytics page loads and opt-in client crash signatures containing browser engine, WebGL2 renderer string, and sanitized WASM trap trace.

## 5. Optional Phase 5 Companion Service

The core game remains 100% standalone and offline-capable forever. If multiplayer community features are added later in Phase 5, deploy a tiny stateless Go API on Fly.io or Cloud Run backed by SQLite/Litestream or Postgres for:
* Global daily-seed challenge leaderboards verified by replay logs
* Opt-in shared community bones files sanitized against corruption
* Optional encrypted cross-device save sync
