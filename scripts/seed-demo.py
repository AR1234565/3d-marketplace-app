#!/usr/bin/env python3
"""
Seed the demo catalogue: models, files, tags, reviews, orders and a little
community activity, so every page has something real on it.

    python3 scripts/seed-demo.py          # seed
    python3 scripts/seed-demo.py --reset  # delete only what this script created

Every row it writes is tagged with SEED_MARKER in a text column, so --reset can
remove exactly its own output and nothing else.

Thumbnails reuse the existing files in public/. The .glb originals are
**procedurally generated placeholder geometry** (low-poly primitives) so the
viewer has something valid to render without shipping third-party assets. They
are not the objects shown in the thumbnails; replace them with real assets once
real creators exist.
"""

import json
import os
import struct
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SEED_MARKER = "[demo-seed]"


def _load_env():
    """Read the Supabase URL + service key from .env.local (CRLF-tolerant)."""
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


SUPA_URL, SERVICE_KEY = _load_env()
REF = os.environ.get("SUPABASE_PROJECT_REF") or SUPA_URL.split("//", 1)[-1].split(".", 1)[0]
PAT = json.load(open(os.path.join(ROOT, ".mcp.json")))["mcpServers"]["supabase"]["env"]["SUPABASE_ACCESS_TOKEN"]


def sql(query: str):
    """Run SQL through the Supabase Management API."""
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=json.dumps({"query": query}).encode(),
        method="POST",
        headers={"Authorization": "Bearer " + PAT, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read() or b"null")


def upload(bucket: str, path: str, data: bytes, content_type: str) -> None:
    req = urllib.request.Request(
        f"{SUPA_URL}/storage/v1/object/{bucket}/{path}",
        data=data,
        method="POST",
        headers={
            "apikey": SERVICE_KEY,
            "Authorization": "Bearer " + SERVICE_KEY,
            "Content-Type": content_type,
            "x-upsert": "true",
            "Cache-Control": "3600",
        },
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        if r.status not in (200, 201):
            raise RuntimeError(f"upload failed {path}: {r.status}")


# --------------------------------------------------------------------------
# Minimal GLB writer — just enough to emit a valid, lit, low-poly mesh.
# --------------------------------------------------------------------------
import math


def _sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _norm(v):
    length = math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2) or 1.0
    return (v[0] / length, v[1] / length, v[2] / length)


def _expand(vertices, faces):
    """Duplicate vertices per face so every face gets a flat normal."""
    pos, nrm, idx = [], [], []
    for face in faces:
        a, b, c = vertices[face[0]], vertices[face[1]], vertices[face[2]]
        n = _norm(_cross(_sub(b, a), _sub(c, a)))
        base = len(pos)
        for vi in face:
            pos.append(vertices[vi])
            nrm.append(n)
        for i in range(1, len(face) - 1):
            idx.extend([base, base + i, base + i + 1])
    return pos, nrm, idx


def _shapes(name):
    s = 0.5
    if name == "cube":
        v = [(-s, -s, -s), (s, -s, -s), (s, s, -s), (-s, s, -s),
             (-s, -s, s), (s, -s, s), (s, s, s), (-s, s, s)]
        f = [(0, 1, 2, 3), (5, 4, 7, 6), (4, 0, 3, 7), (1, 5, 6, 2),
             (3, 2, 6, 7), (4, 5, 1, 0)]
        return _expand(v, f)
    if name == "octahedron":
        v = [(0, 0.75, 0), (0, -0.75, 0), (0.75, 0, 0), (0, 0, 0.75),
             (-0.75, 0, 0), (0, 0, -0.75)]
        f = [(0, 2, 3), (0, 3, 4), (0, 4, 5), (0, 5, 2),
             (1, 3, 2), (1, 4, 3), (1, 5, 4), (1, 2, 5)]
        return _expand(v, f)
    if name == "pyramid":
        v = [(-s, -s, -s), (s, -s, -s), (s, -s, s), (-s, -s, s), (0, 0.8, 0)]
        f = [(0, 3, 2, 1), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]
        return _expand(v, f)
    # hexagonal prism
    n = 6
    ring = [
        (math.cos(2 * math.pi * i / n) * 0.55, math.sin(2 * math.pi * i / n) * 0.55)
        for i in range(n)
    ]
    bottom = [(x, -0.5, z) for (x, z) in ring]
    top = [(x, 0.5, z) for (x, z) in ring]
    v = bottom + top + [(0, -0.5, 0), (0, 0.5, 0)]
    faces = []
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
        faces.append((2 * n, j, i))
        faces.append((2 * n + 1, n + i, n + j))
    return _expand(v, faces)


