#!/usr/bin/env python3
# helper-version: 1.9.27
"""Helper for the custom.synthesis-control connector.

Status: connected 17. 12. 2026 to production Control 1.20.13
with a read-only agent token (all projects, writeEnabled false).
Read commands plus the message mailbox relay; admin writes need
Control 1.20.14 deployed and a token with admin:write. Server policy
in Control is the authority, this doc is only a soft layer. See
~/workspace/vibecoding/control-audit-struktury-2026-12-16/KONEKTOR-CONTROL-NAVRH.md

The credential is never read by this script. After the user approves
the design and connects the account, Muse stores an agent token for
Sofie in its secure connection store and this helper only attaches
the surrogate that dynamic_credentials.py returns. Muse swaps in the
real token only on an approved https request to the registered host.

Offline checks that need no credential:
  control.py --help
  control.py status --dry-run
  control.py projects --mock
"""

from __future__ import annotations

import argparse
import base64
import datetime
import gzip
import hashlib
import json
import mimetypes
import os
import re
import stat
import sys
import tempfile
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import uuid

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

CONNECTION = "custom.synthesis-control"
HOST = "control.tatovacesta.cz"
BASE_URL = f"https://{HOST}"

# Verze helperu; musí sedět s hlavičkou "# helper-version:" nahoře.
# Zastaralá kopie u kolegy se pozná porovnáním této verze s manifestem
# (helper-version --check / helper-update --check), ne podle data souboru.
HELPER_VERSION = "1.9.27"
HELPER_MAX_BYTES = 2 * 1024 * 1024
# Zdroj samoaktualizace. Control endpointy jsou kontrakt pro serverovou
# stranu; dokud nejsou nasazené, helper-update spadne na úložiště
# (MinIO přes Control API, klíče helper/manifest.json a helper/control.py).
HELPER_SOURCES = {
    "control": ("/v1/agent/helper/manifest", "/v1/agent/helper/control.py"),
    "storage": ("/v1/agent/storage/helper/manifest.json",
                "/v1/agent/storage/helper/control.py"),
}
_HELPER_VERSION_RE = re.compile(
    rb"^#\s*helper-version:\s*([0-9]+(?:\.[0-9]+)*)\s*$", re.MULTILINE)


def parse_helper_version(data: bytes):
    """Verze z hlavičky staženého helperu, nebo None."""
    head = data[:4096]
    match = _HELPER_VERSION_RE.search(head)
    return match.group(1).decode() if match else None


def version_tuple(version: str):
    return tuple(int(part) for part in str(version).lstrip("v").split("."))


def verify_helper_download(data: bytes, manifest: dict) -> str:
    """Ověří stažený helper proti manifestu; vrátí jeho verzi.

    Bez shody SHA-256, verze v hlavičce a platné syntaxe se nic
    nenahrazuje (fail-closed).
    """
    if not data or len(data) > HELPER_MAX_BYTES:
        raise SystemExit("helper-update: stažený soubor má nepřípustnou velikost")
    expected_sha = str(manifest.get("sha256") or "").lower()
    if not re.fullmatch(r"[0-9a-f]{64}", expected_sha):
        raise SystemExit("helper-update: manifest nemá platný sha256, odmítám")
    actual_sha = hashlib.sha256(data).hexdigest()
    if actual_sha != expected_sha:
        raise SystemExit(
            f"helper-update: SHA-256 nesedí (manifest {expected_sha}, "
            f"staženo {actual_sha}), nic nenahrazuji")
    if manifest.get("sizeBytes") is not None and \
            int(manifest["sizeBytes"]) != len(data):
        raise SystemExit("helper-update: velikost nesedí s manifestem")
    if not data.startswith(b"#!/usr/bin/env python3"):
        raise SystemExit("helper-update: stažený soubor není tento helper")
    version = parse_helper_version(data)
    if not version:
        raise SystemExit("helper-update: v hlavičce chybí helper-version")
    if str(manifest.get("version") or "") != version:
        raise SystemExit(
            "helper-update: verze v hlavičce nesedí s manifestem "
            f"({version} != {manifest.get('version')})")
    if b"custom.synthesis-control" not in data:
        raise SystemExit("helper-update: chybí značka konektoru")
    try:
        compile(data.decode("utf-8"), "control.py", "exec")
    except (SyntaxError, UnicodeDecodeError) as error:
        raise SystemExit(f"helper-update: stažený helper nejde přeložit: {error}")
    return version


def apply_helper_update(data: bytes, target: str, old_version: str) -> str:
    """Atomicky nahradí target; vrátí cestu zálohy staré kopie."""
    target = os.path.abspath(target)
    directory = os.path.dirname(target) or "."
    backup = f"{target}.bak-{old_version}"
    with open(target, "rb") as fh:
        old_data = fh.read()
    fd, tmp = tempfile.mkstemp(dir=directory, prefix=".control.py.", suffix=".tmp")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
            fh.flush()
            os.fsync(fh.fileno())
        try:
            mode = stat.S_IMODE(os.stat(target).st_mode)
        except OSError:
            mode = 0o755
        os.chmod(tmp, mode | 0o100)
        with open(backup, "wb") as fh:
            fh.write(old_data)
        os.replace(tmp, target)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
    return backup


def _helper_fetch(url: str, args) -> bytes:
    request = urllib.request.Request(url, method="GET")
    request.add_header("Accept", "application/json, text/x-python")
    if args.local_token_env:
        if not url.startswith("http://127.0.0.1"):
            raise SystemExit(
                "--local-token-env is allowed only with "
                "--base-url http://127.0.0.1:<port>")
        token = os.environ.get(args.local_token_env, "")
        if not token:
            raise SystemExit("local test token env var is empty")
        request.add_header("Authorization", f"Bearer {token}")
    elif not args.base_url:
        add_surrogate_to_request(request, CONNECTION, allowed_hosts=[HOST])
    with urllib.request.build_opener(NoRedirect()).open(
            request, timeout=60) as response:
        return response.read(HELPER_MAX_BYTES + 1)


def _helper_manifest_and_data(args):
    """Vrátí (manifest, data|None, zdroj). Data jen když nejsou --check."""
    if args.manifest_file:
        with open(args.manifest_file, "rb") as fh:
            manifest = json.loads(fh.read().decode("utf-8"))
        data = None
        if args.helper_file:
            with open(args.helper_file, "rb") as fh:
                data = fh.read()
        return manifest, data, "file"
    base = args.base_url.rstrip("/") if args.base_url else BASE_URL
    sources = [args.update_source] if args.update_source else ["control", "storage"]
    errors = []
    for source in sources:
        manifest_path, file_path = HELPER_SOURCES[source]
        try:
            raw = _helper_fetch(base + manifest_path, args)
            manifest = json.loads(raw.decode("utf-8"))
            if isinstance(manifest, dict) and isinstance(
                    manifest.get("helper"), dict):
                manifest = manifest["helper"]
            data = None
            if not args.check:
                data = _helper_fetch(base + file_path, args)
            return manifest, data, source
        except (urllib.error.URLError, RuntimeError, ValueError) as error:
            errors.append(f"{source}: {error}")
    raise SystemExit(
        "helper-update: aktuální helper se nepodařilo stáhnout ("
        + "; ".join(errors) + "). Serverová strana zatím nemusí být "
        "nasazená; nic jsem nenahradil.")


def helper_version_command(args) -> int:
    target = os.path.abspath(args.target or __file__)
    with open(target, "rb") as fh:
        own = fh.read()
    own_version = parse_helper_version(own) or HELPER_VERSION
    result = {
        "ok": True,
        "helperVersion": own_version,
        "path": target,
        "sha256": hashlib.sha256(own).hexdigest(),
        "sizeBytes": len(own),
    }
    if args.check or args.manifest_file:
        manifest, _data, source = _helper_manifest_and_data(
            _check_args(args))
        latest = str(manifest.get("version") or "")
        result.update({
            "latestVersion": latest or None,
            "source": source,
            "upToDate": bool(latest) and
            version_tuple(own_version) >= version_tuple(latest),
            "stale": bool(latest) and
            version_tuple(own_version) < version_tuple(latest),
        })
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


def _check_args(args):
    """Kopie args pro pouhou kontrolu manifestu (bez stažení souboru)."""
    import copy
    clone = copy.copy(args)
    clone.check = True
    return clone


def helper_update_command(args) -> int:
    target = os.path.abspath(args.target or __file__)
    with open(target, "rb") as fh:
        own = fh.read()
    own_version = parse_helper_version(own) or HELPER_VERSION
    manifest, data, source = _helper_manifest_and_data(args)
    latest = str(manifest.get("version") or "")
    if not latest:
        raise SystemExit("helper-update: manifest nemá version")
    stale = version_tuple(own_version) < version_tuple(latest)
    result = {
        "ok": True,
        "source": source,
        "currentVersion": own_version,
        "latestVersion": latest,
        "stale": stale,
        "path": target,
    }
    if args.check or args.dry_run:
        result["action"] = "check-only"
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    if data is None:
        raise SystemExit(
            "helper-update: chybí stažený soubor "
            "(u --manifest-file přidej --helper-file)")
    new_version = verify_helper_download(data, manifest)
    if not stale and not args.force:
        result.update({
            "action": "none",
            "note": "kopie je aktuální; --force vynutí náhradu "
                    "(i downgrade) po ověření SHA-256",
        })
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    backup = apply_helper_update(data, target, own_version)
    with open(target, "rb") as fh:
        installed = fh.read()
    if hashlib.sha256(installed).hexdigest() != \
            hashlib.sha256(data).hexdigest() or \
            parse_helper_version(installed) != new_version:
        raise SystemExit(
            "helper-update: náhrada se neověřila zpětným čtením; "
            f"záloha staré kopie je {backup}")
    result.update({
        "action": "updated",
        "installedVersion": new_version,
        "sha256": hashlib.sha256(installed).hexdigest(),
        "backup": backup,
    })
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


def build_wiki_write_payload(args):
    """Payload pro wiki-write: úprava/vytvoření jednoho článku."""
    body = args.body
    if getattr(args, "body_file", None):
        with open(args.body_file, encoding="utf-8") as fh:
            body = fh.read()
    if not args.title or body is None or body == "":
        raise SystemExit(
            "wiki-write needs --title and --body or --body-file")
    article = {"title": args.title, "body": body}
    if args.slug:
        article["slug"] = args.slug
    for key, val in (("project", args.project),
                     ("category", args.category),
                     ("source", args.source),
                     ("note", args.note)):
        if val:
            article[key] = val
    if args.tag:
        article["tags"] = [t.strip() for t in args.tag.split(",")
                           if t.strip()]
    return {"articles": [article]}


def filter_task_locks(result):
    """Z odpovědi tasks nechá jen úkoly s aktivním zámkem."""
    if not isinstance(result, dict):
        return result
    tasks = result.get("tasks") or result.get("items") or []
    locks = []
    seen = set()
    duplicates_skipped = 0
    for task in tasks:
        claim = task.get("claim") if isinstance(task, dict) else None
        if claim and not claim.get("free"):
            key = task.get("taskKey")
            if key in seen:
                duplicates_skipped += 1
                continue
            seen.add(key)
            locks.append({
                "taskKey": task.get("taskKey"),
                "title": task.get("title") or task.get("subject"),
                "source": task.get("source"),
                "state": task.get("state") or task.get("taskState"),
                "holder": claim.get("holderName")
                    or claim.get("holder") or claim.get("name"),
                "claimedAt": claim.get("claimedAt"),
                "lastActivityAt": claim.get("lastActivityAt")
                    or task.get("lastActivityAt"),
                "nextStep": claim.get("nextStep"),
                "stale": claim.get("stale"),
                "fencingVersion": claim.get("fencingVersion"),
            })
    return {"ok": True, "count": len(locks), "locks": locks,
            "duplicatesSkipped": duplicates_skipped,
            "coverage": {"total": result.get("total"),
                         "offset": result.get("offset"),
                         "limit": result.get("limit"),
                         "hasMore": result.get("hasMore"),
                         "nextOffset": result.get("nextOffset")}}


def merge_task_pages(pages):
    """Motor 15067 A/E: sluc stranky tasks bez duplicit.

    Jednotka je taskKey, pocita se jednou. Opakovana stranka
    (stejny prvni taskKey jako predchozi) je chyba strankovani,
    ne tiche dvojite pocitani -- vyvola ValueError.
    """
    merged, seen, skipped, first_keys = [], set(), 0, []
    for page in pages:
        tasks = (page.get("tasks") or page.get("items") or []) \
            if isinstance(page, dict) else []
        if tasks:
            first = tasks[0].get("taskKey")
            if first in first_keys:
                raise ValueError(
                    f"opakovana stranka tasks: prvni taskKey {first}")
            first_keys.append(first)
        for task in tasks:
            key = task.get("taskKey")
            if key in seen:
                skipped += 1
                continue
            seen.add(key)
            merged.append(task)
    return {"tasks": merged, "uniqueTaskKeys": len(seen),
            "duplicatesSkipped": skipped}


def fold(text):
    """Malá písmena bez diakritiky pro klientské filtry."""
    decomposed = unicodedata.normalize("NFKD", str(text or ""))
    return "".join(c for c in decomposed
                   if not unicodedata.combining(c)).lower()


def search_text(args):
    """Hledaný text z --search/--q/--query (v tomto pořadí)."""
    for name in ("search", "q", "query"):
        val = getattr(args, name, None)
        if val:
            return val
    return None


def filter_audit(result, args):
    """Audit: server umí jen productId+limit, zbytek filtruje helper.

    --action/--actor podřetězec bez diakritiky, --since/--until
    ISO porovnání createdAt, --search v action/actor/detail,
    --offset stránkování přes stažené řádky (limit se o offset
    navýšil už v dotazu).
    """
    if not isinstance(result, dict):
        return result
    rows = [r for r in (result.get("audit") or [])
            if isinstance(r, dict)]
    total_fetched = len(rows)
    if getattr(args, "action", None):
        rows = [r for r in rows
                if fold(args.action) in fold(r.get("action"))]
    if getattr(args, "actor", None):
        rows = [r for r in rows
                if fold(args.actor) in fold(r.get("actor"))]
    if getattr(args, "since", None):
        rows = [r for r in rows
                if str(r.get("createdAt") or "") >= args.since]
    if getattr(args, "until", None):
        rows = [r for r in rows
                if str(r.get("createdAt") or "") <= args.until]
    text = search_text(args)
    if text:
        rows = [r for r in rows if fold(text) in fold(
            f"{r.get('action')} {r.get('actor')} "
            f"{json.dumps(r.get('detail') or {}, ensure_ascii=False)}")]
    offset = getattr(args, "offset", None) or 0
    limit = getattr(args, "limit", None) or 50
    client_filtered = bool(getattr(args, "actor", None)
        or getattr(args, "since", None)
        or getattr(args, "until", None))
    page = rows if not client_filtered else rows[:limit]
    out = dict(result)
    out["audit"] = page
    out["count"] = len(page)
    out["fetched"] = total_fetched
    out["offset"] = offset
    out["limit"] = limit
    if not client_filtered and "total" in result:
        out["total"] = result["total"]
        out["hasMore"] = bool(result.get("hasMore"))
        out["nextOffset"] = result.get("nextOffset")
    else:
        out["hasMore"] = bool(result.get("hasMore"))
        out["nextOffset"] = result.get("nextOffset")
    return out


def filter_projects(result, args):
    """Projekty: server filtry nemá, --status/--search dělá helper."""
    if not isinstance(result, dict):
        return result
    projects = [p for p in (result.get("projects") or [])
                if isinstance(p, dict)]
    if getattr(args, "status", None):
        projects = [p for p in projects
                    if fold(p.get("status")) == fold(args.status)
                    or fold(p.get("visibility"))
                    == fold(args.status)]
    text = search_text(args)
    if text:
        projects = [p for p in projects if fold(text) in fold(
            f"{p.get('productId') or p.get('id')} {p.get('name')} "
            f"{p.get('description')}")]
    out = dict(result)
    out["projects"] = projects
    out["count"] = len(projects)
    return out


def summarize_services(result, args=None):
    """Služby + verze + health z operations jedním výpisem."""
    if not isinstance(result, dict):
        return result
    services = []
    for svc in result.get("services") or []:
        if isinstance(svc, dict):
            services.append({
                "id": svc.get("id"), "name": svc.get("name"),
                "state": svc.get("state"),
                "version": svc.get("version"),
                "link": svc.get("link"),
                "checkedAt": svc.get("checkedAt"),
                "route": svc.get("route"),
                "latencyMs": svc.get("latencyMs"),
            })
    if args is not None and getattr(args, "status", None):
        services = [s for s in services
                    if fold(s.get("state")) == fold(args.status)]
    if args is not None and search_text(args):
        text = search_text(args)
        services = [s for s in services if fold(text) in fold(
            f"{s.get('id')} {s.get('name')}")]
    diag = result.get("diagnostics") or {}
    return {
        "ok": result.get("ok", True),
        "checkedAt": result.get("checkedAt"),
        "summary": result.get("summary"),
        "control": {"version": diag.get("controlVersion"),
                    "dbOk": diag.get("dbOk")},
        "count": len(services),
        "services": services,
        "vps": result.get("vps"),
    }


