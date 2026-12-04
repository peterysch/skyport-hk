"""Real-browser acceptance test for SkyPort HK.

Usage:
  BASE_URL=http://127.0.0.1:3100 python3 scripts/e2e.py

Checks three viewports for console/page errors, horizontal overflow, live
flight rows, the interactive terminal map, search, direction switch and pins.
Writes screenshots to downloads/.
"""

import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("BASE_URL", "http://127.0.0.1:3100")
ROOT = Path(__file__).resolve().parent.parent
DOWNLOADS = Path(os.environ["SHOT_DIR"]) if os.environ.get("SHOT_DIR") else (ROOT / "downloads")

VIEWPORTS = [
    ("desktop", 1440, 900, DOWNLOADS / "skyport-hk-desktop.png"),
    ("tablet", 980, 1400, None),
    ("mobile", 390, 844, DOWNLOADS / "skyport-hk-mobile.png"),
]

FLIGHT_RE = re.compile(r"\b[A-Z0-9]{2}\s?\d{2,4}\b")


def check(condition, message, problems):
    if not condition:
        problems.append(message)


def run_viewport(browser, name, width, height, shot, results):
    problems = []
    console_errors = []
    page_errors = []
    page = browser.new_page(viewport={"width": width, "height": height})
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))

    page.goto(BASE_URL, wait_until="networkidle", timeout=60000)
    page.wait_for_selector("[data-flight-id]", timeout=30000)
    page.wait_for_timeout(1800)

    rows = page.locator("[data-flight-id]")
    row_count = rows.count()
    check(row_count >= 5, f"expected >=5 visible flight rows, got {row_count}", problems)

    first_row = rows.first.inner_text()
    check(bool(FLIGHT_RE.search(first_row)), f"first row has no flight number: {first_row!r}", problems)
    check(":" in first_row, "first row has no scheduled time", problems)

    overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    check(overflow <= 0, f"horizontal overflow {overflow}px", problems)

    if shot:
        DOWNLOADS.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(shot), full_page=True)

    gates = page.locator("g.gate-marker")
    gate_count = gates.count()
    check(gate_count >= 89, f"expected >=89 gate markers, got {gate_count}", problems)

    # Clicking a flight must resolve a gate/stand on the map card.
    rows.first.click()
    page.wait_for_timeout(400)
    card_text = page.locator("#map").inner_text()
    check("號閘口" in card_text or "停機位" in card_text, "map card did not show a gate/stand", problems)
    check("步行" in card_text, "map card did not show a walking estimate", problems)

    # Pin / unpin the first flight.
    pin_button = rows.first.locator("button[aria-label^='釘選']")
    if pin_button.count():
        pin_button.first.click()
        page.wait_for_timeout(300)
        pinned = page.locator("#pinned")
        check("追蹤中" in pinned.inner_text(), "pin did not appear in my flights", problems)
        remove_button = page.locator("button[aria-label^='取消釘選']").first
        if remove_button.count():
            remove_button.click()
            page.wait_for_timeout(200)
    else:
        problems.append("pin button not found on the first row")

    # Search by airline code.
    search = page.get_by_label("搜尋航班")
    search.fill("CX")
    page.wait_for_timeout(500)
    search_rows = page.locator("[data-flight-id]").count()
    check(search_rows > 0, "search for CX returned no flights", problems)
    search.fill("")
    page.wait_for_timeout(300)

    # Switch to arrivals and confirm the arrival columns.
    page.get_by_role("tab", name=re.compile("抵港")).click()
    page.wait_for_timeout(600)
    arrivals_rows = page.locator("[data-flight-id]").count()
    check(arrivals_rows > 0, "arrivals board is empty", problems)
    board_text = page.locator("#flights").inner_text()
    check("行李" in board_text or "BAGGAGE" in board_text, "arrivals baggage column missing", problems)

    overflow_after = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    check(overflow_after <= 0, f"horizontal overflow after interaction {overflow_after}px", problems)

    check(not console_errors, f"console errors: {console_errors[:4]}", problems)
    check(not page_errors, f"page errors: {page_errors[:4]}", problems)

    results[name] = {
        "viewport": f"{width}x{height}",
        "rows": row_count,
        "arrivalRows": arrivals_rows,
        "gates": gate_count,
        "overflow": overflow,
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "problems": problems,
        "screenshot": str(shot) if shot else None,
    }
    page.close()


def main():
    results = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        for name, width, height, shot in VIEWPORTS:
            run_viewport(browser, name, width, height, shot, results)
        browser.close()

    print(json.dumps(results, ensure_ascii=False, indent=2))
    failures = {name: data["problems"] for name, data in results.items() if data["problems"]}
    if failures:
        print("FAILED", json.dumps(failures, ensure_ascii=False))
        sys.exit(1)
    print("ALL VIEWPORTS PASSED")


if __name__ == "__main__":
    main()
