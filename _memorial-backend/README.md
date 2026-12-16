# Memorial guestbook backend (WSGI + SQLite)

This code is not deployed by GitHub Pages. It needs a small separate VPS service.
The frontend stays hidden until the public list endpoint responds. Do not put a real database, edit keys, credentials or backups in GitHub.

## Before deployment
Inspect existing nginx https server, protected admin location, free ports, available memory/disk and gunicorn executable. Reuse the existing basic-auth credentials; **never** expose the Gunicorn port or trust the admin header from unprotected routes. The two example config files are templates, not ready-to-run shell commands. Choose a free loopback port, install under a root-owned /opt/schaakkanaal-memorial, create a dedicated non-login service user, and a private /var/lib/schaakkanaal-memorial writable only by that user. Use gunicorn from a dedicated environment, or an available executable readable by the service user. Do not duplicate the whole large GitHub repository onto the VPS.

Run tests in a scratch directory with Python 3:
```
python test_app.py
```
No dependencies other than a production WSGI server (Gunicorn) on VPS. Use nginx -t before reload. Run health checks for both local loopback and HTTPS; uncredentialed /memorial-admin/ must return 401 and spoofed X-Memorial-Admin against the public routes must not allow admin access. Verify allowed origins and post/edit/delete, then test 500 private rows, public list unchanged, clear test rows. Check RAM, CPU, service logs and existing endpoints during a bounded load test. Never perform a large production stress test without agreement.

## Moderation
Link the protected /memorial-admin/ path from the existing admin dashboard. Messages are immediate and newest-first; founder remains fixed above them, only when the admin enters a real text. Tests are excluded by is_test=0 in public queries. Admin start/stop changes new posts only. Editing a hidden post cannot unhide it. Users can edit or remove their message via a 256-bit bearer key in local browser storage or a private fragment link; only its SHA-256 hash is stored. The API does not store IP addresses. Nginx may have its standard access logs; edit tokens must never appear in URLs or custom logs.

Use the supplied example for per-IP and global limits, small body size, short upstream timeouts, separate protected admin location, and resource limits. A five-second bounded in-process cache covers public reads, with invalidation after writes. Initial rates/memory caps are conservative defaults to measure and adjust, not throughput guarantees. Network-level protection is separate.

## Backups
Schedule backup.py as the dedicated user, daily after deployment. It uses SQLite backup for a consistent snapshot, with 14 daily local versions; copy encrypted backups off-server and periodically test restore. Live tributes have no automatic expiration. Respect deletion requests in restored backups. Test data never enters the public feed.
