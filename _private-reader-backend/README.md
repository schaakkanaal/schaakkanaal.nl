# Personal reader — deployment gate (v0.1.0)

This folder contains generic code and synthetic tests only. Never commit a book, extracted passage, diagram, private payload or owner identifier. The public frontend fetches protected data from the existing study backend.

**Do not install a real payload until the live authorization checks below pass.**

## Integrate on VPS
- Locate the existing study Flask/Gunicorn application and its actual verified account/session lookup. Inspect routing and Nginx prefix handling, do not assume the public URL equals the backend route.
- Copy `private_reader.py` into that app; register the blueprint using the existing authenticated user lookup, an explicitly configured stable ID for the one authorized administrator, and an absolute protected data file outside any Nginx document root, Flask static directory, public git checkout or backups accessible by URL.
- The callback must return the stable ID after verifying the real session (including expiry/revocation and the account's administrator status), or None. Never pass a request parameter, localStorage value, incoming user-ID header, client role or CORS as identity. Match the exact single owner ID, not all admins.
- Ensure HTTPS endpoints are /study/v1/private-reader and /study/v1/private-reader/access. Bind the backing app to loopback as already configured. Read-only operations only; strict same-site cookie policy and existing session handling remain unchanged.
- Limit file permissions: service account read only, owner/root write, directory mode 0700 or 0750 with appropriate group. No book data in Git; do not log response content. No proxy/CDN caching for these endpoints. Add a noindex header at reverse proxy as defense in depth.
- Run `python -m unittest -v test_private_reader.py` before restarting. Integrate with a synthetic JSON marker ONLY initially. Test from production domain: anonymous → 401, signed-in other account → 403, owner → 200 (access → 204), expired or logged-out session → 401, spoofed identity headers → 401/403. Check no-store on every response, no wildcard credentialed CORS, and ensure the private filesystem file cannot be downloaded by any static path.
- Test unrelated study modules and account login/logout. Only after the live gate passes replace synthetic data with approved private payload. Repeat anonymous, alternate user, and actual owner checks. Roll back by removing registration and restarting service; remove private tile by reverting frontend changes.

## Payload contract (not included)
JSON schema 1: title, author, pages [{number, diagram, blocks:[{type,text}]}], lines {id:{title,fen,moves,pgn}}, diagrams {id:{line,ply,label,fen}}. Inline markers use double braces around a diagram ID, or double braces around line ID/start/end (zero-based inclusive/exclusive move indices, separated by colons). All text is rendered safely using text nodes. The browser validates each legal line before revealing the reader; board rendering uses the site's own assets, no server chess engine.
