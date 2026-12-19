"""Fetch recent aggregate visitor and country counts for the public dashboard."""

import datetime as dt
import json
import os
import re
import time
import urllib.parse
import urllib.request


BASE_URL = "https://haohanyuan01.goatcounter.com/api/v0"
TOKEN = os.environ["GOATCOUNTER_API_TOKEN"]


def api_get(path, parameters):
    url = f"{BASE_URL}/stats/{path}?{urllib.parse.urlencode(parameters)}"
    request = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Content-Type": "application/json",
        },
    )
    # Stay within GoatCounter's four requests per second limit.
    time.sleep(0.35)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def get_period(days, now):
    end = now.replace(minute=0, second=0, microsecond=0) + dt.timedelta(hours=1)
    start = (now - dt.timedelta(days=days - 1)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    parameters = {"start": start.isoformat(), "end": end.isoformat()}
    total = api_get("total", parameters)
    counts = {}
    offset = 0
    while True:
        page = api_get("locations", {**parameters, "limit": 100, "offset": offset})
        rows = page.get("stats") or []
        for row in rows:
            code = str(row.get("id", "")).upper().split("-")[0]
            if re.fullmatch("[A-Z]{2}", code):
                counts[code] = counts.get(code, 0) + int(row["count"])
        if not page.get("more"):
            break
        if not rows:
            raise RuntimeError("Location pagination did not advance")
        offset += len(rows)

    countries = [
        {"code": code, "count": count}
        for code, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    ]
    return {
        "start": start.date().isoformat(),
        "end": now.date().isoformat(),
        "total": max(0, int(total["total"]) - int(total.get("total_events", 0))),
        "countries": countries,
    }


def main():
    now = dt.datetime.now(dt.timezone.utc)
    periods = {str(days): get_period(days, now) for days in (7, 30, 90)}
    print(json.dumps({"updated": now.isoformat(), "periods": periods}, indent=2))


if __name__ == "__main__":
    main()
