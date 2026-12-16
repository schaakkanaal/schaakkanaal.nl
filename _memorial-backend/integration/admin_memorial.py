"""Memorial administration bridge. Register only with admin_auth's /beheer/ guard."""
import http.client
import json
from pathlib import Path
from urllib.parse import urlencode

from flask import Response, jsonify, request, send_file

ORIGIN = "https://api.schaakkanaal.nl"
MAX_REQUEST = 8192
MAX_RESPONSE = 262144
ROOT = Path(__file__).resolve().parent

def forward_memorial(method, action, query="", body=None):
    """Fixed local upstream; never forward a user's credential or arbitrary URL."""
    conn = http.client.HTTPConnection("127.0.0.1", 3006, timeout=5)
    try:
        headers = {"X-Memorial-Admin": "beheer-session", "Origin": ORIGIN}
        if body is not None:
            headers["Content-Type"] = "application/json"
        conn.request(method, "/memorial-admin/api/" + action + query, body=body, headers=headers)
        upstream = conn.getresponse()
        raw = upstream.read(MAX_RESPONSE + 1)
        if len(raw) > MAX_RESPONSE or upstream.getheader("Content-Type","").split(";")[0] != "application/json":
            return jsonify(error="Gastenboek tijdelijk niet beschikbaar"), 502
        return Response(raw, status=upstream.status, mimetype="application/json")
    except (OSError, http.client.HTTPException):
        return jsonify(error="Gastenboek tijdelijk niet beschikbaar"), 503
    finally:
        conn.close()

def register_memorial(app):
    @app.get("/beheer/memorial/preview")
    def memorial_preview():
        # The existing /beheer/ before_request must have validated the session.
        # This is read-only and allows credentials only from the actual Memorial host.
        origin = request.headers.get("Origin")
        if origin not in {"https://schaakkanaal.nl", "https://www.schaakkanaal.nl"}:
            return jsonify(error="Forbidden"), 403
        before = request.args.get("before", "")
        if len(before) > 64:
            return jsonify(error="Invalid input"), 400
        query = "?" + urlencode({"before": before}) if before else ""
        response = app.make_response(forward_memorial("GET", "preview", query))
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers.add("Vary", "Origin")
        response.headers["Cache-Control"] = "no-store"
        return response


    @app.get("/beheer/memorial/panel.js")
    def memorial_panel_script():
        return send_file(ROOT / "admin_memorial_panel.js", mimetype="application/javascript", max_age=0)

    @app.route("/beheer/memorial/api/<action>", methods=["GET", "POST"])
    def memorial_admin_api(action):
        # The existing before_request checks the /beheer/ session and POST origin.
        # Never forward client-supplied admin headers, cookies, or arbitrary paths.
        if request.method == "GET":
            if action != "list":
                return jsonify(error="Not found"), 404
            args = {}
            for key, maximum in (("filter", 20), ("before", 64)):
                if key in request.args:
                    value = request.args[key]
                    if len(value) > maximum:
                        return jsonify(error="Invalid input"), 400
                    args[key] = value
            query = "?" + urlencode(args) if args else ""
            body = None
        elif request.method == "POST":
            if action not in {"settings", "action", "test"}:
                return jsonify(error="Not found"), 404
            if request.headers.get("Origin") != ORIGIN:
                return jsonify(error="Forbidden"), 403
            if request.mimetype != "application/json":
                return jsonify(error="Invalid input"), 415
            if not request.content_length or request.content_length > MAX_REQUEST:
                return jsonify(error="Invalid size"), 413
            body = request.get_data(cache=False)
            try:
                if not isinstance(json.loads(body), dict):
                    raise ValueError()
            except (ValueError, UnicodeDecodeError):
                return jsonify(error="Invalid input"), 400
            query = ""
        else:
            return jsonify(error="Not found"), 405

        return forward_memorial(request.method, action, query, body)
