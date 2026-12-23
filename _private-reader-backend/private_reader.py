"""Generic Flask integration. No book data or account identifiers are in this repository."""
import json
from pathlib import Path
from flask import Blueprint, jsonify, request, Response

def register_private_reader(app, *, current_user_id, owner_id, private_path):
    """Use ONLY the existing verified study session lookup as current_user_id.
    It must return the actual authenticated account's stable ID, or None.
    Do not derive identity from request headers, CORS, URL parameters or client JSON.
    Explicitly configure one owner account and a path outside any web root.
    """
    if owner_id is None or str(owner_id).strip() == "":
        raise ValueError("A single explicit owner ID is required")
    path = Path(private_path)
    if not path.is_absolute():
        raise ValueError("Use an absolute private filesystem path")
    owner_id = str(owner_id)
    bp = Blueprint("private_reader", __name__, url_prefix="/study/v1/private-reader")

    @bp.after_request
    def headers(response):
        response.headers["Cache-Control"] = "private, no-store, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["X-Robots-Tag"] = "noindex, nofollow, noarchive"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Vary"] = "Origin, Cookie"
        if request.headers.get("Origin") == "https://schaakkanaal.nl":
            response.headers["Access-Control-Allow-Origin"] = "https://schaakkanaal.nl"
            response.headers["Access-Control-Allow-Credentials"] = "true"
        return response

    def authorize():
        # CORS is not authorization. Reject explicit foreign origins as defense in depth.
        if request.headers.get("Origin") not in (None, "https://schaakkanaal.nl", "https://api.schaakkanaal.nl"):
            return jsonify(error="forbidden"), 403
        uid = current_user_id()
        if uid is None:
            return jsonify(error="authentication_required"), 401
        if str(uid) != owner_id:
            return jsonify(error="forbidden"), 403
        return None

    @bp.get("/access")
    def access():
        denied = authorize()
        if denied is not None:
            return denied
        # The tile is enabled only when the private payload is installed.
        return Response(status=204 if path.is_file() else 404)

    @bp.get("")
    def content():
        denied = authorize()
        if denied is not None:
            return denied
        if not path.is_file():
            return jsonify(error="not_ready"), 404
        try:
            with path.open(encoding="utf-8") as handle:
                data = json.load(handle)
        except (OSError, ValueError):
            return jsonify(error="not_ready"), 503
        return jsonify(data)

    app.register_blueprint(bp)