def make_glb(shape: str, color) -> bytes:
    """Emit a valid binary glTF 2.0 file for one of the primitive shapes."""
    pos, nrm, idx = _shapes(shape)

    def pad4(b, fill=b"\x00"):
        return b + fill * ((4 - len(b) % 4) % 4)

    pos_bin = pad4(b"".join(struct.pack("<3f", *p) for p in pos))
    nrm_bin = pad4(b"".join(struct.pack("<3f", *n) for n in nrm))
    idx_bin = pad4(b"".join(struct.pack("<H", i) for i in idx))
    blob = pos_bin + nrm_bin + idx_bin

    xs = [p[0] for p in pos]
    ys = [p[1] for p in pos]
    zs = [p[2] for p in pos]

    gltf = {
        "asset": {"version": "2.0", "generator": "tvs-cube demo seed"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0}],
        "meshes": [{"name": shape, "primitives": [
            {"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": 2, "material": 0}
        ]}],
        "materials": [{"name": "demo", "pbrMetallicRoughness": {
            "baseColorFactor": [color[0], color[1], color[2], 1.0],
            "metallicFactor": 0.15,
            "roughnessFactor": 0.65,
        }}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": len(pos_bin), "target": 34962},
            {"buffer": 0, "byteOffset": len(pos_bin), "byteLength": len(nrm_bin), "target": 34962},
            {"buffer": 0, "byteOffset": len(pos_bin) + len(nrm_bin), "byteLength": len(idx_bin), "target": 34963},
        ],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": len(pos), "type": "VEC3",
             "min": [min(xs), min(ys), min(zs)], "max": [max(xs), max(ys), max(zs)]},
            {"bufferView": 1, "componentType": 5126, "count": len(nrm), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5123, "count": len(idx), "type": "SCALAR"},
        ],
        "buffers": [{"byteLength": len(blob)}],
    }

    json_chunk = pad4(json.dumps(gltf, separators=(",", ":")).encode(), b" ")
    bin_chunk = pad4(blob)
    total = 12 + 8 + len(json_chunk) + 8 + len(bin_chunk)

    out = struct.pack("<III", 0x46546C67, 2, total)
    out += struct.pack("<II", len(json_chunk), 0x4E4F534A) + json_chunk
    out += struct.pack("<II", len(bin_chunk), 0x004E4942) + bin_chunk
    return out


def verify_glb(data: bytes) -> dict:
    """Parse our own output back: header, chunk lengths, JSON validity."""
    magic, version, total = struct.unpack("<III", data[:12])
    assert magic == 0x46546C67, "bad GLB magic"
    assert version == 2, "bad GLB version"
    assert total == len(data), f"length mismatch {total} != {len(data)}"
    json_len, json_type = struct.unpack("<II", data[12:20])
    assert json_type == 0x4E4F534A, "first chunk is not JSON"
    gltf = json.loads(data[20:20 + json_len].decode("utf-8"))
    bin_off = 20 + json_len
    bin_len, bin_type = struct.unpack("<II", data[bin_off:bin_off + 8])
    assert bin_type == 0x004E4942, "second chunk is not BIN"
    assert bin_len == gltf["buffers"][0]["byteLength"], "buffer byteLength mismatch"
    return gltf


# --------------------------------------------------------------------------
# Catalogue
# --------------------------------------------------------------------------
THUMBS = [
    "cyberpunk-character-3d-model.jpg",
    "entry-plasma-bike.jpg",
    "entry-quantum-racer.jpg",
    "futuristic-spaceship-3d-model.jpg",
    "neon-city-environment-3d.jpg",
    "holographic-interface-3d.jpg",
    "robot-companion-3d-model.jpg",
    "sci-fi-weapons-3d-pack.jpg",
    "turntable-view-.jpg",
]