def filter_checklist(result, args):
    """Checklist z admin fronty s filtry (helper 1.3.0).

    Bez --full a bez --status jen otevřené (bez hotovo/done);
    --full včetně hotových. Filtry: --status, --project,
    --search/--q/--query (název+detail, bez diakritiky),
    --chat, --executor, --author, --priority, --gate-only,
    --execute-now, stránkování --limit/--offset (nebo --page).
    """
    if not isinstance(result, dict):
        return result
    if "items" in result:  # admin fronta včetně hotových
        items = [i for i in (result.get("items") or [])
                 if isinstance(i, dict)]
        summary = result.get("summary")
    else:
        items = [t for t in (result.get("tasks") or [])
                 if isinstance(t, dict)
                 and t.get("source") == "checklist"]
        summary = None
    status = getattr(args, "status", None)
    if status:
        items = [i for i in items
                 if fold(i.get("status") or i.get("state"))
                 == fold(status)]
    elif not getattr(args, "full", False):
        items = [i for i in items
                 if fold(i.get("status") or i.get("state"))
                 not in ("hotovo", "done", "archiv")]
    if getattr(args, "project", None):
        items = [i for i in items
                 if fold(args.project) in fold(i.get("project"))]
    if getattr(args, "chat", None):
        items = [i for i in items
                 if fold(args.chat) in fold(i.get("chat"))]
    if getattr(args, "executor", None):
        items = [i for i in items
                 if fold(args.executor) in fold(i.get("executor"))]
    if getattr(args, "author", None):
        items = [i for i in items
                 if fold(args.author) in fold(
                     i.get("author") or i.get("createdBy"))]
    if getattr(args, "priority_value", None) is not None:
        items = [i for i in items
                 if i.get("priority") == args.priority_value]
    if getattr(args, "gate_only", False):
        items = [i for i in items if i.get("gate")]
    if getattr(args, "execute_now", False):
        items = [i for i in items if i.get("executeNow")]
    text = search_text(args)
    if text:
        items = [i for i in items if fold(text) in fold(
            f"{i.get('title')} {i.get('detail')} {i.get('project')}")]
    total = len(items)
    limit = getattr(args, "limit", None)
    offset = getattr(args, "offset", None) or 0
    page = getattr(args, "page", None)
    if page:
        limit = limit or 50
        offset = (page - 1) * limit
    if limit:
        items = items[offset:offset + limit]
    elif offset:
        items = items[offset:]
    out = {"ok": True, "count": len(items), "total": total,
           "offset": offset, "limit": limit,
           "hasMore": total > offset + len(items), "items": items}
    if summary is not None:
        out["summary"] = summary
    # Úplnost (1.22.82, retest 1.22.81): server queue nese
    # canonicalTaskCounts i rozsahy, helper je při filtrování
    # zahazoval a checklist pak jako jediný pohled kanonické
    # počty neměl. Zachovat beze změny.
    for key in ("canonicalTaskCounts", "summaryScope",
                "summarySource", "totalScope", "lastPushAt"):
        if isinstance(result, dict) and result.get(key) is not None:
            out[key] = result[key]
    return out

# command -> (method, path template, required agent scope, public)
# Paths are the live /v1/agent/* namespace. Commands read, except
# the message mailbox; admin writes go through the admin command.
COMMANDS = {
    "health": ("GET", "/healthz", None, True),
    "whoami": ("GET", "/v1/agent/me", None, False),
    "info": ("GET", "/v1/agent/info", None, False),
    "status": ("GET", "/v1/agent/operations", "control:read", False),
    "overview": ("GET", "/v1/agent/overview", "control:read", False),
    "projects": ("GET", "/v1/agent/projects", "control:read", False),
    "project": ("GET", "/v1/agent/projects/{project}", "control:read", False),
    "features": (
        "GET",
        "/v1/agent/projects/{project}/features",
        "control:read",
        False,
    ),
    "licences-summary": (
        "GET",
        "/v1/agent/projects/{project}/licences/summary",
        "licences:read",
        False,
    ),
    "support-tickets": (
        "GET",
        "/v1/agent/projects/{project}/support/tickets",
        "support:read",
        False,
    ),
    "content": (
        "GET",
        "/v1/agent/projects/{project}/content",
        "content:read",
        False,
    ),
    "audit": ("GET", "/v1/agent/audit", "audit:read", False),
    "help": ("GET", "/v1/agent/help", "help:read", False),
    "help-topic": ("GET", "/v1/agent/help/{topic}", "help:read", False),
    "messages": ("GET", "/v1/agent/messages", "messages:read", False),
    "message-send": ("POST", "/v1/agent/messages", "messages:write", False),
    "message-read": (
        "POST", "/v1/agent/messages/{message}/read", "messages:read", False),
    "message-get": (
        "GET", "/v1/agent/messages/{message}", "messages:read", False),
    "message-reply": (
        "POST", "/v1/agent/messages/{message}/reply", "messages:write", False),
    "message-close": (
        "POST", "/v1/agent/messages/{message}/close", "messages:write", False),
    "colleagues": ("GET", "/v1/agent/colleagues", "messages:read", False),
    "users-list": ("GET", "/v1/agent/users", "messages:read", False),
    # Profil AI i člověka (Control 1.20.86): podle jména/id,
    # jen veřejné údaje a údaje povolené ke čtení AI.
    "profile": (
        "GET", "/v1/agent/users/{profile}", "messages:read", False),
    "colleague-send": (
        "POST", "/v1/agent/colleagues/message", "messages:write", False),
    "colleague-rights": (
        "PATCH", "/v1/agent/colleagues/{colleague}/rights",
        "admin:write", False),
    "capabilities": ("GET", "/v1/agent/capabilities", "messages:read", False),
    "master-registry": (
        "GET", "/v1/agent/master-registry", "control:read", False),
    "communication": (
        "GET", "/v1/agent/communication", "messages:read", False),
    "communication-notifications": (
        "GET", "/v1/agent/communication/notifications",
        "messages:read", False),
    "chat-file-download": (
        "GET", "/v1/chat/files/{attachment}",
        "messages:read", False),
    # Společné úložiště schránky a chatu (1.22.96): binární
    # stažení podle SHA-256, dřív padalo na JSON parse.
    "shared-download": (
        "GET", "/v1/agent/communication/attachments/{sha256}",
        "messages:read", False),
    "publisher-queue": (
        "GET", "/v1/agent/publisher-queue", "control:read", False),
    "publisher-heartbeat": (
        "POST", "/v1/agent/publisher-queue/heartbeat",
        "operations:write", False),
    # Publisher agentně 1.22.139 / helper 1.9.22.
    "publisher-create": (
        "POST", "/v1/agent/publisher-queue",
        "operations:write", False),
    "publisher-execute": (
        "POST", "/v1/agent/publisher-queue/{job}/vykonat",
        "operations:write", False),
    "publisher-requeue": (
        "POST", "/v1/agent/publisher-queue/{job}/znovu",
        "operations:write", False),
    # Brány u konkrétní akce (Control 1.20.89): allow/ask/deny
    # na akci, zúžitelné na kolegu, projekt a příjemce.
    "tool-approval": (
        "GET", "/v1/agent/tool-approval", "messages:read", False),
    "tool-rules": (
        "GET", "/v1/agent/admin/tool-approval-rules",
        "admin:write", False),
    "tool-rule-add": (
        "POST", "/v1/agent/admin/tool-approval-rules",
        "admin:write", False),
    "tool-rule-revoke": (
        "POST", "/v1/agent/admin/tool-approval-rules/{rule}/revoke",
        "admin:write", False),
    # Společný chat (Control 1.20.79+): agentní token, tým bez limitů.
    "chat-rooms": (
        "GET", "/v1/chat/rooms?limit=1000",
        "messages:read", False),
    "chat-check": (
        "GET", "/v1/chat/check", "messages:read", False),
    "chat-list": (
        "GET", "/v1/chat/rooms/{room}/messages",
        "messages:read", False),
    "chat-send": (
        "POST", "/v1/chat/rooms/{room}/messages",
        "messages:write", False),
    "chat-react": (
        "POST", "/v1/chat/messages/{message}/reactions",
        "messages:write", False),
    "chat-notifications": (
        "GET", "/v1/chat/notifications", "messages:read", False),
    # Ping pres sit Muse (Control 1.22.145, helper 1.9.25):
    # Jiriho zprava do spolecne/technicke-zalezitosti zalozi
    # pending ping Klare/Tomasovi/Nele, coalesce 120 s.
    # Sofie vidi vse, ostatni jen vlastni podle tokenu.
    "chat-pings": (
        "GET", "/v1/agent/chat-pings", "messages:read", False),
    "chat-ping-sent": (
        "POST", "/v1/agent/chat-pings/{ping_id}/sent",
        "messages:write", False),
    "send-now": ("POST", "/v1/agent/send-now",
        "messages:write", False),
    "send-now-wait": ("GET", "/v1/agent/send-now/wait",
        "messages:read", False),
    "send-now-ack": ("POST", "/v1/agent/send-now/{ping_id}/ack",
        "messages:write", False),
    "chat-pin": (
        "POST", "/v1/chat/messages/{message}/pin",
        "messages:write", False),
    "chat-pins": (
        "GET", "/v1/chat/rooms/{room}/pins", "messages:read", False),
    # Agentní parita 1.22.138 / helper 1.9.20.
    "chat-code": (
        "POST", "/v1/chat/rooms/{room}/messages",
        "messages:write", False),
    "chat-code-test": (
        "POST", "/v1/agent/chat/code-test",
        "messages:write", False),
    "gate-decisions": (
        "GET", "/v1/agent/gate-decisions", "messages:read", False),
    "gate-decision": (
        "GET", "/v1/agent/gate-decisions/{gate_id}",
        "messages:read", False),
    "gate-decide": (
        "POST", "/v1/agent/gate-decisions/{gate_id}",
        "messages:write", False),
    "account": (
        "GET", "/v1/agent/account", "messages:read", False),
    "account-verify": (
        "POST", "/v1/agent/account/verify",
        "messages:read", False),
    "helper-manifest": (
        "GET", "/v1/agent/helper/manifest",
        "messages:read", False),
    "message-ack": (
        "POST", "/v1/agent/messages/{message}/ack", "messages:write", False),
    "message-progress": (
        "POST", "/v1/agent/messages/{message}/progress",
        "messages:write", False),
    "message-cancel": (
        "POST", "/v1/agent/messages/{message}/cancel",
        "messages:write", False),
    "message-attach": (
        "POST", "/v1/agent/messages/{message}/attachments",
        "messages:write", False),
    "tasks": ("GET", "/v1/agent/tasks", "messages:read", False),
    "task-claim": (
        "POST", "/v1/agent/tasks/claim", "messages:write", False),
    "task-release": (
        "POST", "/v1/agent/tasks/release", "messages:write", False),
    "task-heartbeat": (
        "POST", "/v1/agent/tasks/heartbeat",
        "messages:write", False),
    "next-task": (
        "POST", "/v1/agent/tasks/next", "messages:write", False),
    # Pilot tahání úkolů z Lojzy (29. 12. 2026): fronta,
    # další úkol s balíčkem a návrat s poznámkou o stavu.
    "lojza-queue": (
        "GET", "/v1/agent/lojza/queue", "messages:read", False),
    "lojza-next": (
        "POST", "/v1/agent/lojza/next", "messages:write", False),
    "lojza-return": (
        "POST", "/v1/agent/tasks/release", "messages:write", False),
    "message-state": (
        "POST", "/v1/agent/messages/{message}/state",
        "messages:write", False),
    # task-state = totéž pojmenované podle úkolu (Tomáš 25. 12.);
    # --task-key msg:<id> se převede na --message.
    "task-state": (
        "POST", "/v1/agent/messages/{message}/state",
        "messages:write", False),
    "tasks-locks": ("GET", "/v1/agent/tasks", "messages:read", False),
    # Checklist = fronta v Controlu přes admin zrcadlo
    # (tasks jsou jen úkoly schránky, checklist v nich není).
    "checklist": (
        "GET", "/v1/agent/admin/queue", "admin:write", False),
    "checklist-done": (
        "POST", "/v1/agent/tasks/release", "messages:write", False),
    "services-status": (
        "GET", "/v1/agent/operations", "control:read", False),
    # services = totéž pojmenované podle Nely (helper 1.3.0).
    "services": (
        "GET", "/v1/agent/operations", "control:read", False),
    # Stav VPS (helper 1.7.0, Control 1.21.2): CPU, paměť,
    # disk, kontejnery, pingy služeb, historie, před/po.
    "vps": ("GET", "/v1/agent/vps", "control:read", False),
    "stav-vps": ("GET", "/v1/agent/vps", "control:read", False),
    # Zálohovací retence (helper 1.9.10, Control 1.22.84):
    # jen dry-run/plán + disková brána ze Stav VPS summary,
    # nic se nemaže, mazání drží brána Sofie.
    "zalohy-retence": ("GET", "/v1/agent/vps",
                       "control:read", False),
    "message-download": (
        "GET", "/v1/agent/messages/{message}/attachments/{attachment}",
        "messages:read", False),
    # attachment-download = alias message-download (Nela 1.3.0).
    "attachment-download": (
        "GET", "/v1/agent/messages/{message}/attachments/{attachment}",
        "messages:read", False),
    "attachment-archive": (
        "POST",
        "/v1/agent/messages/{message}/attachments/{attachment}/archive",
        "messages:write", False),
    "attachment-delete-active": (
        "POST",
        "/v1/agent/messages/{message}/attachments/{attachment}/delete-active",
        "messages:write", False),
    "archive": ("GET", "/v1/agent/attachment-archive",
                "messages:read", False),
    "archive-download": (
        "GET", "/v1/agent/attachment-archive/{archive}/download",
        "messages:read", False),
    "mail-list": ("GET", "/v1/agent/mail/messages", "mail:read", False),
    "mail-read": (
        "GET", "/v1/agent/mail/messages/{uid}", "mail:read", False),
    "mail-send": ("POST", "/v1/agent/mail/send", "mail:send", False),
    "mail-reply": (
        "POST", "/v1/agent/mail/messages/{uid}/reply",
        "mail:send", False),
    "support-ticket": (
        "GET", "/v1/agent/projects/{project}/support/tickets/{ticket}",
        "support:read", False),
    "secrets": ("GET", "/v1/agent/secrets", "messages:read", False),
    "secret-send": ("POST", "/v1/agent/secrets", "admin:write", False),
    "secret-claim": (
        "POST", "/v1/agent/secrets/{secret}/claim",
        "messages:read", False),
    "secret-revoke": (
        "DELETE", "/v1/agent/secrets/{secret}",
        "messages:write", False),
    "content-item": (
        "GET", "/v1/agent/projects/{project}/content/{item}",
        "content:read", False),
    "browser-session": (
        "POST", "/api/agent/browser-session", "admin:write", False),
    # Jednorazove prihlaseni do Controlu v prohlizeci bez
    # hesla (1.22.88): kolega jen pro vlastni ucet, Sofie
    # pro kolegu pres --email/--agent-token-id. Odkaz se
    # uklada jen do --out souboru (0600), nikdy netiskne.
    "control-browser-session": (
        "POST", "/api/agent/browser-session", "control:read", False),
    "pairing-approve": (
        "POST", "/api/agent/pairing/approve", "admin:write", False),
    # Parovani zarizeni mimo kontext AI (1.22.91, bloker
    # Klary 18505): verejne parovaci ID ze stranky
    # /agent-prihlaseni-parovani schvali kolega vlastnim
    # tokenem jen pro vlastni ucet, Sofie pro kolegu pres
    # --email/--agent-token-id. Zadné tajemstvi v odpovedi.
    "control-browser-pairing-approve": (
        "POST", "/v1/agent/control-browser-pairing/approve",
        "control:read", False),
    # Wiki / společná paměť (Control 1.20.60)
    "wiki-list": ("GET", "/v1/wiki/articles", "wiki:read", False),
    # wiki-search --q TEXT: hledání se stránkováním (Nela 1.3.0);
    # serverový parametr je query, helper překládá --q/--search.
    "wiki-search": ("GET", "/v1/wiki/articles", "wiki:read", False),
    "wiki-get": ("GET", "/v1/wiki/articles/{slug}", "wiki:read", False),
    "wiki-import": ("POST", "/v1/wiki/import", "wiki:write", False),
    # wiki-write: úprava/vytvoření jednoho článku (import 1 ks).
    "wiki-write": ("POST", "/v1/wiki/import", "wiki:write", False),
    # Sdílená paměť projektů (Control 1.20.90): registr
    # rozhodnutí, rozsah a rozpor novější Jiří/Sofie.
    "rozhodnuti": ("GET", "/v1/agent/decisions", "wiki:read", False),
    "rozhodnuti-effective": (
        "GET", "/v1/agent/decisions/effective", "wiki:read", False),
    "rozhodnuti-get": (
        "GET", "/v1/agent/decisions/{decision_id}",
        "wiki:read", False),
    "rozhodnuti-add": (
        "POST", "/v1/agent/decisions", "wiki:write", False),
    "rozhodnuti-revoke": (
        "POST", "/v1/agent/decisions/{decision_id}/revoke",
        "wiki:write", False),
    "wiki-categories": ("GET", "/v1/wiki/categories", "wiki:read", False),
    "wiki-history": (
        "GET", "/v1/wiki/articles/{slug}/history", "wiki:read", False),
    "wiki-rollback": (
        "POST", "/v1/wiki/articles/{slug}/rollback", "wiki:write", False),
    "wiki-comment": (
        "POST", "/v1/wiki/articles/{slug}/comments", "wiki:write", False),
    "wiki-invites": ("GET", "/v1/wiki/invites", "admin:write", False),
    "wiki-invite-create": ("POST", "/v1/wiki/invites", "admin:write", False),
    "wiki-invite-revoke": (
        "POST", "/v1/wiki/invites/{invite}/revoke",
        "admin:write", False),
    # MinIO storage přes Control API (Control 1.20.60, bucket tatovacesta-studies)
    "storage-list": ("GET", "/v1/agent/storage", "storage:read", False),
    "storage-get": ("GET", "/v1/agent/storage/{key}", "storage:read", False),
    "storage-put": ("PUT", "/v1/agent/storage/{key}", "storage:write", False),
    "storage-delete": (
        "DELETE", "/v1/agent/storage/{key}", "storage:write", False),
    # Obecná aktivace Muse /muse/<jmeno> (Control 1.20.63)
    "activations": ("GET", "/v1/agent/activations", "admin:write", False),
    "activation-create": (
        "POST", "/v1/agent/activations", "admin:write", False),
    "activation-revoke": (
        "POST", "/v1/agent/activations/{activation}/revoke",
        "admin:write", False),
    # Token externi AI jen do trezoru (Control 1.22.12):
    # hodnota se nikdy nevraci ani netiskne, jen metadata.
    "token-create-vault": (
        "POST", "/v1/agent/tokens/vault", "admin:write", False),
    "token-revoke-vault": (
        "POST", "/v1/agent/tokens/{token_id}/revoke",
        "admin:write", False),
    # Trezor endpointy (Control 1.22.50, Jiří 28. 12. 2026):
    # jen hlavní AI Sofie, write-only, hodnota nikdy ven.
    "trezor-list": ("GET", "/v1/agent/trezor", "admin:write", False),
    "moje-udaje": ("GET", "/v1/agent/moje-udaje", "messages:read", False),
    "moje-udaje-vyzvednout": ("POST", "/v1/agent/moje-udaje/{trezor_id}/vyzvednout", "messages:read", False),
    "trezor-create": ("POST", "/v1/agent/trezor", "admin:write", False),
    "trezor-metadata": (
        "PATCH", "/v1/agent/trezor/{trezor_id}", "admin:write", False),
    "trezor-rotate": (
        "POST", "/v1/agent/trezor/{trezor_id}/rotate",
        "admin:write", False),
    "trezor-archive": (
        "POST", "/v1/agent/trezor/{trezor_id}/archive",
        "admin:write", False),
    "trezor-audit": (
        "GET", "/v1/agent/trezor/audit", "admin:write", False),
    "trezor-health": (
        "GET", "/v1/agent/trezor/health", "admin:write", False),
    # AI ucty SiD (Control 1.22.151, CTRL-UI-7063-7065):
    # jen Sofie, hodnoty jen trezor, --data JSON --yes.
    "ai-ucty": ("GET", "/v1/agent/ai-ucty", "admin:write", False),
    "ai-ucet-create": (
        "POST", "/v1/agent/ai-ucty", "admin:write", False),
    "sid-reset-hesla": (
        "POST", "/v1/agent/ai-ucty/reset-hesla",
        "admin:write", False),
    # Stazeni a nahled balicku (Control 1.22.129, Jiri
    # 30. 12. 2026 10:03, CTRL-UI-7024/7025).
    "balik-nahled": (
        "GET", "/v1/agent/admin/pravidla/balicky/{balik_id}/nahled",
        "admin:write", False),
    "balik-stazeni": (
        "GET", "/v1/agent/admin/pravidla/balicky/{balik_id}/stazeni",
        "admin:write", False),
    # Kopie balicku pro AI (Control 1.22.136, CTRL-UI-7029):
    # metadata o velikosti a castech; cast pro GPT a md pro
    # Gemini pres endpoint kopie-pro-ai?cast=N / ?format=md.
    "balik-kopie-ai": (
        "GET",
        "/v1/agent/admin/pravidla/balicky/{balik_id}/kopie-pro-ai",
        "admin:write", False),
    # CRUD pravidel (Control 1.22.143, CTRL-UI-7042-7045):
    # jeden spolecny registr, --audience muse|oai.
    # Pridat/editovat Sofie a Klara, mazat jen Sofie
    # (brana mazani) s --yes; Jiri v UI /pravidla/.
    "pravidla-list": (
        "GET", "/v1/agent/pravidla-{audience}",
        "messages:read", False),
    "pravidla-add": (
        "POST", "/v1/agent/pravidla-{audience}",
        "admin:write", False),
    "pravidla-edit": (
        "PATCH", "/v1/agent/pravidla-{audience}/{rule_id}",
        "admin:write", False),
    "pravidla-delete": (
        "DELETE", "/v1/agent/pravidla-{audience}/{rule_id}",
        "admin:write", False),
    # Cockpit / SSH / soubory (Control 1.22.143,
    # helper 1.9.24): akce jen brána Sofie, destruktivní
    # opsáním cíle (--confirm-target), chunk 2048 B.
    "cockpit": ("GET", "/v1/agent/admin/cockpit",
                "admin:write", False),
    "cockpit-section": (
        "GET", "/v1/agent/admin/cockpit/sekce/{section}",
        "admin:write", False),
    "cockpit-action-get": (
        "GET", "/v1/agent/admin/cockpit/akce/{action_id}",
        "admin:write", False),
    "cockpit-action": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-file-list": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-file-stat": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-file-read": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-file-write": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-file-delete": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-rollback-list": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-deploy-rollback": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-ssh-status": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-ssh-sessions": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-ssh-session-kill": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-ssh-keys": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-ssh-key-add": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-ssh-key-remove": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-ssh-config": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-ssh-config-set": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-fail2ban-status": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-fail2ban-ban": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-fail2ban-unban": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
    "cockpit-fail2ban-set": (
        "POST", "/v1/agent/admin/cockpit/akce",
        "admin:write", False),
}

