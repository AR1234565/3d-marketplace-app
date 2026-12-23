#!/usr/bin/env python3
"""
Dump the `public` schema of the Supabase project to one migration file.

Uses the Supabase Management API (POST /v1/projects/{ref}/database/query), so it
needs no direct Postgres connection. DDL for functions, triggers, constraints,
indexes and policies is produced by Postgres itself (pg_get_*def / pg_policies),
so those sections are faithful. Table definitions are assembled from
pg_attribute, preserving exact types, defaults, identity and generated flags.

Usage:
    python3 scripts/dump-schema.py > db/migrations/000_base_schema.sql

Needs SUPABASE_ACCESS_TOKEN, or falls back to the token in .mcp.json.
"""

import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def project_ref() -> str:
    """Resolve the project ref from the environment, or from .env.local."""
    env = os.environ.get("SUPABASE_PROJECT_REF")
    if env:
        return env.strip()
    path = os.path.join(ROOT, ".env.local")
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            line = line.strip().rstrip("\r")
            if line.startswith("NEXT_PUBLIC_SUPABASE_URL="):
                host = line.split("=", 1)[1].strip().split("//", 1)[-1]
                return host.split(".", 1)[0]
    sys.exit("Set SUPABASE_PROJECT_REF, or put NEXT_PUBLIC_SUPABASE_URL in .env.local")


REF = project_ref()


def token() -> str:
    tok = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if tok:
        return tok.strip()
    with open(os.path.join(ROOT, ".mcp.json")) as fh:
        cfg = json.load(fh)
    return cfg["mcpServers"]["supabase"]["env"]["SUPABASE_ACCESS_TOKEN"].strip()


PAT = token()