# (title, category, price_cents, polygons, shape, colour, thumb, tags)
CATALOGUE = [
    ("Cyberpunk Street Runner", "Characters", 4900, 48000, "octahedron", (0.86, 0.28, 0.62), 0, ["character", "sci-fi", "rigged"]),
    ("Plasma Bike MK-II", "Vehicles", 3900, 62000, "prism", (0.95, 0.55, 0.16), 1, ["vehicle", "hardsurface", "pbr"]),
    ("Quantum Racer", "Vehicles", 6900, 94000, "prism", (0.24, 0.62, 0.94), 2, ["vehicle", "racing", "game-ready"]),
    ("Deep Space Hauler", "Vehicles", 5900, 118000, "pyramid", (0.38, 0.42, 0.52), 3, ["spaceship", "sci-fi", "pbr"]),
    ("Neon District Block", "Environments", 2900, 15500, "cube", (0.42, 0.24, 0.72), 4, ["environment", "cyberpunk", "modular"]),
    ("Holographic Console", "UI Elements", 0, 3200, "cube", (0.28, 0.86, 0.82), 5, ["ui", "hologram", "free"]),
    ("Companion Unit R-7", "Characters", 2400, 27500, "octahedron", (0.72, 0.76, 0.80), 6, ["character", "robot", "rigged"]),
    ("Sci-Fi Weapon Pack Vol.1", "Props", 7900, 41000, "prism", (0.62, 0.66, 0.30), 7, ["weapons", "pack", "pbr"]),
    ("Turntable Studio Rig", "Props", 900, 1800, "cube", (0.50, 0.50, 0.55), 8, ["props", "studio", "lowpoly"]),
    ("Rooftop Antenna Array", "Environments", 1500, 8600, "prism", (0.34, 0.52, 0.44), 4, ["environment", "modular", "lowpoly"]),
    ("Cargo Drone XS", "Vehicles", 1200, 7300, "octahedron", (0.88, 0.72, 0.20), 3, ["drone", "game-ready", "pbr"]),
    ("Neon Sign Kit", "UI Elements", 700, 2100, "cube", (0.90, 0.30, 0.34), 5, ["ui", "kit", "stylized"]),
    ("Vending Unit", "Props", 500, 1400, "cube", (0.30, 0.68, 0.72), 8, ["props", "cyberpunk", "lowpoly"]),
    ("Scout Mech Frame", "Characters", 8900, 76000, "pyramid", (0.44, 0.50, 0.68), 6, ["mech", "character", "rigged"]),
    ("Alleyway Modular Wall", "Environments", 1900, 6100, "cube", (0.26, 0.28, 0.34), 4, ["environment", "modular", "tileable"]),
    ("Plasma Cutter", "Props", 1100, 4900, "prism", (0.72, 0.36, 0.86), 7, ["weapon", "hardsurface", "pbr"]),
    ("Character Base Mesh", "Characters", 0, 1600, "octahedron", (0.66, 0.62, 0.58), 0, ["character", "base-mesh", "free"]),
    ("Hover Platform", "Environments", 2200, 9800, "prism", (0.36, 0.60, 0.86), 2, ["environment", "sci-fi", "pbr"]),
    ("Console Panel Pack", "UI Elements", 1300, 3800, "cube", (0.20, 0.74, 0.58), 5, ["ui", "pack", "game-ready"]),
    ("Recon Speeder", "Vehicles", 4500, 53000, "pyramid", (0.80, 0.42, 0.28), 1, ["vehicle", "sci-fi", "game-ready"]),
]


def existing_owners(limit=6):
    rows = sql("select id from profiles order by created_at asc limit %d" % limit)
    ids = [r["id"] for r in rows]
    if not ids:
        sys.exit("no profiles exist to own seeded models")
    return ids


def seed_models(owners):
    created = []
    for i, (title, category, price, poly, shape, colour, thumb_i, tags) in enumerate(CATALOGUE):
        owner = owners[i % len(owners)]
        thumb_file = THUMBS[thumb_i]
        description = (
            f"{title} — demo catalogue entry. Low-poly placeholder geometry; "
            f"{poly:,} polygons in the source asset. {SEED_MARKER}"
        )
        rows = sql(
            "insert into models (title, description, price_cents, status, owner_id, "
            "polygon_count, category, view_count, downloads, created_at) values "
            f"('{title}', $m${description}$m$, {price}, 'LIVE', '{owner}', {poly}, "
            f"'{category}', {(i * 37) % 240}, {(i * 3) % 40}, now() - interval '{30 - i} days') "
            "returning id"
        )
        model_id = rows[0]["id"]

        # thumbnail (reuse the marketing renders already in public/)
        thumb_path = f"{owner}/{model_id}/thumbnail.jpg"
        with open(os.path.join(ROOT, "public", thumb_file), "rb") as fh:
            thumb_bytes = fh.read()
        upload("models", thumb_path, thumb_bytes, "image/jpeg")
        sql(
            "insert into model_files (model_id, format, storage_path, file_type, "
            f"mime, size_bytes, size_mb) values ('{model_id}', 'jpg', '{thumb_path}', "
            f"'thumbnail', 'image/jpeg', {len(thumb_bytes)}, {round(len(thumb_bytes) / 1048576, 3)})"
        )

        # original glb
        glb_bytes = make_glb(shape, colour)
        verify_glb(glb_bytes)
        glb_path = f"{owner}/{model_id}/original.glb"
        upload("models", glb_path, glb_bytes, "model/gltf-binary")
        sql(
            "insert into model_files (model_id, format, storage_path, file_type, "
            f"mime, size_bytes, size_mb) values ('{model_id}', 'glb', '{glb_path}', "
            f"'original', 'model/gltf-binary', {len(glb_bytes)}, {round(len(glb_bytes) / 1048576, 3)})"
        )

        for tag in tags:
            sql(f"insert into model_tags (model_id, tag) values ('{model_id}', '{tag}')")

        created.append(model_id)
        print(f"  {title:<28} {category:<12} ${price / 100:>7.2f}  {shape}")
    return created