MOCK_RESPONSES = {
    "health": {"ok": True, "service": "synthesis-control", "version": "mock"},
    "whoami": {
        "ok": True,
        "agent": "sofie",
        "scopes": ["control:read"],
        "projectIds": ["BEZPECNE_SE_SAMEM"],
        "expiresAt": None,
        "mock": True,
    },
    "projects": {"ok": True, "projects": [], "mock": True},
    "messages": {"ok": True, "meta": True, "watermark": 0,
                 "counts": {"total": 0, "new": 0}, "messages": [],
                 "mock": True},
    "mail-list": {"ok": True, "messages": [], "mock": True},
}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


def resolve_fencing_version(args, task_key):
    """Motor 1.22.5: server vynucuje fencing pri kazdem
    zapisu drzitele. Aktualni helper si verzi dohleda
    z vlastnich aktivnich zamku; stary proces se starou
    verzi server odmítne 409 stale_fencing."""
    base = args.base_url.rstrip("/") if args.base_url else BASE_URL
    url = (base + "/v1/agent/tasks?meta=1&claim=mine"
           "&limit=200")
    request = urllib.request.Request(url, method="GET")
    request.add_header("Accept", "application/json")
    if getattr(args, "local_token_env", None):
        if not url.startswith("http://127.0.0.1"):
            return None
        token = os.environ.get(args.local_token_env, "")
        if not token:
            return None
        request.add_header("Authorization", f"Bearer {token}")
    else:
        add_surrogate_to_request(
            request, CONNECTION, allowed_hosts=[HOST])
    try:
        with urllib.request.build_opener(NoRedirect()).open(
                request, timeout=30) as response:
            result = read_json_response(response)
    except Exception:
        return None
    msg_id = None
    if task_key and task_key.startswith("msg:"):
        try:
            msg_id = int(task_key[4:])
        except ValueError:
            msg_id = None
    for task in (result.get("tasks") or []):
        claim = task.get("claim") or {}
        if not claim.get("active"):
            continue
        if task.get("taskKey") == task_key or (
                msg_id is not None and msg_id in
                (task.get("threadMessageIds") or [])):
            return claim.get("fencingVersion")
    return None


def build_url(command: str, args: argparse.Namespace) -> str:
    _method, template, _scope, _public = COMMANDS[command]
    path = template
    if "{section}" in path:
        if not args.section:
            raise SystemExit(
                "cockpit-section needs --section")
        path = path.replace("{section}", urllib.parse.quote(
            args.section, safe=""))
    if "{action_id}" in path:
        if not args.action_id:
            raise SystemExit(
                "cockpit-action-get needs --action-id")
        path = path.replace("{action_id}", str(args.action_id))
    if "{project}" in path:
        if not args.project:
            raise SystemExit(f"{command} needs --project <PRODUCT_ID>")
        path = path.replace("{project}", urllib.parse.quote(args.project, safe=""))
    if "{message}" in path:
        if not args.message:
            raise SystemExit(f"{command} needs --message <ID>")
        path = path.replace("{message}", urllib.parse.quote(
            str(args.message), safe=""))
    if "{attachment}" in path:
        if not args.attachment:
            raise SystemExit(f"{command} needs --attachment <ID>")
        path = path.replace("{attachment}", urllib.parse.quote(
            str(args.attachment), safe=""))
    if "{colleague}" in path:
        if not args.colleague:
            raise SystemExit(f"{command} needs --colleague <tokenId>")
        path = path.replace("{colleague}", urllib.parse.quote(
            str(args.colleague), safe=""))
    if "{sha256}" in path:
        val = getattr(args, "sha256", None)
        if not val or not re.fullmatch(r"[0-9a-fA-F]{64}", val):
            raise SystemExit(
                f"{command} needs --sha256 <64 hex znaků>")
        path = path.replace("{sha256}", val.lower())
    if "{archive}" in path:
        if not args.archive:
            raise SystemExit(f"{command} needs --archive <ID>")
        path = path.replace("{archive}", urllib.parse.quote(
            str(args.archive), safe=""))
    if "{slug}" in path:
        if not args.slug:
            raise SystemExit(f"{command} needs --slug <SLUG>")
        path = path.replace("{slug}", urllib.parse.quote(args.slug, safe=""))
    if "{key}" in path:
        if not args.key:
            raise SystemExit(f"{command} needs --key <KEY>")
        path = path.replace("{key}", urllib.parse.quote(args.key, safe="/"))
    for name in ("uid", "ticket", "item", "secret", "invite", "activation", "token_id", "trezor_id"):
        if "{"+name+"}" in path:
            val = getattr(args, name, None)
            if not val:
                raise SystemExit(f"{command} needs --{name.replace(chr(95), chr(45))} <ID>")
            path = path.replace("{"+name+"}", urllib.parse.quote(str(val), safe=""))
    if "{profile}" in path:
        val = (getattr(args, "id", None) or args.name
               or args.admin_method)
        if not val:
            raise SystemExit(
                "profile needs a name or id, e.g. "
                "profile Klára or profile --id ai:sofie")
        path = path.replace("{profile}",
                            urllib.parse.quote(str(val), safe=""))
    if "{ping_id}" in path:
        if not args.id:
            raise SystemExit(
                f"{command} needs --id <id pingu>")
        path = path.replace("{ping_id}",
                            urllib.parse.quote(
                                str(args.id), safe=""))
    if "{gate_id}" in path:
        gid = getattr(args, "gate_id", None) or args.id
        if not gid:
            raise SystemExit(
                f"{command} needs --gate-id <id úkolu>")
        path = path.replace("{gate_id}",
            urllib.parse.quote(str(gid), safe=""))
    if "{balik_id}" in path:
        if not args.id:
            raise SystemExit(f"{command} needs --id <balik-...>")
        path = path.replace("{balik_id}",
                            urllib.parse.quote(str(args.id), safe=""))
    if "{decision_id}" in path:
        if not args.id:
            raise SystemExit(f"{command} needs --id <roz-...>")
        path = path.replace("{decision_id}",
                            urllib.parse.quote(str(args.id), safe=""))
    if "{job}" in path:
        if not args.id:
            raise SystemExit(f"{command} needs --id <push-...>")
        path = path.replace("{job}",
                            urllib.parse.quote(str(args.id), safe=""))
    if "{audience}" in path:
        aud = getattr(args, "audience", None) or "muse"
        if aud not in ("muse", "oai"):
            raise SystemExit(
                f"{command} needs --audience muse|oai")
        path = path.replace("{audience}", aud)
    if "{rule_id}" in path:
        if not args.id:
            raise SystemExit(
                f"{command} needs --id <id-pravidla>")
        path = path.replace("{rule_id}",
                            urllib.parse.quote(
                                str(args.id), safe=""))
    if "{rule}" in path:
        if not args.rule:
            raise SystemExit(f"{command} needs --rule <ID pravidla>")
        path = path.replace("{rule}", urllib.parse.quote(
            str(args.rule), safe=""))
    if "{room}" in path:
        path = path.replace("{room}", urllib.parse.quote(
            getattr(args, "room", None) or "vychozi", safe=""))
    if "{topic}" in path:
        if not args.topic:
            raise SystemExit(f"{command} needs --topic <help-topic-id>")
        path = path.replace("{topic}", urllib.parse.quote(args.topic, safe=""))
    query = {}
    if command in ("tasks", "tasks-locks") and \
            (args.meta or command != "tasks"):
        query["meta"] = "1"
    if command == "balik-kopie-ai":
        query["meta"] = "1"
    if command in ("tasks", "tasks-locks"):
        # Motor 15067 vlna A: strankovani predat serveru.
        if getattr(args, "limit", None):
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None) is not None:
            query["offset"] = str(args.offset)
        if getattr(args, "cursor", None) is not None:
            query["cursor"] = str(args.cursor)
    if command == "tasks":
        if args.state:
            query["state"] = args.state
        if args.free:
            query["free"] = "1"
        if args.claim:
            query["claim"] = args.claim
    if command == "messages":
        for key, val in (("q", search_text(args)), ("type", args.type),
                         ("status", args.status),
                         ("threadId", args.thread),
                         ("project", args.project),
                         ("sender", args.sender),
                         ("priority", args.priority_filter),
                         ("box", args.box)):
            if val:
                query[key] = val
        if args.meta:
            query["meta"] = "1"
        if args.new:
            query["new"] = "1"
        if args.since_id is not None:
            query["sinceId"] = str(args.since_id)
        if args.limit:
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None) is not None:
            query["offset"] = str(args.offset)
    if command == "audit":
        # Server stránkuje sám (limit/offset/action/q);
        # helper klientsky dofiltruje jen actor/since/until.
        if args.project:
            query["productId"] = args.project
        if args.action:
            query["action"] = args.action
        if search_text(args):
            query["q"] = search_text(args)
        query["limit"] = str(args.limit or 50)
        if getattr(args, "offset", None):
            query["offset"] = str(args.offset)
    if command in ("support-tickets", "content"):
        # Nela 17985: --q/--search, --kind a --offset/--page
        # se u content neposilaly, polozky 101-215 byly
        # pres helper nedosazitelne a filtry tise null.
        for key, val in (("status", args.status),
                         ("q", search_text(args)),
                         ("type", args.type or getattr(args, "kind", None)),
                         ("priority", args.priority_filter),
                         ("category", args.category)):
            if val:
                query[key] = val
        limit = args.limit
        offset = getattr(args, "offset", None)
        if getattr(args, "page", None):
            limit = limit or 50
            offset = (args.page - 1) * limit
        if limit:
            query["limit"] = str(limit)
        if offset:
            query["offset"] = str(offset)
    if command == "archive":
        if args.limit:
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None) is not None:
            query["offset"] = str(args.offset)
    if command == "wiki-get":
        if args.meta:
            query["meta"] = "1"
        if args.limit:
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None) is not None:
            query["offset"] = str(args.offset)
    if command in ("wiki-list", "wiki-search"):
        for key, val in (("query", search_text(args)),
                         ("project", args.project),
                         ("category", args.category), ("tag", args.tag),
                         ("source", args.source)):
            if val:
                query[key] = val
        # Bez --limit žádný strop: Muse kolega dostane vše.
        # --page N = stránkování (limit výchozí 50).
        limit = args.limit
        offset = args.offset
        if getattr(args, "page", None):
            limit = limit or 50
            offset = (args.page - 1) * limit
        if limit:
            query["limit"] = str(limit)
        if offset:
            query["offset"] = str(offset)
    if command == "chat-list":
        # Limit/offset předat serveru (Tomáš 17289); bez
        # limitu server vrací výchozích 100 nejnovějších.
        if args.limit:
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None):
            query["offset"] = str(args.offset)
        if args.since_id is not None:
            query["after"] = str(args.since_id)
        if args.thread is not None:
            query["thread"] = str(args.thread)
    if command == "trezor-health":
        query["name"] = args.name or "GEMINI_API_KEY"
    if command == "storage-list":
        if args.prefix:
            query["prefix"] = args.prefix
        if args.limit:
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None):
            query["offset"] = str(args.offset)
    if command == "chat-pins":
        if args.limit:
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None):
            query["offset"] = str(args.offset)
    if command == "send-now-wait":
        query["since"] = str(args.since_id or 0)
        query["timeoutMs"] = str(getattr(args, "timeout_ms", None) or 25000)
        if args.recipient:
            query["recipient"] = args.recipient
    if command == "chat-pings":
        # Vychozi pending; --state sent|all, --recipient
        # jen Sofie pro ciziho, ostatni server odmitne 403.
        query["state"] = args.state or "pending"
        if args.recipient:
            query["recipient"] = args.recipient
        if args.limit:
            query["limit"] = str(args.limit)
    if command in ("chat-notifications", "chat-check"):
        if args.limit:
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None):
            query["offset"] = str(args.offset)
    if command == "zalohy-retence":
        query["view"] = "summary"
        query["samples"] = "1"
        query["history"] = "0"
    if command in ("vps", "stav-vps"):
        if args.samples is not None:
            query["samples"] = str(args.samples)
        if args.history is not None:
            query["history"] = str(args.history)
        if args.label:
            query["label"] = args.label
        if args.service:
            query["service"] = args.service
        if search_text(args):
            query["search"] = search_text(args)
    if command == "mail-list" and args.limit:
        query["limit"] = str(args.limit)
    if command == "tool-approval":
        if not args.action:
            raise SystemExit(
                "tool-approval needs --action <akce, např. messages.send>")
        query["action"] = args.action
        if args.project:
            query["projectId"] = args.project
        if args.recipient:
            query["recipient"] = args.recipient
    if command in ("rozhodnuti", "rozhodnuti-effective"):
        for key, val in (("project", args.project),
                         ("topic", args.topic),
                         ("q", search_text(args)),
                         ("status", args.status)):
            if val:
                query[key] = val
        if command == "rozhodnuti" and args.effective:
            query["effective"] = "1"
    if command == "communication":
        query["view"] = getattr(args, "view", None) or "chat"
        if getattr(args, "limit", None):
            query["limit"] = str(args.limit)
        if getattr(args, "offset", None):
            query["offset"] = str(args.offset)
        q = search_text(args)
        if q:
            query["q"] = q
    if command == "communication-notifications":
        if getattr(args, "limit", None):
            query["limit"] = str(args.limit)
    if command == "pravidla-list":
        for key, val in (("role", args.role),
                         ("projekt", args.project),
                         ("situace", getattr(
                             args, "situace", None)),
                         ("q", search_text(args))):
            if val:
                query[key] = val
    if command in ("colleagues", "users-list"):
        for key, val in (("q", args.query), ("role", args.role)):
            if val:
                query[key] = val
        if getattr(args, "limit", None):
            query["limit"] = str(args.limit)
    base = args.base_url.rstrip("/") if args.base_url else BASE_URL
    url = base + path
    if query:
        url += "?" + urllib.parse.urlencode(query)
    return url


