#!/usr/bin/env python3
"""
CLI wrapper for scripts/qa/nh_daemon.mjs.
Sends real web-UI actions through the persistent Chrome CDP runner and prints
compact turn summaries, modal prompts, and per-turn DOM QA violations.
"""
import json
import os
import sys
import time
import urllib.request

BASE = os.environ.get("NH_DAEMON_URL", "http://127.0.0.1:9310").rstrip("/")


def req(method, path, body=None, timeout=180):
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"} if data is not None else {}
    r = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    with urllib.request.urlopen(r, timeout=timeout) as resp:
        return json.loads(resp.read().decode())


def summary(d):
    s = d.get("state", {})
    log = s.get("log", [])[-6:]
    print(
        f"T={s.get('turn')} {s.get('dlvl')} HP={s.get('hpCur')}/{s.get('hpMax')} "
        f"PW={s.get('pw')} AC={s.get('ac')} {s.get('hunger')} "
        f"conds={s.get('conds')} stop={d.get('stop')}"
    )
    if s.get("modal"):
        m = s["modal"]
        print("MODAL:", m.get("title"), "|", (m.get("text") or "")[:300])
    if s.get("violations"):
        print("VIOLATIONS:", s["violations"])
    if s.get("pageErrors"):
        print("PAGE_ERRORS:", s["pageErrors"])
    for l in log:
        print("  >", l)


def main():
    if len(sys.argv) < 2:
        print(
            "Usage: nh_cli.py <health|state|keys|type|shot|save|import|explore|crawl|heal|choke|inv|log|fight|violations> [args...]"
        )
        sys.exit(2)

    cmd = sys.argv[1]
    if cmd == "health":
        print(json.dumps(req("GET", "/health"), indent=2))
    elif cmd == "state":
        summary(req("GET", "/state"))
    elif cmd == "keys":
        keys = sys.argv[2:]
        d = req("POST", "/keys", {"keys": keys, "waitMs": 350})
        if d.get("stop") == "done":
            time.sleep(0.25)
            d = req("GET", "/state")
        summary(d)
    elif cmd == "type":
        text = sys.argv[2]
        summary(req("POST", "/type", {"text": text}))
    elif cmd == "shot":
        path = sys.argv[2]
        d = req("POST", "/screenshot", {"path": path})
        print(d.get("shot"))
    elif cmd == "save":
        path = sys.argv[2]
        d = req("POST", "/save", {"path": path})
        print("saved:", path, d.get("saved", d.get("path")))
        summary(d)
    elif cmd == "import":
        path = sys.argv[2]
        summary(req("POST", "/import", {"path": path}))
    elif cmd == "explore":
        steps = int(sys.argv[2]) if len(sys.argv) > 2 else 30
        summary(req("POST", "/explore", {"maxSteps": steps}))
    elif cmd == "crawl":
        steps = int(sys.argv[2]) if len(sys.argv) > 2 else 250
        min_hp = int(sys.argv[3]) if len(sys.argv) > 3 else 55
        summary(req("POST", "/crawl", {"maxSteps": steps, "minHp": min_hp}))
    elif cmd == "heal":
        summary(req("POST", "/heal", {}))
    elif cmd == "choke":
        summary(req("POST", "/choke", {}))
    elif cmd == "violations":
        print(json.dumps(req("GET", "/violations"), indent=2))
    elif cmd == "inv":
        d = req("POST", "/keys", {"keys": ["i"], "waitMs": 200})
        m = d["state"].get("modal") or {}
        print(m.get("text", "NO MODAL"))
        req("POST", "/keys", {"keys": ["Escape"], "waitMs": 100})
    elif cmd == "log":
        n = int(sys.argv[2]) if len(sys.argv) > 2 else 20
        d = req("GET", "/state")
        for l in d["state"].get("log", [])[-n:]:
            print(l)
    elif cmd == "fight":
        direction = sys.argv[2]
        n = int(sys.argv[3]) if len(sys.argv) > 3 else 1
        min_hp = int(sys.argv[4]) if len(sys.argv) > 4 else 40
        d = None
        for _ in range(n):
            d = req("POST", "/keys", {"keys": [direction], "waitMs": 60})
            s = d["state"]
            if s["hpCur"] < min_hp or s.get("modal") or s.get("conds"):
                summary(d)
                break
        else:
            if d:
                summary(d)
    else:
        print(f"Unknown command: {cmd}", file=sys.stderr)
        sys.exit(2)


if __name__ == "__main__":
    main()