def q(sql: str):
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=json.dumps({"query": sql}).encode(),
        method="POST",
        headers={"Authorization": "Bearer " + PAT, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.loads(r.read())


def ident(name: str) -> str:
    return '"' + name.replace('"', '""') + '"'


def pg_array(value):
    """The Management API returns text[] columns as '{a,b}' strings, not lists."""
    if not value:
        return ["public"]
    if isinstance(value, list):
        return value
    s = str(value).strip().strip("{}")
    return [p.strip().strip('"') for p in s.split(",") if p.strip()] or ["public"]


out = []
w = out.append

# ---------------------------------------------------------------- header
w("-- 3D Marketplace — public schema")
w("--")
w("-- GENERATED FILE — do not hand-edit. Regenerate with:")
w("--   python3 scripts/dump-schema.py > db/migrations/000_base_schema.sql")
w("--")
w("-- Source: a live Supabase project, public schema only.")
w("--")
w("-- Purpose: the table definitions for models, model_files and 13 other core")
w("-- tables were never committed, which made this project impossible to rebuild")
w("-- from a fresh clone. See docs/INCIDENTS.md (INC-001).")
w("--")
w("-- Apply order matters: extensions -> enums -> tables -> constraints ->")
w("-- indexes -> foreign keys -> functions -> triggers -> views -> RLS/policies.")
w("")

# ---------------------------------------------------------------- extensions
exts = [r["extname"] for r in q(
    "select extname from pg_extension where extname <> 'plpgsql' order by 1")]
if exts:
    w("-- Extensions")
    for e in exts:
        w(f"create extension if not exists {ident(e)};")
    w("")

# ---------------------------------------------------------------- enums
enums = q("""
select t.typname as name,
       string_agg(quote_literal(e.enumlabel), ', ' order by e.enumsortorder) as vals
from pg_type t
join pg_enum e on e.enumtypid = t.oid
join pg_namespace n on n.oid = t.typnamespace
where n.nspname = 'public'
group by t.typname
order by t.typname
""")
if enums:
    w("-- Enums")
    for e in enums:
        w(f"create type public.{ident(e['name'])} as enum ({e['vals']});")
    w("")

# ---------------------------------------------------------------- tables
cols = q("""
select c.relname as table_name,
       a.attname as column_name,
       a.attnum,
       format_type(a.atttypid, a.atttypmod) as col_type,
       a.attnotnull,
       pg_get_expr(d.adbin, d.adrelid) as default_expr,
       a.attidentity,
       a.attgenerated
from pg_attribute a
join pg_class c on c.oid = a.attrelid
join pg_namespace n on n.oid = c.relnamespace
left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
where n.nspname = 'public'
  and c.relkind = 'r'
  and a.attnum > 0
  and not a.attisdropped
order by c.relname, a.attnum
""")

tables = {}
for r in cols:
    tables.setdefault(r["table_name"], []).append(r)

w("-- Tables (%d)" % len(tables))
for tname in sorted(tables):
    w(f"create table if not exists public.{ident(tname)} (")
    parts = []
    for c in tables[tname]:
        line = f"  {ident(c['column_name'])} {c['col_type']}"
        if c["attgenerated"] == "s":
            line += f" generated always as ({c['default_expr']}) stored"
        elif c["attidentity"] == "a":
            line += " generated always as identity"
        elif c["attidentity"] == "d":
            line += " generated by default as identity"
        elif c["default_expr"]:
            line += f" default {c['default_expr']}"
        if c["attnotnull"]:
            line += " not null"
        parts.append(line)
    w(",\n".join(parts))
    w(");")
    w("")

# ---------------------------------------------------------------- pk/unique/check
cons = q("""
select c.relname as table_name, con.conname as name, con.contype as kind,
       pg_get_constraintdef(con.oid) as def
from pg_constraint con
join pg_class c on c.oid = con.conrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and con.contype in ('p', 'u', 'c')
order by c.relname,
         case con.contype when 'p' then 0 when 'u' then 1 else 2 end,
         con.conname
""")
if cons:
    w("-- Primary keys, unique and check constraints (%d)" % len(cons))
    for c in cons:
        w(f"alter table public.{ident(c['table_name'])} "
          f"add constraint {ident(c['name'])} {c['def']};")
    w("")

# ---------------------------------------------------------------- indexes
idx = q("""
select c.relname as table_name, i.relname as index_name,
       pg_get_indexdef(ix.indexrelid) as def
from pg_index ix
join pg_class i on i.oid = ix.indexrelid
join pg_class c on c.oid = ix.indrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and not exists (select 1 from pg_constraint con where con.conindid = ix.indexrelid)
order by c.relname, i.relname
""")
if idx:
    w("-- Indexes not backing a constraint (%d)" % len(idx))
    for i in idx:
        w(i["def"] + ";")
    w("")

# ---------------------------------------------------------------- foreign keys last
fks = q("""
select c.relname as table_name, con.conname as name,
       pg_get_constraintdef(con.oid) as def
from pg_constraint con
join pg_class c on c.oid = con.conrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and con.contype = 'f'
order by c.relname, con.conname
""")
if fks:
    w("-- Foreign keys (%d) — added after every table exists" % len(fks))
    for f in fks:
        w(f"alter table public.{ident(f['table_name'])} "
          f"add constraint {ident(f['name'])} {f['def']};")
    w("")

# ---------------------------------------------------------------- functions
fns = q("""
select p.proname as name, pg_get_functiondef(p.oid) as def
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prokind = 'f'
order by p.proname
""")
w("-- Functions (%d)" % len(fns))
for f in fns:
    w(f["def"].rstrip().rstrip(";") + ";")
    w("")

# ---------------------------------------------------------------- triggers
trg = q("""
select c.relname as table_name, t.tgname as name, pg_get_triggerdef(t.oid) as def
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and not t.tgisinternal
order by c.relname, t.tgname
""")
if trg:
    w("-- Triggers (%d)" % len(trg))
    for t in trg:
        w(t["def"].rstrip().rstrip(";") + ";")
    w("")

# ---------------------------------------------------------------- views
views = q("""
select c.relname as name, pg_get_viewdef(c.oid, true) as def
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v'
order by c.relname
""")
if views:
    w("-- Views (%d). Ownership/grants are applied by Supabase tooling." % len(views))
    for v in views:
        w(f"create or replace view public.{ident(v['name'])} as{v['def'].rstrip()}")
        w("")

# ---------------------------------------------------------------- rls + policies
rls = q("""
select c.relname as table_name, c.relrowsecurity as enabled,
       c.relforcerowsecurity as forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname
""")
w("-- Row level security")
for r in rls:
    if r["enabled"]:
        w(f"alter table public.{ident(r['table_name'])} enable row level security;")
    if r["forced"]:
        w(f"alter table public.{ident(r['table_name'])} force row level security;")
w("")

pol = q("""
select tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname
""")
w("-- Policies (%d)" % len(pol))
for p in pol:
    roles = ", ".join(
        "public" if r == "public" else ident(r) for r in pg_array(p["roles"])
    )
    stmt = (
        f'create policy {ident(p["policyname"])} on public.{ident(p["tablename"])} '
        f'as {p["permissive"]} for {p["cmd"].lower()} to {roles}'
    )
    if p["qual"]:
        stmt += f" using ({p['qual']})"
    if p["with_check"]:
        stmt += f" with check ({p['with_check']})"
    w(stmt + ";")
w("")

sys.stdout.write("\n".join(out) + "\n")