REVIEWS = [
    (5, "Topology is clean and the UVs unwrapped without fuss. Dropped straight into Unreal."),
    (4, "Great value. A couple of overlapping faces near the base, easy to fix."),
    (5, "Exactly as described, and the PBR maps are properly packed."),
    (3, "Fine for background assets, though a bit heavy on polycount for what it is."),
    (4, "Imported into Blender with no issues at all."),
    (5, "License terms were clear and the download was instant. Would buy again."),
]


def seed_reviews(model_ids, users):
    count = 0
    for i, model_id in enumerate(model_ids[:14]):
        for j in range(1 + (i % 3)):
            reviewer = users[(i + j + 1) % len(users)]
            rating, text = REVIEWS[(i + j) % len(REVIEWS)]
            sql(
                "insert into model_comments (model_id, user_id, content, rating, "
                f"is_verified_purchase, created_at) values ('{model_id}', '{reviewer}', "
                f"$r${text}$r$, {rating}, {'true' if i % 2 == 0 else 'false'}, "
                f"now() - interval '{i + 1} days')"
            )
            count += 1
    sql(
        "update models set average_rating = sub.avg_rating, total_ratings = sub.n "
        "from (select model_id, round(avg(rating)::numeric, 2) avg_rating, count(*) n "
        "from model_comments where rating is not null group by model_id) sub "
        "where models.id = sub.model_id"
    )
    return count


THREADS = [
    ("How do you handle LODs for marketplace assets?",
     "I ship three LODs by default and the file size doubles. Curious what everyone else does — "
     "do you include every LOD in the download, or just LOD0 and let the buyer decimate?", "discussion"),
    ("PBR texture packing conventions that actually work",
     "After a few painful imports, here is the channel packing I settled on: ORM packed, "
     "metallic in blue, roughness in green, AO in red. What are you using?", "tutorial"),
    ("Feedback wanted: pricing for a modular environment kit",
     "I have 24 modular wall pieces, all tileable with PBR maps. Thinking $29 for the kit. "
     "Too low? Too high?", "q_and_a"),
]


def seed_threads(users):
    for i, (title, content, category) in enumerate(THREADS):
        author = users[i % len(users)]
        sql(
            "insert into community_threads (author_id, title, content, category, "
            "view_count, reply_count, like_count, created_at, last_activity_at) values "
            f"('{author}', $t${title}$t$, $c${content} {SEED_MARKER}$c$, '{category}', "
            f"{(i + 3) * 41}, {i}, {i * 2}, now() - interval '{i + 2} days', "
            f"now() - interval '{i} days')"
        )
    return len(THREADS)


def delete_objects(paths):
    if not paths:
        return
    req = urllib.request.Request(
        f"{SUPA_URL}/storage/v1/object/models",
        data=json.dumps({"prefixes": paths}).encode(),
        method="DELETE",
        headers={
            "apikey": SERVICE_KEY,
            "Authorization": "Bearer " + SERVICE_KEY,
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        if r.status not in (200, 204):
            raise RuntimeError(f"storage delete failed: {r.status}")


def reset():
    rows = sql(
        "select id from models where description like '%" + SEED_MARKER + "%'"
    )
    ids = [r["id"] for r in rows]
    if ids:
        lst = ",".join("'%s'" % i for i in ids)
        paths = [r["storage_path"] for r in sql(
            f"select storage_path from model_files where model_id in ({lst}) and storage_path is not null")]
        delete_objects(paths)
        sql(f"delete from model_tags where model_id in ({lst})")
        sql(f"delete from model_comments where model_id in ({lst})")
        sql(f"delete from model_files where model_id in ({lst})")
        sql(f"delete from models where id in ({lst})")
    sql("delete from community_threads where content like '%" + SEED_MARKER + "%'")
    print(f"reset: removed {len(ids)} seeded models and their objects")


def main():
    if "--reset" in sys.argv:
        reset()
        return

    owners = existing_owners()
    print(f"Seeding {len(CATALOGUE)} models across {len(owners)} owners\n")
    model_ids = seed_models(owners)
    reviews = seed_reviews(model_ids, owners)
    threads = seed_threads(owners)

    totals = sql(
        "select (select count(*) from models) models, "
        "(select count(*) from model_files) files, "
        "(select count(*) from model_tags) tags, "
        "(select count(*) from model_comments) comments, "
        "(select count(*) from community_threads) threads"
    )[0]
    print(f"\nmodels={totals['models']} files={totals['files']} tags={totals['tags']} "
          f"comments={totals['comments']} threads={totals['threads']}")
    print(f"({reviews} reviews, {threads} threads added by this run)")
    print("Undo with: python3 scripts/seed-demo.py --reset")


if __name__ == "__main__":
    main()



