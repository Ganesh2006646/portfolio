#!/usr/bin/env python3
"""
Rebuild and sync data/vectors.json using Gemini gemini-embedding-2 (3072-dim).

- Drops blocked/stale/noisy legacy chunks from data/vectors.json (matching api/rag-retriever.js).
- Embeds all verified entries from data/kb_updates.json via Gemini API.
- Merges them cleanly into data/vectors.json without duplicating chunk IDs.

Usage:
    # Option 1: Put GEMINI_API_KEY=your_key inside d:/portfolio/.env (gitignored)
    python scripts/update_vectors.py

    # Option 2: Pass via environment variable in PowerShell
    $env:GEMINI_API_KEY="your_key"; python scripts/update_vectors.py

    # Preview what will be removed/embedded without calling the API
    python scripts/update_vectors.py --dry-run
"""

import argparse
import hashlib
import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VECTORS_PATH = ROOT / "data" / "vectors.json"
KB_UPDATES_PATH = ROOT / "data" / "kb_updates.json"
ENV_PATH = ROOT / ".env"

EMBEDDING_MODEL = "gemini-embedding-2"
EXPECTED_DIM = 3072

BLOCKED_CHUNK_PATTERN = re.compile(
    r"\b(bizfirst|browserhub|sanatan|sanatanseva|unlox|ai\s*pioneers|henry\s*harvin|"
    r"codsoft_task1|ganeshgiridhar\.dev|iccct|iccct2027|research\s*paper|manuscript|"
    r"first\s*author|co-author|ieee\s*figure|pathways\s*to\s*sustainable|20\s*ieee|"
    r"ai\s*for\s*good\s*initiative|1st\s*place.*dispute|2nd\s*place.*rice|3rd\s*place.*flip)\b",
    re.I,
)
BLOCKED_NOISE_CHUNK_IDS = re.compile(
    r"^(?:li_media_|li_follows_|li_reg_|li_phone_|parent_linkedin_00[2345]$|"
    r"portfolio_nav_00[2567]$|parent_portfolio_links_001$)"
)


def is_blocked_chunk(payload: dict) -> bool:
    if not payload:
        return True
    if payload.get("chunk_type") == "canonical" or payload.get("source") == "data/kb_updates.json":
        return False
    cid = str(payload.get("chunk_id", ""))
    if BLOCKED_NOISE_CHUNK_IDS.search(cid):
        return True

    hay = f"{cid} {payload.get('context_header', '')} {payload.get('content', '')}"
    if BLOCKED_CHUNK_PATTERN.search(hay):
        return True
    if re.search(r"\b(8\.4|8\.36)\b", hay) and re.search(r"\b(cgpa|gpa)\b", hay, re.I):
        return True
    if re.search(r"\b(second|2nd)[-\s]year\b", hay, re.I):
        return True
    if re.search(r"jul\s*2026\s*[—–-]\s*present.*swasti", hay, re.I):
        return True
    return False


def load_api_key() -> str:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if key:
        return key
    if ENV_PATH.exists():
        for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "GEMINI_API_KEY":
                return v.strip().strip('"').strip("'")
    return ""


def get_embedding(text: str, api_key: str) -> list[float]:
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{EMBEDDING_MODEL}:embedContent?key={api_key}"
    )
    payload = {
        "model": f"models/{EMBEDDING_MODEL}",
        "content": {"parts": [{"text": text}]},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                data = json.loads(res.read().decode("utf-8"))
                vec = data["embedding"]["values"]
                if len(vec) != EXPECTED_DIM:
                    raise ValueError(f"Expected {EXPECTED_DIM}-dim vector, got {len(vec)}")
                return vec
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="replace")
            if e.code == 429:
                wait = (2 ** attempt) + 1
                print(f"    Rate limit (429), retrying in {wait}s...")
                time.sleep(wait)
                continue
            raise RuntimeError(f"Gemini Embedding API HTTP {e.code}: {body}") from e
    raise RuntimeError("Failed to generate embedding after 5 attempts.")