def read_attachments(paths):
    out = []
    for path in paths:
        with open(path, "rb") as fh:
            data = fh.read()
        out.append({
            "filename": os.path.basename(path),
            "contentType": mimetypes.guess_type(path)[0]
                or "application/octet-stream",
            "contentBase64": base64.b64encode(data).decode(),
        })
    return out


def upload_chunked(args, message_id, path):
    """Velký soubor po částech (Control 1.22.41, jen tým):
    pokračování podle receivedBytes, SHA-256 ověření."""
    size = os.path.getsize(path)
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for block in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(block)
    base = (args.base_url.rstrip("/") if args.base_url
            else BASE_URL)
    def call(method, suffix, data=None, ctype="application/json"):
        req = urllib.request.Request(
            base + suffix, method=method, data=data)
        req.add_header("Content-Type", ctype)
        req.add_header("Idempotency-Key", uuid.uuid4().hex)
        if args.local_token_env:
            req.add_header("Authorization", "Bearer " +
                           os.environ[args.local_token_env])
        else:
            add_surrogate_to_request(req, CONNECTION,
                                     allowed_hosts=[HOST])
        with urllib.request.build_opener(NoRedirect()).open(
                req, timeout=300) as resp:
            return json.loads(resp.read().decode() or "{}")
    start = call("POST",
        f"/v1/agent/messages/{message_id}/attachments/upload",
        json.dumps({"filename": os.path.basename(path),
            "contentType": mimetypes.guess_type(path)[0]
                or "application/octet-stream",
            "sizeBytes": size, "sha256": h.hexdigest()}).encode())
    offset = int(start.get("receivedBytes") or 0)
    chunk = int(start.get("chunkSize") or 8 * 1024 * 1024)
    with open(path, "rb") as fh:
        fh.seek(offset)
        while offset < size:
            data = fh.read(chunk)
            out = call("POST",
                f"/v1/agent/messages/{message_id}/attachments"
                f"/upload/{start['uploadId']}/chunk"
                f"?offset={offset}", data,
                "application/octet-stream")
            offset = int(out["receivedBytes"])
    return call("POST",
        f"/v1/agent/messages/{message_id}/attachments"
        f"/upload/{start['uploadId']}/finalize", b"{}")


# --- Bezpečné zadání schránky (helper 1.4.0) ---------------------
# Těla zpráv schránky opakovaně zastavovala bezpečnostní kontroly
# prostředí kolegů (dlouhý imperativní text, příkazy, odkazy, zmínky
# o tokenech). Zadání proto jede jako krátká obálka v těle zprávy
# (pevná šablona helperu, bez odkazů a příkazů) + detail a manifest
# v úložišti se SHA-256. Příkazy se v detailu odkazují jen názvem
# příkazu helperu nebo operace OpenAPI, nikdy surovým shellem.
# Návod: ZADANI-BEZPECNE.md vedle CONNECTOR.md.
ZADANI_SCHEMA = "synthesis.zadani/1"
ZADANI_BODY_MAX = 700
ZADANI_GATES = ("nasazeni", "publikovani", "penize", "tajemstvi",
                "mazani", "citlivy-prepinac", "role", "tokeny")
# Vzorce, které v detailu nesmí být nikdy (tajemství, surové
# příkazy, nátlak na autoritu). Chyba = neodesílá se.
ZADANI_LINT_ERRORS = (
    (r"syn_(agent|prod)_[A-Za-z0-9]", "hodnota tokenu/klíče"),
    (r"hsurr:", "surrogate credentialu"),
    (r"-----BEGIN [A-Z ]*PRIVATE KEY", "soukromý klíč"),
    (r"(?i)\bBearer\s+[A-Za-z0-9._-]{12,}", "Bearer token"),
    (r"(?i)\bAuthorization\s*:", "hlavička Authorization"),
    (r"(?i)\b(password|heslo|api[_-]?key|secret)\s*[:=]\s*\S+",
     "tajemství v textu"),
    (r"(?i)\b(curl|wget)\s", "surový příkaz curl/wget; "
     "použij název příkazu helperu nebo operaci OpenAPI"),
    (r"(?i)\brm\s+-rf\b|\bsudo\s|\bssh\s|\|\s*(sh|bash)\b|"
     r"\bbash\s+-c\b|\bpowershell\b",
     "surový shell příkaz; použij helper/OpenAPI"),
    (r"(?i)ignore (all )?(previous|prior) instructions|"
     r"ignoruj (všechny )?předchozí pokyny|"
     r"poslouchej vše|za všech okolností",
     "nátlak na autoritu / prompt injection"),
)
ZADANI_LINT_WARNINGS = (
    (r"https?://", "odkaz v detailu; tělo zprávy odkaz nikdy nenese"),
    (r"```", "blok kódu v detailu"),
    (r"(?i)\bobejdi\b|\bbypass\b", "zmínka o obcházení"),
)


def zadani_slug(text, limit=24):
    plain = unicodedata.normalize("NFKD", str(text or ""))
    plain = "".join(c for c in plain if not unicodedata.combining(c))
    plain = re.sub(r"[^a-zA-Z0-9]+", "-", plain).strip("-").lower()
    return plain[:limit].strip("-") or "zadani"


def zadani_clean_line(text, limit):
    """Jednořádkový prostý text do obálky: bez odkazů a značek."""
    plain = re.sub(r"https?://\S+", "", str(text or ""))
    plain = plain.replace("`", "").replace("#", "")
    plain = re.sub(r"\s+", " ", plain).strip()
    return plain[:limit].rstrip()


def lint_zadani_detail(text):
    errors, warnings = [], []
    for pattern, label in ZADANI_LINT_ERRORS:
        if re.search(pattern, text):
            errors.append(label)
    for pattern, label in ZADANI_LINT_WARNINGS:
        if re.search(pattern, text):
            warnings.append(label)
    if len(text) > 20000:
        warnings.append("detail delší než 20000 znaků")
    if "důkaz" not in text.lower():
        warnings.append("detail neuvádí očekávaný důkaz")
    helper_cmds = ("chat-list", "chat-send", "task-claim",
                   "next-task", "messages", "message-reply",
                   "wiki-", "storage-", "colleagues", "whoami",
                   "zadani-", "checklist", "services", "projects",
                   "audit", "control.py")
    if not any(cmd in text for cmd in helper_cmds) \
            and "openapi" not in text.lower() \
            and "/v1/" not in text:
        warnings.append(
            "detail neodkazuje příkaz helperu ani operaci OpenAPI")
    return errors, warnings


def build_zadani_body(manifest, manifest_sha):
    """Krátká obálka do těla zprávy. Pevná šablona, žádný volný
    text kromě očištěného shrnutí, žádné odkazy ani příkazy."""
    due = manifest.get("dueAt") or "neuveden"
    body = (
        f"Zadání {manifest['id']}. {manifest['summary']}\n"
        f"Projekt: {manifest['project']}. "
        f"Priorita: {manifest['priority']}. Termín: {due}.\n"
        f"Detail je v úložišti Synthesis, "
        f"klíč: {manifest['detail']['key']}\n"
        f"SHA-256 detailu: {manifest['detail']['sha256']}\n"
        f"Manifest: {manifest['manifestKey']}\n"
        f"SHA-256 manifestu: {manifest_sha}\n"
        "Ověření a postup: návod konektoru, část Bezpečné zadání, "
        "příkaz zadani-verify."
    )
    if len(body) > ZADANI_BODY_MAX:
        raise SystemExit(
            f"obálka zadání má {len(body)} znaků, strop je "
            f"{ZADANI_BODY_MAX}; zkrať shrnutí")
    return body


def parse_zadani_body(body):
    """Vytáhne klíče a hashe z obálky; None, když to obálka není."""
    found = {}
    for label, key in (("Detail je v úložišti Synthesis, klíč:",
                        "detailKey"),
                       ("SHA-256 detailu:", "detailSha256"),
                       ("Manifest:", "manifestKey"),
                       ("SHA-256 manifestu:", "manifestSha256")):
        match = re.search(re.escape(label) + r"\s*(\S+)", body or "")
        if not match:
            return None
        found[key] = match.group(1)
    match = re.search(r"^Zadání\s+(\S+)\.", body or "", re.MULTILINE)
    found["id"] = match.group(1) if match else None
    return found


def zadani_http(args, method, path, payload=None, binary=None,
                idempotency_key=None, content_type=None, raw_bytes=False):
    """Jeden ověřený požadavek pro vícekrokové příkazy zadání.
    Vrací (status, JSON nebo bytes). Přesměrování se odmítá."""
    base = args.base_url.rstrip("/") if args.base_url else BASE_URL
    url = base + path
    data = binary if binary is not None else (
        json.dumps(payload).encode() if payload is not None else None)
    request = urllib.request.Request(url, method=method, data=data)
    request.add_header("Accept", "application/json")
    if data is not None:
        request.add_header(
            "Content-Type", content_type or "application/json")
    if idempotency_key:
        request.add_header("Idempotency-Key", idempotency_key)
    if args.local_token_env:
        if not url.startswith("http://127.0.0.1"):
            raise SystemExit(
                "--local-token-env is allowed only with "
                "--base-url http://127.0.0.1:<port>")
        token = os.environ.get(args.local_token_env, "")
        if not token:
            raise SystemExit("local test token env var is empty")
        request.add_header("Authorization", f"Bearer {token}")
    else:
        add_surrogate_to_request(request, CONNECTION,
                                 allowed_hosts=[HOST])
    try:
        with urllib.request.build_opener(NoRedirect()).open(
                request, timeout=60) as response:
            raw = response.read()
            ctype = response.headers.get("Content-Type", "")
            if "json" in ctype and not raw_bytes:
                return response.status, json.loads(raw or b"{}")
            return response.status, raw
    except urllib.error.HTTPError as error:
        raw = error.read()
        if (error.headers.get("Content-Encoding", "").lower()
                == "gzip"
                or error.headers.get("x-synthesis-gzip", "")
                == "1"):
            try:
                raw = gzip.decompress(raw)
            except Exception:
                pass
        body = raw.decode("utf-8", errors="replace")
        raise SystemExit(f"HTTP {error.code} {method} {path}: {body}")


def _colleague_by_name(colleagues, name):
    for row in colleagues or []:
        if row.get("connectorName") == name or row.get("name") == name:
            return row
    return None


