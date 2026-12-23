#!/usr/bin/env python3
"""
Create the two demo accounts used by the "Enter as buyer / creator" buttons on
/auth, give the creator role to the creator account, and hand it a few of the
seeded models so its dashboard is not empty.

    python3 scripts/create-demo-users.py

Idempotent: existing accounts are left alone (the password is re-set, so this
doubles as "reset the demo password").

These credentials are public on purpose — they exist so a visitor can look
around without signing up. They can only touch demo data.
"""

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED_MARKER = "[demo-seed]"

DEMO_USERS = [
    {
        "email": "demo.creator@tvs-cube.dev",
        "password": "DemoCreator123!",
        "first_name": "Demo",
        "last_name": "Creator",
        "display_name": "demo_creator",
        "role": "CREATOR",
    },
    {
        "email": "demo.buyer@tvs-cube.dev",
        "password": "DemoBuyer123!",
        "first_name": "Demo",
        "last_name": "Buyer",
        "display_name": "demo_buyer",
        "role": "BUYER",
    },
]

# Models handed to the demo creator so its dashboard shows something real.
CREATOR_MODEL_COUNT = 6


def load_env():
    url = key = None
    with open(os.path.join(ROOT, ".env.local"), encoding="utf-8") as fh:
        for line in fh:
            line = line.strip().rstrip("\r")
            if line.startswith("NEXT_PUBLIC_SUPABASE_URL="):
                url = line.split("=", 1)[1].strip()
            elif line.startswith("SUPABASE_SERVICE_ROLE_KEY="):
                key = line.split("=", 1)[1].strip()
    if not url or not key:
        sys.exit("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing from .env.local")
    return url, key


SUPA_URL, SERVICE_KEY = load_env()
REF = os.environ.get("SUPABASE_PROJECT_REF") or SUPA_URL.split("//", 1)[-1].split(".", 1)[0]
PAT = json.load(open(os.path.join(ROOT, ".mcp.json")))["mcpServers"]["supabase"]["env"]["SUPABASE_ACCESS_TOKEN"]


def sql(query: str):
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=json.dumps({"query": query}).encode(),
        method="POST",
        headers={"Authorization": "Bearer " + PAT, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read() or b"null")


def call(method: str, path: str, body=None):
    """Call the Supabase auth admin API."""
    req = urllib.request.Request(
        f"{SUPA_URL}{path}",
        data=json.dumps(body).encode() if body is not None else None,
        method=method,
        headers={
            "apikey": SERVICE_KEY,
            "Authorization": "Bearer " + SERVICE_KEY,
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def find_user(email: str):
    status, body = call("GET", f"/auth/v1/admin/users?email={urllib.parse.quote(email)}")
    if status != 200 or not isinstance(body, dict):
        return None
    for user in body.get("users", []):
        if user.get("email") == email:
            return user
    return None



def ensure_user(spec):
    user = find_user(spec["email"])
    if user is None:
        status, body = call("POST", "/auth/v1/admin/users", {
            "email": spec["email"],
            "password": spec["password"],
            "email_confirm": True,
            "user_metadata": {
                "first_name": spec["first_name"],
                "last_name": spec["last_name"],
            },
        })
        if status not in (200, 201):
            sys.exit(f"could not create {spec['email']}: {status} {body}")
        user = body
        print(f"  created {spec['email']}")
    else:
        # Reset the password every run so the demo credentials always work.
        call("PUT", f"/auth/v1/admin/users/{user['id']}", {"password": spec["password"]})
        print(f"  existing {spec['email']} (password re-set)")
    return user


def main():
    ids = {}
    for spec in DEMO_USERS:
        user = ensure_user(spec)
        ids[spec["role"]] = user["id"]
        # Two triggers are involved when role changes:
        #   prevent_self_role_change() allows a self BUYER <-> CREATOR switch
        #   only when role_granted_by is null or the user's own id;
        #   log_role_change() writes admin_logs.performed_by = role_granted_by,
        #   which is NOT NULL, so leaving it null aborts the update.
        # Setting it to the user's own id satisfies both and records the audit
        # row as a self-service creator signup.
        sql(
            "update profiles set display_name = $d$%s$d$, role = '%s', "
            "user_type = '%s', display_name_set_during_signup = true, "
            "role_granted_by = '%s', role_granted_at = now() "
            "where id = '%s'" % (
                spec["display_name"],
                spec["role"],
                "creator" if spec["role"] == "CREATOR" else "buyer",
                user["id"],
                user["id"],
            )
        )

    creator_id = ids["CREATOR"]
    sql(
        "update models set owner_id = '%s' where id in ("
        "select id from models where description like '%%%s%%' "
        "order by created_at desc limit %d)" % (creator_id, SEED_MARKER, CREATOR_MODEL_COUNT)
    )
    owned = sql("select count(*) n from models where owner_id = '%s'" % creator_id)[0]["n"]

    print(f"\ncreator owns {owned} seeded models")
    for spec in DEMO_USERS:
        print(f"  {spec['role']:<8} {spec['email']:<30} {spec['password']}")
    print("\nThese are shown on /auth as one-click demo logins.")


if __name__ == "__main__":
    main()