def format_kb_embedding_text(entry: dict) -> str:
    tags = ", ".join(entry.get("tags", []))
    return f"{entry.get('context_header', '')}\nTags: {tags}\n{entry.get('content', '')}"


def main():
    parser = argparse.ArgumentParser(description="Update data/vectors.json with clean & latest RAG data.")
    parser.add_argument("--dry-run", action="store_true", help="Inspect changes without calling Gemini API or writing files.")
    parser.add_argument("--force", action="store_true", help="Re-embed all kb_updates.json entries even if already cached with matching hash.")
    args = parser.parse_args()

    vectors = json.loads(VECTORS_PATH.read_text(encoding="utf-8"))
    kb_updates = json.loads(KB_UPDATES_PATH.read_text(encoding="utf-8"))

    kb_ids = {entry["id"] for entry in kb_updates}

    kept_vectors = []
    existing_kb_cache = {}
    blocked_count = 0

    for item in vectors:
        payload = item.get("payload", {})
        cid = payload.get("chunk_id", item.get("id", ""))
        if cid in kb_ids:
            existing_kb_cache[cid] = item
            continue
        if is_blocked_chunk(payload):
            blocked_count += 1
            continue
        kept_vectors.append(item)

    print(f"[AUDIT] Existing vectors: {len(vectors)} | Dropped blocked/stale: {blocked_count} | Clean legacy kept: {len(kept_vectors)}")
    print(f"[SYNC]  kb_updates.json entries to sync: {len(kb_updates)}")

    if args.dry_run:
        to_embed = []
        for entry in kb_updates:
            cid = entry["id"]
            text_hash = hashlib.sha256(format_kb_embedding_text(entry).encode("utf-8")).hexdigest()[:16]
            cached = existing_kb_cache.get(cid)
            if not args.force and cached and cached.get("payload", {}).get("content_hash") == text_hash:
                continue
            to_embed.append(cid)
        print(f"[DRY-RUN] Would embed {len(to_embed)} kb_updates chunks and write {len(kept_vectors) + len(kb_updates)} total chunks.")
        return

    api_key = load_api_key()
    if not api_key:
        raise SystemExit(
            "Missing GEMINI_API_KEY. Put GEMINI_API_KEY=... in .env (gitignored) or set $env:GEMINI_API_KEY before running."
        )

    synced_kb_vectors = []
    for idx, entry in enumerate(kb_updates, 1):
        cid = entry["id"]
        embed_text = format_kb_embedding_text(entry)
        text_hash = hashlib.sha256(embed_text.encode("utf-8")).hexdigest()[:16]
        cached = existing_kb_cache.get(cid)

        if not args.force and cached and cached.get("payload", {}).get("content_hash") == text_hash and len(cached.get("vector", [])) == EXPECTED_DIM:
            print(f"  ({idx}/{len(kb_updates)}) Cached: {cid}")
            synced_kb_vectors.append(cached)
            continue

        print(f"  ({idx}/{len(kb_updates)}) Embedding: {cid}...", end="", flush=True)
        vec = get_embedding(embed_text, api_key)
        print(" OK")

        synced_kb_vectors.append({
            "id": cid,
            "vector": vec,
            "payload": {
                "chunk_id": cid,
                "source": "data/kb_updates.json",
                "category": entry.get("category", "general"),
                "subcategory": cid,
                "content": entry.get("content", ""),
                "context_header": entry.get("context_header", ""),
                "importance": entry.get("importance", 9),
                "tags": entry.get("tags", []),
                "chunk_type": "canonical",
                "child_chunk_ids": [],
                "content_hash": text_hash,
            },
        })
        time.sleep(0.35)

    final_vectors = synced_kb_vectors + kept_vectors

    tmp_path = VECTORS_PATH.with_suffix(".json.tmp")
    tmp_path.write_text(json.dumps(final_vectors, ensure_ascii=False), encoding="utf-8")
    tmp_path.replace(VECTORS_PATH)

    print(f"[DONE] Wrote {len(final_vectors)} verified {EXPECTED_DIM}-dim vectors to {VECTORS_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
