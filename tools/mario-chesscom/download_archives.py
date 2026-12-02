#!/usr/bin/env python3
"""Download a player's public Chess.com monthly PGN archives, serially.

The output is an Actions artifact only; this script does not commit game data.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path

API_ROOT = "https://api.chess.com/pub"
USER_AGENT = (
    "Schaakkanaal-MarioOpeningResearch/1.0 "
    "(https://github.com/schaakkanaal/schaakkanaal.nl)"
)
TAG_RE = re.compile(r'^\[([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\]\s*$', re.M)


def get_url(url: str, attempts: int = 5) -> bytes:
    request = urllib.request.Request(
        url,
        headers={"User-Agent": USER_AGENT, "Accept": "application/json, application/x-chess-pgn, text/plain"},
    )
    for attempt in range(attempts):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) or attempt == attempts - 1:
                raise
            delay = min(60, 2 ** (attempt + 1))
            print(f"HTTP {exc.code}; retry over {delay}s: {url}", file=sys.stderr)
            time.sleep(delay)
        except (urllib.error.URLError, TimeoutError) as exc:
            if attempt == attempts - 1:
                raise
            delay = min(30, 2 ** (attempt + 1))
            print(f"Network error; retry over {delay}s: {exc}", file=sys.stderr)
            time.sleep(delay)
    raise RuntimeError(f"Could not retrieve {url}")


def split_games(pgn: str) -> list[str]:
    # Chess.com monthly PGN streams conventionally start each game with [Event].
    chunks = re.split(r"(?m)(?=^\[Event\s)", pgn.strip())
    return [chunk.strip() for chunk in chunks if chunk.strip() and re.search(r"(?m)^\[", chunk)]


def headers_for(game: str) -> dict[str, str]:
    return {key: value.replace(r'\"', '"').replace(r'\\', '\\')
            for key, value in TAG_RE.findall(game.split("\n\n", 1)[0])}


def dedupe_key(headers: dict[str, str], game: str) -> tuple[str, ...]:
    # Chess.com sets Site to the same generic value ("Chess.com") for every game.
    # Link, by contrast, contains the unique game URL/ID.
    link = headers.get("Link", "").strip()
    if link:
        return ("link", link)
    # Fallback for PGNs without a Link tag: include the moves, not just metadata.
    moves = game.split("\\n\\n", 1)[-1].strip()
    return tuple(headers.get(k, "") for k in ("Date", "Round", "White", "Black", "Result")) + (moves,)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--username", default="mariocheckmate40")
    parser.add_argument("--output-dir", default="mario-chesscom-output")
    args = parser.parse_args()
    username = args.username.strip().lower()
    if not re.fullmatch(r"[a-z0-9_-]{1,30}", username):
        parser.error("Invalid Chess.com username")

    out = Path(args.output_dir)
    monthly_dir = out / "monthly"
    monthly_dir.mkdir(parents=True, exist_ok=True)

    archives_url = f"{API_ROOT}/player/{username}/games/archives"
    archive_data = json.loads(get_url(archives_url).decode("utf-8"))
    archive_urls = archive_data.get("archives", [])
    if not archive_urls:
        raise RuntimeError(f"No public monthly archives found for Chess.com user '{username}'")

    standard_games: list[str] = []
    variant_games: list[str] = []
    seen: set[tuple[str, ...]] = set()
    month_reports = []
    side_counts = Counter()
    result_counts = Counter()
    eco_counts = Counter()
    time_class_counts = Counter()

    print(f"Found {len(archive_urls)} monthly archive(s) for {username}.")
    for index, archive_url in enumerate(archive_urls, start=1):
        pgn_url = archive_url.rstrip("/") + "/pgn"
        raw = get_url(pgn_url).decode("utf-8-sig", errors="replace")
        month = "/".join(archive_url.rstrip("/").split("/")[-2:])
        (monthly_dir / f"{month.replace('/', '-')}.pgn").write_text(raw, encoding="utf-8")
        games = split_games(raw)
        month_standard = 0
        month_variants = 0
        month_duplicates = 0

        for game in games:
            headers = headers_for(game)
            key = dedupe_key(headers, game)
            if key in seen:
                month_duplicates += 1
                continue
            seen.add(key)

            variant = headers.get("Variant", "Standard").strip().lower()
            if variant not in ("", "standard", "chess"):
                variant_games.append(game)
                month_variants += 1
                continue

            standard_games.append(game)
            month_standard += 1
            white = headers.get("White", "").lower()
            black = headers.get("Black", "").lower()
            if white == username:
                side_counts["white"] += 1
            elif black == username:
                side_counts["black"] += 1
            result = headers.get("Result", "*")
            result_counts[result] += 1
            if headers.get("ECO"):
                eco_counts[headers["ECO"]] += 1
            if headers.get("TimeControl"):
                time_class_counts[headers["TimeControl"]] += 1

        month_reports.append({
            "month": month,
            "games_in_archive": len(games),
            "standard_games": month_standard,
            "nonstandard_variant_games": month_variants,
            "duplicates_skipped": month_duplicates,
        })
        print(f"[{index}/{len(archive_urls)}] {month}: {len(games)} games "
              f"({month_standard} standard, {month_variants} variants)")
        # Be polite to the public API; no parallel requests.
        if index < len(archive_urls):
            time.sleep(0.75)

    (out / f"{username}-standard-chess.pgn").write_text(
        "\n\n".join(standard_games) + ("\n" if standard_games else ""), encoding="utf-8"
    )
    (out / f"{username}-nonstandard-variants.pgn").write_text(
        "\n\n".join(variant_games) + ("\n" if variant_games else ""), encoding="utf-8"
    )
    report = {
        "username": username,
        "source": "Chess.com Published-Data API",
        "archives_url": archives_url,
        "monthly_archives_found": len(archive_urls),
        "standard_chess_games": len(standard_games),
        "nonstandard_variant_games": len(variant_games),
        "player_games_as_white": side_counts["white"],
        "player_games_as_black": side_counts["black"],
        "results": dict(result_counts),
        "most_common_eco_codes": eco_counts.most_common(30),
        "time_controls": time_class_counts.most_common(30),
        "months": month_reports,
        "notes": [
            "Original monthly PGN files are preserved under monthly/.",
            "Only PGNs explicitly marked as non-standard variants are separated; unmarked games are treated as standard chess.",
            "No games are uploaded to the repository; outputs are stored as a temporary GitHub Actions artifact.",
            "This is an archive inventory, not yet an opening-style analysis or Rodent opening book."
        ],
    }
    (out / "archive-summary.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Complete: {len(standard_games)} standard games, {len(variant_games)} variant games.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        raise