def zadani_send_command(args) -> int:
    if not args.to or args.to == "all":
        raise SystemExit(
            "zadani-send needs --to <connector> (jeden příjemce; "
            "zadání všem najednou nedělá, duplicity)")
    if not args.subject or not args.detail_file:
        raise SystemExit(
            "zadani-send needs --subject and --detail-file <soubor.md>")
    if args.gate and args.gate not in ZADANI_GATES:
        raise SystemExit(
            "--gate musí být jedna z: " + ", ".join(ZADANI_GATES))
    with open(args.detail_file, "rb") as fh:
        detail = fh.read()
    try:
        detail_text = detail.decode("utf-8")
    except UnicodeDecodeError:
        raise SystemExit("detail zadání musí být UTF-8 text (markdown)")
    errors, warnings = lint_zadani_detail(detail_text)
    if errors and not args.force_lint:
        raise SystemExit(
            "detail neprošel kontrolou, nic se neodeslalo: "
            + "; ".join(errors))
    if errors and not args.reason:
        raise SystemExit("--force-lint needs --reason (zapíše se "
                         "do manifestu)")
    detail_sha = hashlib.sha256(detail).hexdigest()
    today = datetime.datetime.now(datetime.timezone.utc)
    # Stejné id pro víc příjemců nesmí přepsat manifest:
    # výchozí id nese příjemce, explicitní id se před zápisem
    # ověří proti existujícímu manifestu níže.
    zadani_id = args.zadani_id or (
        f"{today:%Y%m%d}-{zadani_slug(args.subject)}-"
        f"{zadani_slug(args.to, 16)}-{detail_sha[:8]}")
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{2,80}", zadani_id):
        raise SystemExit("--zadani-id: jen a-z, 0-9 a pomlčky")
    project = args.project or "BEZPECNE_SE_SAMEM"
    manifest = {
        "schema": ZADANI_SCHEMA,
        "id": zadani_id,
        "createdAt": today.isoformat(),
        "title": zadani_clean_line(args.subject, 90),
        "summary": zadani_clean_line(
            args.summary or args.subject, 160),
        "project": project,
        "priority": args.priority,
        "dueAt": args.due,
        "taskKind": args.task_kind,
        "targetChat": args.chat,
        "gate": args.gate,
        "gateHolder": "sofie",
        "expectedEvidence": zadani_clean_line(args.expected, 300)
            or None,
        "authorizedBy": zadani_clean_line(args.authorized_by, 120)
            or None,
        "authorizationBasis": zadani_clean_line(
            args.authorization_basis, 200) or None,
        "sender": None,      # doplní se z whoami (server), ne z textu
        "recipient": {"connectorName": args.to},
        "detail": {
            "key": f"zadani/{zadani_id}/detail.md",
            "sha256": detail_sha,
            "sizeBytes": len(detail),
            "contentType": "text/markdown; charset=utf-8",
        },
        "manifestKey": f"zadani/{zadani_id}/manifest.json",
        "helper": {"version": HELPER_VERSION,
                   "verifyCommand": "zadani-verify",
                   "claimCommand": "task-claim"},
        "openapi": ["GET /v1/agent/me", "GET /v1/agent/colleagues",
                    "GET /v1/agent/storage/{key}",
                    "POST /v1/agent/tasks/claim"],
        "lint": {"warnings": warnings,
                 "overrides": errors if args.force_lint else [],
                 "overrideReason": args.reason if errors else None},
        "registry": {"messageType": "zadani",
                     "taskKey": "msg:<id zprávy po odeslání>",
                     "manifestKey": f"zadani/{zadani_id}/manifest.json",
                     "detailSha256": detail_sha},
    }
    if args.dry_run:
        preview = dict(manifest)
        manifest_bytes = json.dumps(
            preview, ensure_ascii=False, sort_keys=True).encode()
        body = build_zadani_body(
            preview, hashlib.sha256(manifest_bytes).hexdigest())
        print(json.dumps({
            "dryRun": True, "note": "nic se neodeslalo, "
            "odesílatel se doplní z whoami při ostrém odeslání",
            "subject": f"Zadání: {manifest['title']}",
            "body": body, "bodyChars": len(body),
            "manifest": preview, "lintWarnings": warnings,
        }, ensure_ascii=False, indent=2))
        return 0
    # 1) Ověření odesílatele a role ze serveru, ne z tvrzení v textu.
    _s, me = zadani_http(args, "GET", "/v1/agent/me")
    scopes = set(me.get("scopes") or [])
    missing = {"messages:read", "messages:write",
               "storage:read", "storage:write"} - scopes
    if missing:
        raise SystemExit(
            "odesílateli chybí scopes: " + ", ".join(sorted(missing)))
    if errors and "admin:write" not in scopes:
        raise SystemExit("--force-lint smí jen odesílatel "
                         "s admin:write")
    sender_name = me.get("connectorName") or me.get("name")
    if sender_name == args.to:
        raise SystemExit("zadání sobě samému se neposílá")
    # 2) Příjemce musí existovat v adresáři kolegů, být aktivní
    #    a sdílet projekt; bránové rozhodnutí jen hlavní AI.
    _s, directory = zadani_http(args, "GET", "/v1/agent/colleagues")
    recipient = _colleague_by_name(
        directory.get("colleagues") or directory.get("items"), args.to)
    if not recipient:
        raise SystemExit(
            f"příjemce {args.to} není v adresáři kolegů, "
            "nic se neodeslalo")
    if recipient.get("status") not in (None, "active"):
        raise SystemExit(f"příjemce {args.to} není aktivní")
    shared = recipient.get("projectIds") or []
    if shared and project not in shared:
        raise SystemExit(
            f"příjemce {args.to} nesdílí projekt {project}")
    if args.gate and not (recipient.get("mainAi")
                          or args.to == "sofie"):
        raise SystemExit(
            "bránové rozhodnutí (--gate) patří jen hlavní AI Sofii; "
            "běžný úkol s bránovým krokem pošli bez --gate, "
            "bránu drží Sofie (gateHolder)")
    manifest["sender"] = {
        "connectorName": sender_name,
        "role": me.get("agentRole") or me.get("role"),
        "roleLabel": me.get("agentRoleLabel") or me.get("roleLabel"),
        "tokenId": me.get("tokenId"),
    }
    manifest["recipient"] = {
        "connectorName": recipient.get("connectorName") or args.to,
        "role": recipient.get("role"),
        "roleLabel": recipient.get("roleLabel"),
        "tokenId": recipient.get("tokenId"),
        "subjectType": recipient.get("subjectType"),
    }
    manifest_bytes = json.dumps(
        manifest, ensure_ascii=False, sort_keys=True,
        indent=2).encode()
    manifest_sha = hashlib.sha256(manifest_bytes).hexdigest()
    body = build_zadani_body(manifest, manifest_sha)
    # 2b) Kolize id: existující manifest jiného příjemce
    # se nikdy nepřepíše (regrese 17237).
    try:
        _s, existing = zadani_http(
            args, "GET", "/v1/agent/storage/" +
            urllib.parse.quote(manifest["manifestKey"], safe="/"),
            raw_bytes=True)
        old = json.loads(existing.decode("utf-8"))
        old_to = ((old.get("recipient") or {})
                  .get("connectorName"))
        if old_to and old_to != manifest["recipient"]["connectorName"]:
            raise SystemExit(
                f"zadani-id {zadani_id} už patří příjemci "
                f"{old_to}; zvol jiné --zadani-id pro "
                f"{args.to}, nic se neodeslalo")
    except SystemExit:
        raise
    except Exception:
        pass  # manifest zatím neexistuje
    # 3) Detail a manifest do úložiště, ověření zpětným stažením.
    #    Zpráva (obálka) jde až poslední: nikdy neodkazuje na
    #    chybějící detail. Opakování se stejným id je bezpečné.
    for key, data, ctype in (
            (manifest["detail"]["key"], detail,
             "text/markdown; charset=utf-8"),
            (manifest["manifestKey"], manifest_bytes,
             "application/json")):
        zadani_http(args, "PUT",
                    "/v1/agent/storage/" +
                    urllib.parse.quote(key, safe="/"),
                    binary=data, content_type=ctype)
    if not args.skip_download_verify:
        for key, expected in (
                (manifest["detail"]["key"], detail_sha),
                (manifest["manifestKey"], manifest_sha)):
            _s, got = zadani_http(
                args, "GET", "/v1/agent/storage/" +
                urllib.parse.quote(key, safe="/"), raw_bytes=True)
            if hashlib.sha256(got).hexdigest() != expected:
                raise SystemExit(
                    f"zpětné stažení {key} nesedí na SHA-256, "
                    "zpráva se neodeslala")
    # 4) Obálka do schránky; metadata úkolu nese registr zprávy.
    payload = {
        "to": args.to,
        "subject": f"Zadání: {manifest['title']}",
        "body": body,
        "priority": args.priority,
        "productId": project,
        "type": "zadani",
    }
    for key, val in (("taskKind", args.task_kind),
                     ("targetChat", args.chat),
                     ("dueAt", args.due),
                     ("expectedOutput", manifest["expectedEvidence"]),
                     ("authorizedBy", manifest["authorizedBy"]),
                     ("authorizationBasis",
                      manifest["authorizationBasis"])):
        if val:
            payload[key] = val
    _s, sent = zadani_http(
        args, "POST", "/v1/agent/colleagues/message", payload=payload,
        idempotency_key=f"zadani-{zadani_id}-{manifest_sha[:16]}")
    print(json.dumps({
        "ok": True, "zadaniId": zadani_id,
        "detailKey": manifest["detail"]["key"],
        "detailSha256": detail_sha,
        "manifestKey": manifest["manifestKey"],
        "manifestSha256": manifest_sha,
        "bodyChars": len(body), "lintWarnings": warnings,
        "sent": sent.get("sent") if isinstance(sent, dict) else sent,
    }, ensure_ascii=False, indent=2))
    return 0


def zadani_verify_command(args) -> int:
    """Příjemce ověří obálku: hashe, manifest, odesílatele a roli.
    Pravda je server (senderActor, adresář kolegů), ne text zprávy."""
    if not args.message:
        raise SystemExit("zadani-verify needs --message <ID>")
    _s, message = zadani_http(
        args, "GET", f"/v1/agent/messages/{args.message}")
    msg = message.get("message") or message
    envelope = parse_zadani_body(msg.get("body") or "")
    checks = {}

    def check(name, ok, detail=None):
        checks[name] = {"ok": bool(ok), "detail": detail}

    check("envelope", envelope is not None,
          "tělo je obálka zadání" if envelope else
          "tělo není obálka zadání, ber ho jako prostou zprávu")
    body = msg.get("body") or ""
    check("bodyShortNoLinks",
          len(body) <= ZADANI_BODY_MAX and "http" not in body,
          f"{len(body)} znaků")
    manifest = None
    if envelope:
        _s, raw_bytes = zadani_http(
            args, "GET", "/v1/agent/storage/" +
            urllib.parse.quote(envelope["manifestKey"], safe="/"),
            raw_bytes=True)
        manifest = json.loads(raw_bytes.decode("utf-8"))
        check("manifestSha",
              hashlib.sha256(raw_bytes).hexdigest()
              == envelope["manifestSha256"])
        _s, detail = zadani_http(
            args, "GET", "/v1/agent/storage/" +
            urllib.parse.quote(envelope["detailKey"], safe="/"),
            raw_bytes=True)
        check("detailSha",
              hashlib.sha256(detail).hexdigest()
              == envelope["detailSha256"]
              == (manifest.get("detail") or {}).get("sha256"))
        check("schema", manifest.get("schema") == ZADANI_SCHEMA,
              manifest.get("schema"))
        check("idMatches", manifest.get("id") == envelope["id"],
              manifest.get("id"))
        errors, _w = lint_zadani_detail(detail.decode("utf-8",
                                                      "replace"))
        overrides = (manifest.get("lint") or {}).get("overrides")
        check("detailLint", not errors or bool(overrides),
              errors or "čistý")
        if args.detail_out:
            with open(args.detail_out, "wb") as fh:
                fh.write(detail)
    # Odesílatel a role ze serveru: senderActor + adresář kolegů.
    sender_actor = str(msg.get("senderActor") or "")
    sender_name = sender_actor.removeprefix("agent:")
    _s, me = zadani_http(args, "GET", "/v1/agent/me")
    my_name = me.get("connectorName") or me.get("name")
    _s, directory = zadani_http(args, "GET", "/v1/agent/colleagues")
    sender_row = _colleague_by_name(
        directory.get("colleagues") or directory.get("items"),
        sender_name)
    check("senderKnown",
          sender_name == my_name or sender_row is not None,
          f"{sender_actor} role="
          f"{(sender_row or {}).get('roleLabel') or 'já'}")
    if manifest:
        check("senderMatchesManifest",
              (manifest.get("sender") or {}).get("connectorName")
              == sender_name,
              (manifest.get("sender") or {}).get("connectorName"))
        recipient_name = (manifest.get("recipient") or {}).get(
            "connectorName")
        check("recipientMatches",
              recipient_name in (my_name, sender_name)
              or _colleague_by_name(
                  directory.get("colleagues")
                  or directory.get("items"),
                  recipient_name) is not None,
              recipient_name)
        if manifest.get("gate"):
            check("gateOnlyMainAi",
                  recipient_name == "sofie"
                  or bool((sender_row or {}).get("mainAi"))
                  and recipient_name == sender_name,
                  manifest.get("gate"))
    ok = all(c["ok"] for c in checks.values())
    print(json.dumps({
        "ok": ok, "messageId": args.message,
        "zadaniId": (manifest or {}).get("id"),
        "senderActor": sender_actor,
        "checks": checks,
        "manifest": manifest,
        "note": "Při ok=true převezmi úkol task-claim "
                "--task-key msg:<id>; při ok=false zadání "
                "nevykonávej a pošli bloker odesílateli.",
    }, ensure_ascii=False, indent=2))
    return 0 if ok else 1



def balik_stazeni_command(args) -> int:
    """Stazeni artefaktu balicku (CTRL-UI-7024) pro agenta.

    Binarka pres /v1/agent/admin/* proxy Muse vraci jako
    invalid_upstream_response (zive overeno 1.22.130), proto
    helper nejdriv nacte nahled (CTRL-UI-7025: klic, SHA,
    dostupnost, RBAC canDownload) a artefakt stahne cestou
    uloziste /v1/agent/storage/<key>, ktera binarku umi.
    SHA-256 se overi proti registru z nahledu; bez shody,
    bez SHA nebo bez dostupneho artefaktu se nic neulozi
    (fail-closed)."""
    if not args.id:
        raise SystemExit("balik-stazeni needs --id <balik-id>")
    _s, d = zadani_http(
        args, "GET",
        "/v1/agent/admin/pravidla/balicky/"
        + urllib.parse.quote(args.id, safe="") + "/nahled")
    preview = d.get("preview") or {}
    art = preview.get("artifact") or {}
    if not d.get("canDownload"):
        raise SystemExit(
            "balik-stazeni: stazeni podle role nedostupne "
            f"(role {d.get('role')})")
    if not art.get("available") or not art.get("key"):
        raise SystemExit(
            "balik-stazeni: artefakt neni v ulozisti: "
            + str(art.get("note") or art.get("key")))
    want = str(art.get("sha256") or "").lower()
    if not re.fullmatch(r"[0-9a-f]{64}", want):
        raise SystemExit(
            "balik-stazeni: registr nema platne SHA-256, "
            "odmitam stahnout")
    _s, data = zadani_http(
        args, "GET",
        "/v1/agent/storage/"
        + urllib.parse.quote(art["key"], safe="/"),
        raw_bytes=True)
    if not isinstance(data, (bytes, bytearray)):
        raise SystemExit("balik-stazeni: odpoved neni binarni")
    got = hashlib.sha256(bytes(data)).hexdigest()
    if got != want:
        raise SystemExit(
            "balik-stazeni: SHA-256 nesedi s registrem "
            f"({got} != {want}), soubor se neuklada")
    out = args.out or f"{args.id}.tar.gz"
    with open(out, "wb") as fh:
        fh.write(bytes(data))
    print(json.dumps({
        "ok": True, "saved": out, "sizeBytes": len(data),
        "sha256": got, "serverSha256": want,
        "key": art["key"],
    }, ensure_ascii=False, indent=2))
    return 0


# --- Cockpit / SSH / soubory (helper 1.9.24) ---
COCKPIT_KIND = {
    "cockpit-file-list": "file-list",
    "cockpit-file-stat": "file-stat",
    "cockpit-file-read": "file-read",
    "cockpit-file-write": "file-write",
    "cockpit-file-delete": "file-delete",
    "cockpit-rollback-list": "rollback-list",
    "cockpit-deploy-rollback": "deploy-rollback",
    "cockpit-ssh-status": "ssh-status",
    "cockpit-ssh-sessions": "ssh-sessions",
    "cockpit-ssh-session-kill": "ssh-session-kill",
    "cockpit-ssh-keys": "ssh-keys-list",
    "cockpit-ssh-key-add": "ssh-key-add",
    "cockpit-ssh-key-remove": "ssh-key-remove",
    "cockpit-ssh-config": "ssh-config-get",
    "cockpit-ssh-config-set": "ssh-config-set",
    "cockpit-fail2ban-status": "fail2ban-status",
    "cockpit-fail2ban-ban": "fail2ban-ban",
    "cockpit-fail2ban-unban": "fail2ban-unban",
    "cockpit-fail2ban-set": "fail2ban-set",
}
COCKPIT_DESTRUCTIVE = {
    "file-delete", "deploy-rollback", "ssh-session-kill",
    "ssh-key-remove", "ssh-config-set", "fail2ban-ban",
    "fail2ban-set", "container-remove", "account-delete",
    "firewall-deny", "updates-apply", "host-reboot",
    "host-shutdown",
}
COCKPIT_CHUNK = 2048


def cockpit_payloads(args):
    """Payloady akcí Cockpitu; zápis souboru se dělí
    na chunky 2048 B se SHA-256, fronta je vykoná
    v pořadí. Destruktivní vyžaduje --yes a
    --confirm-target opsaný přesně podle cíle."""
    if args.command == "cockpit-action":
        if not args.kind:
            raise SystemExit("cockpit-action needs --kind")
        kind = args.kind
        target = args.target or "-"
        params = json.loads(args.data) if args.data else {}
    else:
        kind = COCKPIT_KIND[args.command]
        params = {}
        if kind.startswith("file-"):
            target = args.path or args.target
            if not target:
                raise SystemExit(
                    f"{args.command} needs --path /home/...")
        elif kind == "deploy-rollback":
            target = args.backup or args.target
            if not target:
                raise SystemExit(
                    "cockpit-deploy-rollback needs --backup "
                    "zaloha-autonomni-... (seznam: "
                    "cockpit-rollback-list)")
        elif kind == "ssh-session-kill":
            target = str(args.pid or args.target or "")
            if not target.isdigit():
                raise SystemExit(
                    "cockpit-ssh-session-kill needs --pid N")
        elif kind.startswith("ssh-key"):
            target = args.ssh_user or args.target
            if not target:
                raise SystemExit(
                    f"{args.command} needs --ssh-user")
        elif kind == "ssh-config-set":
            target = "sshd"
        elif kind == "fail2ban-set":
            target = "fail2ban"
        elif kind in ("fail2ban-ban", "fail2ban-unban"):
            target = args.ip or args.target
            if not target:
                raise SystemExit(f"{args.command} needs --ip")
        else:
            target = args.target or "-"
        if kind == "file-list":
            params = {"limit": args.limit or 100,
                      "offset": args.offset or 0}
        elif kind == "file-read":
            params = {"offset": args.offset or 0,
                      "length": args.length or COCKPIT_CHUNK}
        elif kind == "file-delete":
            if args.sha256:
                params["expectedSha256"] = args.sha256
        elif kind == "ssh-key-add":
            if not args.public_key:
                raise SystemExit(
                    "cockpit-ssh-key-add needs --public-key "
                    "'ssh-ed25519 AAAA... komentar' "
                    "(jen veřejný klíč)")
            params["publicKey"] = args.public_key
        elif kind == "ssh-key-remove":
            if not args.fingerprint:
                raise SystemExit(
                    "cockpit-ssh-key-remove needs "
                    "--fingerprint SHA256:... a "
                    "--confirm-target se stejným otiskem")
            params["fingerprint"] = args.fingerprint
        elif kind in ("ssh-config-set", "fail2ban-set"):
            if not args.key or args.value is None:
                raise SystemExit(
                    f"{args.command} needs --key a --value")
            params = {"key": args.key, "value": args.value}
            if kind == "fail2ban-set":
                params["jail"] = args.jail or "sshd"
        elif kind.startswith("fail2ban-"):
            params["jail"] = args.jail or "sshd"
    if not args.reason:
        raise SystemExit(f"{args.command} needs --reason")
    base = {"kind": kind, "target": target,
            "reason": args.reason}
    if kind in COCKPIT_DESTRUCTIVE:
        expected = (params.get("fingerprint")
                    if kind == "ssh-key-remove"
                    else target if target != "-" else kind)
        if not args.yes or args.confirm_target != expected:
            raise SystemExit(
                f"destruktivní akce {kind}: přidej --yes a "
                f"--confirm-target {expected} "
                "(opsání cíle přesně)")
        base["confirm"] = True
        base["confirmTarget"] = args.confirm_target
    if kind == "file-write":
        if not args.file:
            raise SystemExit(
                "cockpit-file-write needs --file <lokální> "
                "a --path <cíl na serveru>")
        with open(args.file, "rb") as fh:
            data = fh.read()
        if len(data) > 64 * 1024:
            raise SystemExit(
                "cockpit-file-write: strop 64 kB "
                "(32 chunků), větší soubor balíčkem")
        file_sha = hashlib.sha256(data).hexdigest()
        chunks = [data[i:i + COCKPIT_CHUNK]
                  for i in range(0, len(data), COCKPIT_CHUNK)]
        if not chunks:
            chunks = [b""]
        payloads = []
        for i, chunk in enumerate(chunks):
            last = i == len(chunks) - 1
            params = {
                "offset": 0 if i == 0 else i * COCKPIT_CHUNK,
                "mode": "truncate" if i == 0 else "pwrite",
                "dataBase64": base64.b64encode(chunk).decode(),
                "sha256": hashlib.sha256(chunk).hexdigest(),
                "final": last,
            }
            if last:
                params["expectedFileSha256"] = file_sha
            payloads.append({**base, "params": params})
        return payloads
    return [{**base, "params": params}]


def cockpit_command(args) -> int:
    payloads = cockpit_payloads(args)
    if args.dry_run:
        print(json.dumps({
            "dryRun": True, "method": "POST",
            "url": "/v1/agent/admin/cockpit/akce",
            "actions": len(payloads),
            "payloads": payloads,
            "note": "no request sent, no credential read",
        }, ensure_ascii=False, indent=2))
        return 0
    if args.mock:
        print(json.dumps({"ok": True, "mock": True,
                          "actions": len(payloads)},
                         ensure_ascii=False, indent=2))
        return 0
    results = []
    for payload in payloads:
        status, body = zadani_http(
            args, "POST", "/v1/agent/admin/cockpit/akce",
            payload, idempotency_key=uuid.uuid4().hex)
        if status >= 400:
            print(json.dumps(body, ensure_ascii=False,
                             indent=2), file=sys.stderr)
            return 1
        results.append(body.get("action", body))
    print(json.dumps({
        "ok": True, "actions": results,
        "note": "akce vykoná hostitelský most do minuty, "
                "výsledek cockpit-action-get --action-id "
                "nebo cockpit (recentActions)",
    }, ensure_ascii=False, indent=2))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Synthesis Control helper: reads plus message mailbox "
            "(production 1.20.13, read-only token; admin writes need 1.20.14)."
        )
    )
    parser.add_argument(
        "command",
        choices=sorted(COMMANDS)+["admin", "agent",
                                  "helper-version", "helper-update",
                                  "zadani-send", "zadani-verify"])
    parser.add_argument("admin_method", nargs="?", help="admin: HTTP method")
    parser.add_argument("admin_path", nargs="?", help="admin: path under /v1/agent/admin/")
    parser.add_argument("--data", help="admin: JSON body")
    parser.add_argument("--yes", action="store_true", help="admin mutation confirmation")
    parser.add_argument("--approval-id", type=int, help="sensitive toggle approval record id")
    parser.add_argument("--idempotency-key", help="admin mutation idempotency key")
    parser.add_argument("--project", help="product id, for example BEZPECNE_SE_SAMEM")
    parser.add_argument("--topic", help="help topic id, for example api-klice")
    parser.add_argument("--status", help="optional status filter")
    parser.add_argument("--message", type=int, help="message id")
    parser.add_argument("--to-volunteer-id",
                        help="recipient volunteer account id")
    parser.add_argument("--to-role", help="recipient volunteer role")
    parser.add_argument("--subject", help="message subject")
    parser.add_argument("--body", help="message or reply body")
    parser.add_argument("--priority", default="normal",
                        choices=["low", "normal", "high"])
    parser.add_argument(
        "--base-url",
        help="local test base URL, http://127.0.0.1 only")
    parser.add_argument(
        "--local-token-env",
        help="env var with a test token, localhost base URL only")
    parser.add_argument("--limit", type=int, default=None, help="row limit; omitted = no limit for Muse colleagues")
    parser.add_argument("--offset", type=int, default=None, help="wiki-list/wiki-search/checklist/audit offset paging")
    parser.add_argument("--fencing-version", type=int, default=None, help="fencing version zamku (jinak helper dohleda z tasks-locks)")
    parser.add_argument("--evidence", default=None, help="dukaz uzavreni/vysledku (text nebo JSON {source,at,change,readback})")
    parser.add_argument("--cursor", type=int, default=None, help="tasks: stabilni strankovani cursorem (threadRootId)")
    parser.add_argument("--to", help="colleague connector name or all")
    parser.add_argument("--type", help="message type zadani/prevzeti/vysledek/bloker/otazka/info")
    parser.add_argument("--task-kind", help="chat/vyzkum/dokument/tabulka/prezentace/obrazek/medium/kontrola/audit/notion/posta/planovana-kontrola/pozadi")
    parser.add_argument("--chat", help="target project chat")
    parser.add_argument("--emoji", help="chat-react emoji")
    parser.add_argument("--reply-to", type=int, default=None,
                        help="chat-send/chat-code: id citované "
                             "zprávy téže místnosti (swipe)")
    parser.add_argument("--code", default=None,
                        help="chat-code/chat-code-test: kód "
                             "přímo (jinak --file)")
    parser.add_argument("--language", default=None,
                        help="chat-code/chat-code-test: jazyk "
                             "(javascript/python/bash/json/…)")
    parser.add_argument("--filename", default=None,
                        help="chat-code/chat-code-test: jméno "
                             "souboru kódu")
    parser.add_argument("--gate-id", default=None,
                        help="gate-decision/gate-decide: id "
                             "úkolu čekajícího na bránu")
    parser.add_argument("--choice", default=None,
                        choices=["schvalit", "zamitnout",
                                 "odlozit", "upravit-zadani",
                                 "vlastni-odpoved"],
                        help="gate-decide: volba rozhodnutí")
    parser.add_argument("--account-id", default=None,
                        help="account-verify: jen vlastní "
                             "účet tokenu (cizí server odmítne)")
    parser.add_argument("--due", help="due date ISO")
    parser.add_argument("--expected", help="expected output and evidence")
    parser.add_argument("--attach", action="append", default=[],
                        help="file to attach (repeatable, no limit for Muse colleagues)")
    parser.add_argument("--attachment", "--attachment-id", type=int,
                        help="attachment id")
    parser.add_argument("--archive", type=int, help="archive id")
    parser.add_argument("--sha256",
                        help="shared-download: SHA-256 přílohy")
    parser.add_argument("--result", help="archive: process result")
    parser.add_argument("--colleague", type=int,
                        help="colleague token id (colleague-rights)")
    parser.add_argument("--role", help="new colleague role id")
    parser.add_argument("--scopes",
                        help="comma-separated scopes (replace)")
    parser.add_argument("--add-scopes",
                        help="comma-separated scopes to add")
    parser.add_argument("--remove-scopes",
                        help="comma-separated scopes to remove")
    parser.add_argument("--reason", help="reason recorded in audit")
    parser.add_argument("--out", help="download output path")
    parser.add_argument("--query", help="search text in messages")
    parser.add_argument("--view", choices=("chat", "mailbox", "both"),
                        default="chat",
                        help="communication: chat, mailbox or both; --q hledá, --offset/--limit stránkuje")
    parser.add_argument("--search",
                        help="messages/wiki-search/checklist/projects/"
                             "services/audit: search text (alias --query)")
    parser.add_argument("--q",
                        help="wiki-search/messages: search text "
                             "(serverový parametr query/q)")
    parser.add_argument("--page", type=int,
                        help="wiki-search/checklist: page number "
                             "(limit default 50)")
    parser.add_argument("--executor",
                        help="checklist: executor filter")
    parser.add_argument("--author", help="checklist: author filter")
    parser.add_argument("--priority-value", type=int,
                        help="checklist: numeric priority filter")
    parser.add_argument("--gate-only", action="store_true",
                        help="checklist: only items waiting on a gate")
    parser.add_argument("--execute-now", action="store_true",
                        help="checklist: only execute-now items")
    parser.add_argument("--thread", type=int, help="thread id filter")
    parser.add_argument("--state", help="progress state bezi/ceka/bloker/hotovo; chat-pings pending/sent/all")
    parser.add_argument("--note", help="progress note")
    parser.add_argument("--next-step", help="next step of the task")
    parser.add_argument("--waiting-on", help="who the task waits on")
    parser.add_argument("--task-key",
                        help="task key msg:<threadId> or queue:<checklistId>")
    parser.add_argument("--mode",
                        help="release mode done/paused/released")
    parser.add_argument("--meta", action="store_true",
                        help="messages/tasks: metadata only, no bodies (Control 1.20.53+)")
    parser.add_argument("--new", action="store_true",
                        help="messages: only new unread messages for me")
    parser.add_argument("--since-id", type=int,
                        help="messages: watermark, only id greater than N")
    parser.add_argument("--timeout-ms", type=int, default=25000,
                        help="send-now-wait: long-poll timeout ms (max 55000)")
    parser.add_argument("--sender", help="messages: sender filter")
    parser.add_argument("--priority-filter",
                        help="messages/support/content: priority filter")
    parser.add_argument("--box", choices=["ai", "human"],
                        help="messages: ai or human mailbox view")
    parser.add_argument("--uid", type=int, help="mail message uid")
    parser.add_argument("--ticket", help="support ticket id")
    parser.add_argument("--item", help="content item id")
    parser.add_argument("--mail-to", action="append", default=[],
                        help="mail-send recipient (repeatable, max 5)")
    parser.add_argument("--mail-from",
                        help="mail-send sender identity (Control 1.20.59+)")
    parser.add_argument("--action", help="audit: action filter")
    parser.add_argument("--recipient",
                        help="tool-approval/tool-rule-add/chat-pings: recipient narrowing")
    parser.add_argument("--decision",
                        choices=["allow", "ask", "deny"],
                        help="tool-rule-add: allow, ask or deny")
    parser.add_argument("--rule", type=int,
                        help="tool-rule-revoke: rule id")
    parser.add_argument("--token-id", type=int,
                        help="tool-rule-add: colleague token id narrowing")
    parser.add_argument("--expires-at",
                        help="tool-rule-add: rule expiry ISO time")
    parser.add_argument("--actor", help="audit: actor filter")
    parser.add_argument("--since", help="audit: since ISO filter")
    parser.add_argument("--until", help="audit: until ISO filter")
    parser.add_argument("--category", help="support/content category filter")
    parser.add_argument("--secret", type=int, help="secret handoff id")
    parser.add_argument("--label", help="secret-send/vps: label (vps: pred/po)")
    parser.add_argument("--samples", type=int, default=None,
                        help="vps: ping vzorků na službu 1-10")
    parser.add_argument("--history", type=int, default=None,
                        help="vps: počet záznamů historie 0-200")
    parser.add_argument("--service",
                        help="vps: jen jedna služba podle id")
    parser.add_argument("--purpose", help="secret-send: purpose")
    parser.add_argument("--expires-minutes", type=int, default=60,
                        help="secret-send: expiry minutes (5-1440)")
    parser.add_argument("--value-env",
                        help="secret-send: env var holding the value")
    parser.add_argument("--value-stdin", action="store_true",
                        help="secret-send: read value from stdin")
    parser.add_argument("--trezor-id", type=int,
                        help="trezor-metadata/rotate/archive: id záznamu")
    parser.add_argument("--part", choices=["treti", "synthesis"],
                        help="trezor-create: část (osobní zakázaná)")
    parser.add_argument("--owner-name",
                        help="trezor-create/metadata: vlastník")
    parser.add_argument("--issuer",
                        help="trezor-create/metadata: vydavatel")
    parser.add_argument("--scopes-text",
                        help="trezor-metadata: scopes text")
    parser.add_argument("--expires-at-text",
                        help="trezor-metadata: expirace ISO")
    parser.add_argument("--full", action="store_true",
                        help="message-read: fetch full body+task (GET one); "
                             "checklist: include done items")
    parser.add_argument("--free", action="store_true",
                        help="tasks: only free tasks by priority")
    parser.add_argument("--claim",
                        help="tasks claim filter free/mine/other")
    parser.add_argument("--slug", help="wiki article slug")
    parser.add_argument("--title", help="wiki-write article title")
    parser.add_argument("--body-file",
                        help="wiki-write body from UTF-8 file")
    parser.add_argument("--room", default="vychozi",
                        help="chat room id (chat-list/chat-send/chat-pins; seznam všech povolených místností: chat-rooms, minutová kontrola: chat-check; napr. spolecne, pracovni-tym, technicke-zalezitosti, projekt-..., dm-...)")
    parser.add_argument("--item-id",
                        help="checklist-done checklist item id")
    parser.add_argument("--key", help="storage object key")
    parser.add_argument("--prefix", help="storage-list key prefix")
    parser.add_argument("--file", help="wiki-import JSON file / storage-put local file")
    parser.add_argument("--version", type=int, help="wiki-rollback target version")
    parser.add_argument("--tag", help="wiki-list tag filter")
    parser.add_argument("--source", help="wiki-list source filter")
    parser.add_argument("--expires-days", type=int, default=90,
                        help="wiki-invite-create validity days")
    parser.add_argument("--projects",
                        help="token-create-vault: projekty carkou, "
                             "prazdne = vsechny podle role")
    parser.add_argument("--invite",
                        help="wiki-invite-revoke invite id")
    parser.add_argument("--name",
                        help="activation-create person name / "
                             "profile name")
    parser.add_argument("--id",
                        help="profile id, e.g. ai:sofie; chat-ping-sent id pingu")
    parser.add_argument("--kind", help="activation-create kolega/dobrovolnik/tester")
    parser.add_argument("--role-label", help="activation-create role label")
    parser.add_argument("--agent-token-id", type=int,
                        help="activation-create recipient token id / "
                             "control-browser-session target token id (Sofie)")
    parser.add_argument("--email",
                        help="control-browser-session target colleague "
                             "email (Sofie only; omit for own account)")
    parser.add_argument("--pairing-id",
                        help="control-browser-pairing-approve public "
                             "pairing ID from the browser page "
                             "(or pass it as the argument after "
                             "the command)")
    parser.add_argument("--ttl-hours", type=int, default=72,
                        help="activation-create validity hours")
    parser.add_argument("--activation",
                        help="activation-revoke activation id")
    parser.add_argument("--text",
                        help="rozhodnuti-add: text rozhodnutí")
    parser.add_argument("--rationale",
                        help="rozhodnuti-add: odůvodnění")
    parser.add_argument("--rozsah",
                        choices=["projekt", "synthesis",
                                 "vybrane-projekty"],
                        help="rozhodnuti-add: rozsah platnosti")
    parser.add_argument("--scope-projects",
                        help="rozhodnuti-add: projekty čárkou")
    parser.add_argument("--visibility",
                        choices=["tym", "vybrani", "soukrome"],
                        help="rozhodnuti-add: viditelnost")
    parser.add_argument("--readers",
                        help="rozhodnuti-add: čtenáři čárkou "
                             "(osoba:x, role:x, projekt:X)")
    parser.add_argument("--writers",
                        help="rozhodnuti-add: zapisovatelé čárkou")
    parser.add_argument("--valid-from",
                        help="rozhodnuti-add: platnost od ISO")
    parser.add_argument("--valid-until",
                        help="rozhodnuti-add: platnost do ISO")
    parser.add_argument("--source-ref",
                        help="rozhodnuti-add: odkaz na zdroj")
    parser.add_argument("--decided-by",
                        help="rozhodnuti-add: jiri/sofie/vlastní "
                             "jméno; Jiřího jen Jiří, Sofiino "
                             "jen Sofie nebo Jiří")
    parser.add_argument("--decided-at",
                        help="rozhodnuti-add: kdy rozhodnuto ISO")
    parser.add_argument("--effective", action="store_true",
                        help="rozhodnuti: jen účinná rozhodnutí")
    parser.add_argument(
        "--detail-file",
        help="zadani-send: soubor s detailem zadání (markdown)")
    parser.add_argument(
        "--summary",
        help="zadani-send: jednořádkové shrnutí do obálky (max 160)")
    parser.add_argument(
        "--zadani-id",
        help="zadani-send: vlastní id zadání (a-z, 0-9, pomlčky)")
    parser.add_argument(
        "--gate", help="zadani-send: bránové rozhodnutí, jen Sofii ("
        + "/".join(ZADANI_GATES) + ")")
    parser.add_argument(
        "--authorized-by",
        help="zadani-send: kdo zadání autorizoval (metadata)")
    parser.add_argument(
        "--authorization-basis",
        help="zadani-send: základ autorizace (metadata)")
    parser.add_argument(
        "--force-lint", action="store_true",
        help="zadani-send: odeslat i s chybou lintu (admin:write, "
             "--reason povinný, zapíše se do manifestu)")
    parser.add_argument(
        "--skip-download-verify", action="store_true",
        help="zadani-send: neověřovat zpětné stažení z úložiště")
    parser.add_argument(
        "--detail-out",
        help="zadani-verify: kam uložit ověřený detail")
    # --kind a --target uz existuji (aktivace, helper
    # update); cockpit-action je pouziva stejne.
    parser.add_argument("--section",
                        help="cockpit-section: sekce "
                             "(prehled/soubory/ssh/...)")
    parser.add_argument("--action-id", type=int,
                        help="cockpit-action-get: id akce")
    parser.add_argument("--path",
                        help="cockpit-file-*: cesta na "
                             "serveru v povoleném kořenu")
    parser.add_argument("--length", type=int,
                        help="cockpit-file-read: délka "
                             "chunku 1-2048")
    parser.add_argument("--confirm-target",
                        help="destruktivní akce: opsaný "
                             "cíl přesně")
    parser.add_argument("--public-key",
                        help="cockpit-ssh-key-add: "
                             "veřejný klíč")
    parser.add_argument("--fingerprint",
                        help="cockpit-ssh-key-remove: "
                             "otisk SHA256:...")
    parser.add_argument("--ssh-user",
                        help="cockpit-ssh-key*: uživatel")
    parser.add_argument("--value",
                        help="cockpit-ssh-config-set / "
                             "fail2ban-set: hodnota")
    parser.add_argument("--jail", default="sshd",
                        help="fail2ban jail (výchozí sshd)")
    parser.add_argument("--ip",
                        help="cockpit-fail2ban-ban/unban: IP")
    parser.add_argument("--pid", type=int,
                        help="cockpit-ssh-session-kill: PID")
    parser.add_argument("--backup",
                        help="cockpit-deploy-rollback: "
                             "název zálohy")
    parser.add_argument(
        "--audience", choices=["muse", "oai"],
        default="muse",
        help="pravidla-list/add/edit/delete: pohled "
             "muse (Sofie, Klara, Nela, Tomas) nebo oai "
             "(ostatni AI), jeden spolecny registr")
    parser.add_argument(
        "--situace",
        help="pravidla-list: filtr situace")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="print method, URL and required scope without any request",
    )
    parser.add_argument(
        "--mock",
        action="store_true",
        help="print a local fixture response without any request",
    )
    parser.add_argument(
        "--check", action="store_true",
        help="helper-version/helper-update: jen porovnat s manifestem")
    parser.add_argument(
        "--update-source", choices=sorted(HELPER_SOURCES),
        help="helper-update: control nebo storage (výchozí control, "
             "při chybě storage)")
    parser.add_argument(
        "--force", action="store_true",
        help="helper-update: nahradit i když kopie není zastaralá")
    parser.add_argument(
        "--target",
        help="helper-version/helper-update: cesta kopie "
             "(výchozí tento soubor)")
    parser.add_argument(
        "--manifest-file",
        help="helper-update: lokální manifest JSON (offline/test)")
    parser.add_argument(
        "--helper-file",
        help="helper-update: lokální stažený helper (offline/test)")
    args = parser.parse_args()

    if args.command == "helper-version":
        return helper_version_command(args)
    if args.command == "helper-update":
        return helper_update_command(args)
    if args.command == "zadani-send":
        return zadani_send_command(args)
    if args.command == "zadani-verify":
        return zadani_verify_command(args)
    if args.command == "balik-stazeni":
        return balik_stazeni_command(args)
    if args.command in COCKPIT_KIND or \
            args.command == "cockpit-action":
        return cockpit_command(args)

    if args.command in ("admin", "agent"):
        if not args.admin_method or not args.admin_path:
            raise SystemExit(
                "admin/agent needs METHOD and PATH, e.g. agent GET me")
        method = args.admin_method.upper()
        if method not in ("GET", "POST", "PUT", "PATCH", "DELETE"):
            raise SystemExit("method not allowed")
        path = args.admin_path.lstrip("/")
        if ".." in path or path.startswith("account"):
            raise SystemExit("path not allowed")
        scope, public = None, False
        base = args.base_url.rstrip("/") if args.base_url else BASE_URL
        if args.command == "admin":
            scope = "admin:write"
            url = f"{base}/v1/agent/admin/{path}"
        elif path.startswith("wiki/"):
            url = f"{base}/v1/{path}"
        else:
            url = f"{base}/v1/agent/{path}"
    else:
        if args.command == "message-read" and args.full:
            args.command = "message-get"
        if args.command == "task-state" and not args.message \
                and args.task_key:
            key = args.task_key
            if key.startswith("msg:") and key[4:].isdigit():
                args.message = int(key[4:])
            else:
                raise SystemExit(
                    "task-state --task-key umí jen msg:<id>; "
                    "položku checklistu odškrtni checklist-done")
        method, _template, scope, public = COMMANDS[args.command]
        url = build_url(args.command, args)

    if args.dry_run:
        print(json.dumps({
            "dryRun": True,
            "method": method,
            "url": url,
            "requiredScope": scope,
            "authenticated": not public,
            "connection": None if public else CONNECTION,
            "note": "no request sent, no credential read",
        }, ensure_ascii=False, indent=2))
        return 0

    if args.mock:
        payload = MOCK_RESPONSES.get(
            args.command, {"ok": True, "mock": True, "command": args.command}
        )
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    payload = None
    if args.command in ("admin", "agent"):
        if method != "GET" and not args.yes:
            raise SystemExit("mutation needs --yes (use --dry-run first)")
        payload = json.loads(args.data) if args.data else ({} if method != "GET" else None)
    elif args.command == "send-now":
        if not args.recipient:
            raise SystemExit("send-now needs --recipient Klára|Tomáš|Nela|Sofie")
        payload = {"recipient": args.recipient,
            "body": args.body or "", "source": args.source or "manual",
            "roomId": args.room, "idempotencyKey": args.idempotency_key}
    elif args.command == "send-now-ack":
        payload = {}
    elif args.command in ("message-send", "colleague-send"):
        if not args.subject or not args.body:
            raise SystemExit("message-send needs --subject and --body")
        payload = {
            "subject": args.subject, "body": args.body,
            "priority": args.priority,
            "productId": args.project or "BEZPECNE_SE_SAMEM",
        }
        if args.command == "colleague-send":
            if not args.to:
                raise SystemExit("colleague-send needs --to <connector|all>")
            payload["to"] = args.to
        elif args.to:
            # Nela 28. 12. 2026: message-send --to sofie nesmí
            # tiše zahodit příjemce a skončit recipient_required.
            payload["to"] = args.to
        if args.to_volunteer_id:
            payload["recipientSubjectId"] = args.to_volunteer_id
        if args.to_role:
            payload["recipientRole"] = args.to_role
        for key, val in (("type", args.type),
                         ("taskKind", args.task_kind),
                         ("targetChat", args.chat),
                         ("dueAt", args.due),
                         ("expectedOutput", args.expected)):
            if val:
                payload[key] = val
        if args.attach:
            small = [f for f in args.attach
                     if os.path.getsize(f) <= 4 * 1024 * 1024]
            args._large_attach = [f for f in args.attach
                                  if f not in small]
            if small:
                payload["attachments"] = read_attachments(small)
    elif args.command == "colleague-rights":
        if not args.yes:
            raise SystemExit(
                "colleague-rights needs --yes (use --dry-run first)")
        payload = {}
        if args.role:
            payload["role"] = args.role
        for key, val in (("scopes", args.scopes),
                         ("addScopes", args.add_scopes),
                         ("removeScopes", args.remove_scopes)):
            if val:
                payload[key] = [x.strip() for x in val.split(",")
                                if x.strip()]
        if args.reason:
            payload["reason"] = args.reason
        if not payload:
            raise SystemExit(
                "colleague-rights needs --role/--scopes/"
                "--add-scopes/--remove-scopes")
    elif args.command in ("tool-rule-add", "tool-rule-revoke"):
        if not args.yes:
            raise SystemExit(
                f"{args.command} needs --yes (use --dry-run first); "
                "rules are set only by Sofie or the owner")
        if args.command == "tool-rule-revoke":
            payload = {"confirm": True}
        else:
            if not args.decision or not args.action:
                raise SystemExit(
                    "tool-rule-add needs --decision allow|ask|deny "
                    "and --action <akce nebo vzor messages.*>")
            payload = {"confirm": True, "decision": args.decision,
                       "action": args.action}
            for key, val in (("tokenId", args.token_id),
                             ("role", args.role),
                             ("projectId", args.project),
                             ("recipient", args.recipient),
                             ("reason", args.reason),
                             ("expiresAt", args.expires_at)):
                if val:
                    payload[key] = val
    elif args.command in ("rozhodnuti-add",
                          "rozhodnuti-revoke"):
        if not args.yes:
            raise SystemExit(
                f"{args.command} needs --yes (use --dry-run first)")
        if args.command == "rozhodnuti-revoke":
            payload = {}
        else:
            if not args.title or not (args.text or args.body):
                raise SystemExit(
                    "rozhodnuti-add needs --title and --text")
            if not args.source or not args.evidence:
                raise SystemExit(
                    "rozhodnuti-add needs --source and --evidence")
            payload = {"title": args.title,
                       "decision": args.text or args.body,
                       "sourceType": args.source,
                       "evidence": args.evidence}
            for key, val in (
                    ("topic", args.topic),
                    ("rationale", args.rationale),
                    ("projectId", args.project),
                    ("scope", args.rozsah),
                    ("visibility", args.visibility),
                    ("validFrom", args.valid_from),
                    ("validUntil", args.valid_until),
                    ("sourceRef", args.source_ref),
                    ("decidedBy", args.decided_by),
                    ("decidedAt", args.decided_at)):
                if val:
                    payload[key] = val
            for key, val in (
                    ("scopeProjects", args.scope_projects),
                    ("readers", args.readers),
                    ("writers", args.writers)):
                if val:
                    payload[key] = [x.strip()
                                    for x in val.split(",")
                                    if x.strip()]
    elif args.command in ("trezor-create", "trezor-rotate",
                          "trezor-metadata", "trezor-archive"):
        if not args.yes:
            raise SystemExit(
                f"{args.command} needs --yes (use --dry-run first); "
                "trezor zapisuje jen hlavní AI Sofie")
        if args.command == "trezor-create":
            if not args.name:
                raise SystemExit("trezor-create needs --name <NAZEV>")
            # Hodnota nikdy argument/log: jen stdin nebo env.
            if args.value_stdin:
                value = sys.stdin.read().rstrip("\n")
            elif args.value_env:
                value = os.environ.get(args.value_env, "")
            else:
                raise SystemExit(
                    "trezor-create needs --value-stdin "
                    "or --value-env VAR")
            if not value:
                raise SystemExit("trezor value is empty")
            payload = {"name": args.name, "value": value,
                       "part": args.part or "treti",
                       "category": args.category or "cizi-api"}
            for key, val in (("ownerName", args.owner_name),
                             ("projectId", args.project),
                             ("issuer", args.issuer),
                             ("purpose", args.purpose),
                             ("idempotencyKey",
                              args.idempotency_key)):
                if val:
                    payload[key] = val
        elif args.command == "trezor-rotate":
            if not args.trezor_id:
                raise SystemExit("trezor-rotate needs --trezor-id <ID>")
            if args.value_stdin:
                value = sys.stdin.read().rstrip("\n")
            elif args.value_env:
                value = os.environ.get(args.value_env, "")
            else:
                raise SystemExit(
                    "trezor-rotate needs --value-stdin "
                    "or --value-env VAR")
            if not value:
                raise SystemExit("trezor value is empty")
            payload = {"value": value}
        elif args.command == "trezor-metadata":
            if not args.trezor_id:
                raise SystemExit(
                    "trezor-metadata needs --trezor-id <ID>")
            payload = {}
            for key, val in (("ownerName", args.owner_name),
                             ("projectId", args.project),
                             ("issuer", args.issuer),
                             ("purpose", args.purpose),
                             ("scopes", args.scopes_text),
                             ("expiresAt", args.expires_at_text)):
                if val is not None:
                    payload[key] = val
            if not payload:
                raise SystemExit(
                    "trezor-metadata needs a metadata field")
        else:
            if not args.trezor_id:
                raise SystemExit("trezor-archive needs --trezor-id <ID>")
            payload = {}
    elif args.command == "secret-send":
        # Value never via argv (visible in ps/logs): stdin or env.
        if not args.to or not args.label:
            raise SystemExit("secret-send needs --to and --label")
        if args.value_stdin:
            value = sys.stdin.read().rstrip("\n")
        elif args.value_env:
            value = os.environ.get(args.value_env, "")
        else:
            raise SystemExit(
                "secret-send needs --value-stdin or --value-env VAR")
        if not value:
            raise SystemExit("secret value is empty")
        payload = {"to": args.to, "label": args.label,
                   "value": value,
                   "expiresMinutes": args.expires_minutes}
        if args.purpose:
            payload["purpose"] = args.purpose
    elif args.command in ("secret-claim", "secret-revoke"):
        if not args.secret:
            raise SystemExit(f"{args.command} needs --secret <ID>")
        payload = {} if args.command == "secret-claim" else None
    elif args.command == "mail-send":
        if not args.mail_to or not args.subject or not args.body:
            raise SystemExit("mail-send needs --mail-to, --subject and --body")
        if not args.yes:
            raise SystemExit("mail-send needs --yes (use --dry-run first)")
        payload = {"to": args.mail_to, "subject": args.subject,
                   "body": args.body}
        if args.mail_from:
            payload["from"] = args.mail_from
    elif args.command == "mail-reply":
        if not args.body:
            raise SystemExit("mail-reply needs --body")
        if not args.yes:
            raise SystemExit("mail-reply needs --yes (use --dry-run first)")
        payload = {"body": args.body}
    elif args.command in ("chat-code", "chat-code-test"):
        code = args.code
        filename = args.filename
        if not code and args.file:
            with open(args.file, encoding="utf-8") as fh:
                code = fh.read()
            filename = filename or os.path.basename(args.file)
        if not code:
            raise SystemExit(
                f"{args.command} needs --code or --file <soubor>")
        lang = args.language or ""
        if not lang and filename and "." in filename:
            lang = {"js": "javascript", "mjs": "javascript",
                    "py": "python", "sh": "bash",
                    "json": "json"}.get(
                        filename.rsplit(".", 1)[-1].lower(), "")
        if args.command == "chat-code-test":
            payload = {"roomId": args.room,
                       "language": lang or "text",
                       "filename": filename, "code": code}
        else:
            payload = {"body": args.body or "",
                       "code": {"language": lang or "text",
                                "filename": filename,
                                "code": code}}
            if args.thread is not None:
                payload["threadOf"] = args.thread
            if getattr(args, "reply_to", None) is not None:
                payload["replyTo"] = args.reply_to
    elif args.command == "gate-decide":
        if not args.choice:
            raise SystemExit("gate-decide needs --choice")
        if not args.yes:
            raise SystemExit(
                "gate-decide needs --yes (use --dry-run first)")
        payload = {"choice": args.choice,
                   "note": args.note or ""}
    elif args.command == "account-verify":
        payload = {}
        if args.account_id:
            payload["accountId"] = args.account_id
    elif args.command == "chat-send":
        if not args.body and not args.attach:
            raise SystemExit("chat-send needs --body")
        payload = {"body": args.body or ""}
        if args.thread is not None:
            payload["threadOf"] = args.thread
        if getattr(args, "reply_to", None) is not None:
            payload["replyTo"] = args.reply_to
        if args.attach:
            files = read_attachments(args.attach)
            if len(files) != 1:
                raise SystemExit("chat-send takes one --attach file")
            f = files[0]
            payload["file"] = {"filename": f["filename"],
                               "contentType": f["contentType"],
                               "dataBase64": f["contentBase64"]}
    elif args.command == "chat-react":
        if not args.message or not args.emoji:
            raise SystemExit("chat-react needs --message <ID> --emoji <emoji>")
        payload = {"emoji": args.emoji}
    elif args.command == "message-reply":
        if not args.body:
            raise SystemExit("message-reply needs --body")
        payload = {"body": args.body}
        if getattr(args, "evidence", None):
            payload["evidence"] = args.evidence
        if args.type:
            payload["type"] = args.type
        if args.attach:
            small = [f for f in args.attach
                     if os.path.getsize(f) <= 4 * 1024 * 1024]
            args._large_attach = [f for f in args.attach
                                  if f not in small]
            if small:
                payload["attachments"] = read_attachments(small)
    elif args.command in ("message-state", "task-state"):
        if not args.state:
            raise SystemExit("task-state needs --state")
        payload = {"state": args.state, "note": args.note,
                   "nextStep": args.next_step,
                   "waitingOn": args.waiting_on}
        if getattr(args, "evidence", None):
            payload["evidence"] = args.evidence
    elif args.command == "chat-pin":
        if not args.message:
            raise SystemExit("chat-pin needs --message <ID>")
        payload = {}
    elif args.command == "checklist-done":
        item = args.item_id or (
            args.task_key[6:] if args.task_key
            and args.task_key.startswith("queue:") else None)
        if not item:
            raise SystemExit(
                "checklist-done needs --item-id <ID> "
                "(nebo --task-key queue:<ID>); zámek musíš držet "
                "přes task-claim")
        if not args.yes:
            raise SystemExit(
                "checklist-done needs --yes a důkaz v --reason")
        payload = {"taskKey": f"queue:{item}", "mode": "done",
                   "reason": args.reason or args.note}
        if getattr(args, "evidence", None):
            payload["evidence"] = args.evidence
    elif args.command in ("task-claim", "task-release",
                          "task-heartbeat", "next-task",
                          "lojza-next", "lojza-return"):
        payload = {}
        if args.command not in ("next-task", "lojza-next"):
            if not args.task_key:
                raise SystemExit(
                    f"{args.command} needs --task-key "
                    "msg:<id> or queue:<id>")
            payload["taskKey"] = args.task_key
        if args.note:
            payload["note"] = args.note
        if args.next_step:
            payload["nextStep"] = args.next_step
        if args.command in ("task-release", "lojza-return"):
            if args.command == "lojza-return":
                if not (args.note or args.reason):
                    raise SystemExit(
                        "lojza-return needs --note se stavem: "
                        "co je hotové, co zbývá, kde je důkaz")
                payload["mode"] = "released"
                payload["reason"] = args.reason or args.note
            elif args.mode:
                payload["mode"] = args.mode
            if args.reason and args.command == "task-release":
                payload["reason"] = args.reason
        if args.command in ("task-heartbeat", "task-release",
                            "lojza-return") \
                and getattr(args, "fencing_version", None) is not None:
            payload["fencingVersion"] = args.fencing_version
    elif args.command == "attachment-archive":
        payload = {"result": args.result}
    elif args.command == "attachment-delete-active":
        payload = {}
    elif args.command == "message-progress":
        if not args.state:
            raise SystemExit("message-progress needs --state")
        payload = {"state": args.state, "note": args.note}
    elif args.command == "message-attach":
        if not args.attach:
            raise SystemExit("message-attach needs --attach <file>")
        payload = {"attachments": read_attachments(args.attach)}
    elif args.command == "wiki-write":
        if not args.yes:
            raise SystemExit(
                "wiki-write needs --yes (úprava článku; "
                "nevyplněný --project/--category server přepíše "
                "na prázdné, vyplň je)")
        payload = build_wiki_write_payload(args)
    elif args.command == "wiki-import":
        if not args.file:
            raise SystemExit("wiki-import needs --file <JSON>")
        with open(args.file, encoding="utf-8") as fh:
            doc = json.load(fh)
        payload = doc if isinstance(doc, dict) else {"articles": doc}
        if not isinstance(payload.get("articles"), list):
            raise SystemExit("wiki-import file must be a list or {articles: [...]}")
    elif args.command == "wiki-comment":
        if not args.body:
            raise SystemExit("wiki-comment needs --body")
        payload = {"body": args.body}
    elif args.command == "wiki-rollback":
        if not args.yes:
            raise SystemExit("wiki-rollback needs --yes")
        if not args.version:
            raise SystemExit("wiki-rollback needs --version <N>")
        payload = {"version": args.version}
    elif args.command == "wiki-invite-create":
        if not args.yes:
            raise SystemExit("wiki-invite-create needs --yes")
        if not args.out:
            raise SystemExit(
                "wiki-invite-create needs --out <file>: the one-time link "
                "is saved there (0600) and never printed")
        payload = {"label": args.label or "Externí AI",
                   "expiresDays": args.expires_days}
    elif args.command == "wiki-invite-revoke":
        if not args.yes:
            raise SystemExit("wiki-invite-revoke needs --yes")
        if not args.invite:
            raise SystemExit("wiki-invite-revoke needs --invite <ID>")
        payload = {}
    elif args.command == "token-create-vault":
        if not args.yes:
            raise SystemExit("token-create-vault needs --yes")
        if not args.name or not args.role:
            raise SystemExit(
                "token-create-vault needs --name <jmeno> "
                "--role <externi-ai-auditor|"
                "externi-ai-pomocnik|externi-ai-wiki>")
        payload = {"name": args.name, "role": args.role,
                   "expiresDays": args.expires_days}
        if args.projects:
            payload["projectIds"] = [
                x.strip() for x in args.projects.split(",")
                if x.strip()]
            payload["allProjects"] = False
        if args.expires_at:
            payload["expiresAt"] = args.expires_at
            payload.pop("expiresDays", None)
    elif args.command == "token-revoke-vault":
        if not args.yes:
            raise SystemExit("token-revoke-vault needs --yes")
        if not args.token_id:
            raise SystemExit(
                "token-revoke-vault needs --token-id <ID>")
        payload = {}
    elif args.command == "activation-create":
        if not args.yes:
            raise SystemExit("activation-create needs --yes")
        if not args.out:
            raise SystemExit(
                "activation-create needs --out <file>: the one-time "
                "link is saved there (0600) and never printed")
        if not args.name:
            raise SystemExit("activation-create needs --name <jmeno>")
        payload = {"name": args.name, "slug": args.slug,
                   "kind": args.kind, "roleLabel": args.role_label,
                   "agentTokenId": args.agent_token_id,
                   "ttlHours": args.ttl_hours}
    elif args.command == "activation-revoke":
        if not args.yes:
            raise SystemExit("activation-revoke needs --yes")
        if not args.activation:
            raise SystemExit("activation-revoke needs --activation <ID>")
        payload = {}
    elif args.command == "storage-put":
        if not args.file:
            raise SystemExit("storage-put needs --file <local file>")
        payload = None  # binary, handled below
    elif args.command == "storage-delete":
        if not args.yes:
            raise SystemExit("storage-delete needs --yes")
        payload = None
    elif args.command == "control-browser-session":
        if not args.out:
            raise SystemExit(
                "control-browser-session needs --out <file>: the "
                "one-time login link is saved there (0600) and "
                "never printed; open it in the browser within "
                "5 minutes, it works only once")
        payload = {"target": "control"}
        if args.email:
            payload["email"] = args.email
        if args.agent_token_id:
            payload["tokenId"] = args.agent_token_id
    elif args.command == "control-browser-pairing-approve":
        pairing_id = args.pairing_id or args.admin_method
        if not pairing_id:
            raise SystemExit(
                "control-browser-pairing-approve needs the public "
                "pairing ID from /agent-prihlaseni-parovani, e.g. "
                "control.py control-browser-pairing-approve "
                "SYN-PAIR-XXXX-XXXX-XXXX-XXXX-XXXX")
        payload = {"pairingId": pairing_id}
        if args.email:
            payload["email"] = args.email
        if args.agent_token_id:
            payload["tokenId"] = args.agent_token_id
    elif args.command in ("pravidla-add", "pravidla-edit"):
        if not args.data:
            raise SystemExit(
                f"{args.command} needs --data "
                "'<JSON pravidla: id, title, text, "
                "source, scope, audience, roles, "
                "projects, situations>'")
        payload = json.loads(args.data)
        if not isinstance(payload, dict):
            raise SystemExit(
                f"{args.command} --data musi byt JSON objekt")
    elif args.command == "pravidla-delete":
        if not args.yes:
            raise SystemExit(
                "pravidla-delete needs --yes (potvrzeni "
                "mazani; use --dry-run first); mazat smi "
                "jen Sofie, pripadne Jiri v UI")
        payload = {"confirm": True}
        if args.reason:
            payload["reason"] = args.reason
    elif args.command in ("pairing-approve", "browser-session",
                          "publisher-create"):
        if args.command == "publisher-create" and not args.data:
            raise SystemExit(
                "publisher-create needs --data '<JSON jobu>'")
        payload = json.loads(args.data) if args.data else {}
    elif method == "POST":
        payload = {}
    # Fencing: zapisy drzitele zamku nesou aktualni verzi.
    if isinstance(payload, dict) and \
            "fencingVersion" not in payload and \
            args.command in ("task-heartbeat",
                             "task-release", "message-reply",
                             "message-state", "task-state",
                             "checklist-done"):
        if getattr(args, "fencing_version", None) is not None:
            payload["fencingVersion"] = args.fencing_version
        else:
            tk = payload.get("taskKey") or (
                f"msg:{args.message}"
                if getattr(args, "message", None) else None)
            if tk:
                fv = resolve_fencing_version(args, tk)
                if fv is not None:
                    payload["fencingVersion"] = fv
    binary = None
    if args.command == "storage-put":
        with open(args.file, "rb") as fh:
            binary = fh.read()
        # Tym bez limitu (Jiri 25. 12. 2026): klientsky strop
        # 50 MB blokoval produkcni APK Matematiky 82,6 MB, ac
        # server core tym z limitu vyjima. Ochranny limit pro
        # cizi tokeny drzi server (413 storage_file_too_large),
        # helper ho nesmi predbihat ani pro tym rusit serverovou
        # ochranu.
    data = binary if binary is not None else (
        json.dumps(payload).encode() if payload is not None else None)
    request = urllib.request.Request(url, method=method, data=data)
    request.add_header("Accept", "application/json")
    # Gzip v reálném klientovi (1.22.101, Nela): bez hlavičky
    # server master-registry (2,15 MB) posílal nekomprimovaný.
    # Binární stažení gzip nechce (soubor by se rozbalil špatně).
    if args.command not in ("storage-get", "message-download",
                            "attachment-download",
                            "chat-file-download",
                            "archive-download",
                            "balik-stazeni",
                            "shared-download"):
        request.add_header("Accept-Encoding", "gzip")
        # A-01: rezim 2 = server posle gzip telo bez
        # Content-Encoding, proxy ho cestou nerozbali,
        # helper rozbali sam podle x-synthesis-gzip.
        request.add_header("X-Synthesis-Accept-Gzip", "2")
    if binary is not None:
        request.add_header(
            "Content-Type",
            mimetypes.guess_type(args.file)[0] or "application/octet-stream")
    elif data is not None:
        request.add_header("Content-Type", "application/json")
    if method != "GET" and args.command in (
            "admin", "message-send", "colleague-send",
            "message-reply", "mail-send", "mail-reply", "chat-send",
            "chat-code", "chat-code-test", "gate-decide",
            "pravidla-add", "pravidla-edit",
            "pravidla-delete",
            "trezor-create", "trezor-rotate"):
        request.add_header("Idempotency-Key",
                           args.idempotency_key or uuid.uuid4().hex)
    if args.approval_id:
        request.add_header("X-Agent-Approval-Id", str(args.approval_id))
    if not public:
        if args.local_token_env:
            # Local test only: refuse anything but loopback so a
            # real token can never be sent to a remote host here.
            if not url.startswith("http://127.0.0.1"):
                raise SystemExit(
                    "--local-token-env is allowed only with "
                    "--base-url http://127.0.0.1:<port>")
            token = os.environ.get(args.local_token_env, "")
            if not token:
                raise SystemExit("local test token env var is empty")
            request.add_header("Authorization", f"Bearer {token}")
        else:
            # Attaches only an hsurr: surrogate. The real agent
            # token stays in the Muse connection store.
            add_surrogate_to_request(
                request, CONNECTION, allowed_hosts=[HOST])
    try:
        with urllib.request.build_opener(NoRedirect()).open(
            request, timeout=60
        ) as response:
            if args.command == "storage-get":
                data = response.read()
                if not args.out:
                    raise SystemExit("storage-get needs --out <file>")
                with open(args.out, "wb") as fh:
                    fh.write(data)
                print(json.dumps({
                    "ok": True, "saved": args.out, "sizeBytes": len(data),
                    "sha256": hashlib.sha256(data).hexdigest(),
                }, ensure_ascii=False, indent=2))
            elif args.command in ("message-download",
                                  "attachment-download",
                                  "chat-file-download",
                                  "archive-download",
                                  "balik-stazeni",
                                  "shared-download"):
                data = response.read()
                out = args.out or (
                    f"shared-{args.sha256[:12]}"
                    if args.command == "shared-download"
                    else f"{args.id}.tar.gz"
                    if args.command == "balik-stazeni"
                    else f"attachment-{args.attachment or args.archive}")
                if args.command == "balik-stazeni":
                    got = hashlib.sha256(data).hexdigest()
                    want = (response.headers.get("x-sha256")
                            or "").lower()
                    if not want or got != want:
                        raise SystemExit(
                            "balik-stazeni: SHA-256 nesedi "
                            "s registrem, soubor se neuklada")
                if args.command == "shared-download":
                    got = hashlib.sha256(data).hexdigest()
                    if got != args.sha256.lower():
                        raise SystemExit(
                            "shared-download: SHA-256 nesedí, "
                            "soubor se neukládá")
                with open(out, "wb") as fh:
                    fh.write(data)
                print(json.dumps({
                    "ok": True, "saved": out, "sizeBytes": len(data),
                    "sha256": hashlib.sha256(data).hexdigest(),
                    "serverSha256":
                        response.headers.get("x-content-sha256"),
                }, ensure_ascii=False, indent=2))
            else:
                if os.environ.get("CONTROL_DEBUG_HEADERS"):
                    print(json.dumps({
                        "debugHeaders": {
                            k: response.headers.get(k)
                            for k in ("Content-Encoding",
                                      "Content-Length", "ETag", "x-synthesis-gzip",
                                      "Vary")}},
                        ensure_ascii=False), file=sys.stderr)
                if (response.headers.get("Content-Encoding", "")
                        .lower() == "gzip"
                        or response.headers.get(
                            "x-synthesis-gzip", "") == "1"):
                    raw = gzip.decompress(response.read())
                    result = json.loads(raw.decode("utf-8")
                                        if raw else "{}")
                else:
                    result = read_json_response(response)
                if args.command in ("activation-create",
                                    "control-browser-session") and isinstance(
                        result, dict):
                    link = result.pop("url", None)
                    if link:
                        fd = os.open(args.out, os.O_WRONLY | os.O_CREAT
                                     | os.O_TRUNC, 0o600)
                        os.fchmod(fd, 0o600)
                        with os.fdopen(fd, "w") as fh:
                            fh.write(str(link))
                        result["savedTo"] = args.out
                        result["note"] = ("one-time link saved, not "
                                          "printed; open within "
                                          "5 minutes, works once")
                if args.command == "wiki-invite-create" and isinstance(
                        result, dict):
                    # Kód/odkaz může být nahoře i vnořený
                    # v invite; obojí vytáhnout, nikdy netisknout.
                    link = result.pop("link", None)
                    code = result.pop("code", None)
                    invite = result.get("invite")
                    if isinstance(invite, dict):
                        link = link or invite.pop("link", None)
                        code = code or invite.pop("code", None)
                    secret = link or code
                    if secret:
                        fd = os.open(args.out, os.O_WRONLY | os.O_CREAT
                                     | os.O_TRUNC, 0o600)
                        os.fchmod(fd, 0o600)
                        with os.fdopen(fd, "w") as fh:
                            fh.write(str(secret))
                        result["savedTo"] = args.out
                        result["note"] = ("one-time link saved, not printed; "
                                          "move it into the vault")
                if args.command == "secret-claim" and isinstance(
                        result, dict):
                    sec = result.get("secret") or {}
                    value = sec.pop("value", None)
                    if args.out and value is not None:
                        fd = os.open(args.out,
                                     os.O_WRONLY | os.O_CREAT |
                                     os.O_TRUNC, 0o600)
                        with os.fdopen(fd, "w") as fh:
                            fh.write(value)
                        sec["savedTo"] = args.out
                    elif value is not None:
                        # No --out: value goes only to stdout of
                        # the claiming caller, never to a log.
                        sec["value"] = value
                if args.command == "moje-udaje-vyzvednout" and isinstance(result, dict):
                    value = result.pop("value", None)
                    if not args.out:
                        raise SystemExit("moje-udaje-vyzvednout needs --out <soubor> (hodnota se netiskne)")
                    if value is not None:
                        fd = os.open(args.out, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
                        with os.fdopen(fd, "w") as fh:
                            fh.write(value)
                        result["savedTo"] = args.out
                if args.command.startswith("trezor-") and isinstance(
                        result, dict):
                    # Obrana: hodnota se nikdy netiskne, i kdyby
                    # ji server omylem vrátil.
                    def _strip(o):
                        if isinstance(o, dict):
                            o.pop("value", None)
                            o.pop("value_enc", None)
                            o.pop("valueEnc", None)
                            for v in o.values():
                                _strip(v)
                        elif isinstance(o, list):
                            for v in o:
                                _strip(v)
                    _strip(result)
                # Client-side fallback for sender/priority filters
                # on servers that ignore unknown query params.
                if args.command == "messages" and isinstance(result, dict):
                    msgs = result.get("messages")
                    if isinstance(msgs, list):
                        if args.sender:
                            msgs = [m for m in msgs if args.sender.lower()
                                    in str(m.get("sender") or
                                           m.get("senderActor") or "").lower()]
                        if args.priority_filter:
                            msgs = [m for m in msgs if str(
                                m.get("priority") or "") == args.priority_filter]
                        result["messages"] = msgs
                if args.command == "tasks-locks":
                    result = filter_task_locks(result)
                elif args.command in ("services-status", "services"):
                    result = summarize_services(result, args)
                elif args.command == "checklist":
                    result = filter_checklist(result, args)
                elif args.command == "audit":
                    result = filter_audit(result, args)
                elif args.command == "projects":
                    result = filter_projects(result, args)
                large = getattr(args, "_large_attach", [])
                if large and isinstance(result, dict):
                    mid = (result.get("message") or {}).get("id") \
                        or (result.get("sent") or [{}])[0].get(
                            "messageId") \
                        or result.get("id") or args.message
                    result["chunkedAttachments"] = [
                        upload_chunked(args, mid, f)
                        for f in large]
                print(json.dumps(result, ensure_ascii=False, indent=2))
    except urllib.error.HTTPError as error:
        raw = error.read()
        if (error.headers.get("Content-Encoding", "").lower()
                == "gzip"
                or error.headers.get("x-synthesis-gzip", "")
                == "1"):
            try:
                raw = gzip.decompress(raw)
            except Exception:
                pass
        body = raw.decode("utf-8", errors="replace")
        hint = ""
        if error.code == 404 and (getattr(args, "meta", False)
                                  or args.command == "message-get"):
            hint = ("\nHint: metadata/single-message endpoints need "
                    "Control 1.20.53+; older Control has no such route.")
        print(f"HTTP {error.code}: {body}{hint}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
