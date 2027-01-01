// Podepsané předávání práce mezi agenty (1.21.1,
// Jiří 25. 12. 2026 23:12, vlastní model podle Airia
// bez placeného nástroje): každá AI má ověřenou
// identitu (agentní token) a pojmenovaného vlastníka,
// předání práce je digitálně podepsané (Ed25519) a
// akce projde jen tehdy, když ji dovolí delegovaný
// úkol i aktuální oprávnění příjemce. Rozsah (úkol,
// akce, projekty), platnost, odvolání a audit jsou
// součástí záznamu. Brány (nasazení, publikování,
// peníze, tajemství, mazání, tokeny, role, licence,
// citlivé přepínače) delegovat nejdou nikdy — drží
// je Sofie. Delegování nikdy nerozšiřuje práva:
// delegující smí předat jen akci, na kterou sám má
// scope, a příjemce ji smí provést jen se svým
// vlastním scopem a přístupem k projektu v okamžiku
// akce (odebrání scopu po vydání delegování zastaví).
import {
  createHash, createPrivateKey, createPublicKey,
  generateKeyPairSync, randomUUID,
  sign as cryptoSign, verify as cryptoVerify,
} from "node:crypto";

// Akce, které lze delegovat, a scope, který na ně
// musí mít delegující i příjemce.
export const DELEGABLE_ACTIONS = {
  "task.claim": "messages:write",
  "task.heartbeat": "messages:write",
  "task.release": "messages:write",
  "task.state": "messages:write",
  "message.reply": "messages:write",
  "message.progress": "messages:write",
  "message.read": "messages:read",
  "wiki.read": "wiki:read",
  "wiki.write": "wiki:write",
  "storage.get": "storage:read",
  "storage.put": "storage:write",
  "support.read": "support:read",
  "support.reply": "support:write",
  "content.draft": "content:write",
  "checklist.done": "messages:write",
  "audit.read": "audit:read",
};

// Bránové akce: delegování je nikdy nepovolí.
export const GATE_ACTION_PREFIXES = [
  "deploy", "publish", "money", "payment", "secret",
  "delete", "token", "role", "licence", "license",
  "features.sensitive", "vault", "trezor", "admin",
];

export function isGateAction(action) {
  const a = String(action ?? "").toLowerCase();
  return GATE_ACTION_PREFIXES.some(
    (p) => a === p || a.startsWith(p + ".") ||
      a.startsWith(p + "_"));
}

export const DELEGATION_MAX_HOURS = 168; // 7 dní
export const DELEGATION_DEFAULT_HOURS = 24;

export function ensureDelegationTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_delegations (
      id TEXT PRIMARY KEY,
      delegator_token_id INTEGER NOT NULL,
      delegator_actor TEXT NOT NULL,
      delegator_name TEXT,
      delegator_owner TEXT NOT NULL,
      recipient_token_id INTEGER NOT NULL,
      recipient_actor TEXT NOT NULL,
      recipient_name TEXT,
      recipient_owner TEXT NOT NULL,
      task_key TEXT NOT NULL,
      actions_json TEXT NOT NULL DEFAULT '[]',
      project_ids_json TEXT NOT NULL DEFAULT '[]',
      reason TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      issued_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      revoked_by TEXT,
      nonce TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      signature TEXT NOT NULL,
      key_id TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_agent_delegations_recipient
      ON agent_delegations(recipient_token_id, status);
    CREATE INDEX IF NOT EXISTS idx_agent_delegations_delegator
      ON agent_delegations(delegator_token_id, status);
    CREATE INDEX IF NOT EXISTS idx_agent_delegations_task
      ON agent_delegations(task_key, status);
  `);
}

// Podpisový klíč delegování: env
// CONTROL_DELEGATION_PRIVATE_KEY (PEM Ed25519) má
// přednost; jinak se jednou vygeneruje a uloží do
// meta stejně jako licenční klíč. Hodnota se nikdy
// nevrací API, logu ani auditu; ven jde jen veřejný
// klíč a otisk (keyId).
export function loadOrCreateDelegationKeys(db, pemFromEnv) {
  let privateKey;
  if (pemFromEnv) {
    privateKey = createPrivateKey(
      String(pemFromEnv).replace(/\\n/g, "\n"));
  } else {
    const row = db.prepare(
      "SELECT value FROM meta WHERE key = ?",
    ).get("delegation_private_key_pem");
    if (row) {
      privateKey = createPrivateKey(row.value);
    } else {
      privateKey = generateKeyPairSync("ed25519").privateKey;
      db.prepare(
        "INSERT INTO meta (key, value) VALUES (?, ?)",
      ).run("delegation_private_key_pem",
        privateKey.export({ type: "pkcs8", format: "pem" }));
    }
  }
  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw new Error(
      "CONTROL_DELEGATION_PRIVATE_KEY musí být Ed25519 klíč (PEM).");
  }
  const publicKey = createPublicKey(privateKey);
  const publicKeyJwk = publicKey.export({ format: "jwk" });
  const keyId = "delegovani-" + createHash("sha256")
    .update(String(publicKeyJwk.x)).digest("hex").slice(0, 16);
  return { privateKey, publicKey, publicKeyJwk, keyId };
}

// Kanonický JSON: klíče seřazené, bez mezer — podpis
// i ověření počítají nad stejným tvarem.
export function canonicalJson(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map(canonicalJson).join(",") + "]";
  }
  return "{" + Object.keys(value).sort()
    .map((k) => JSON.stringify(k) + ":" +
      canonicalJson(value[k])).join(",") + "}";
}

export function signDelegationPayload(keys, payload) {
  return cryptoSign(null,
    Buffer.from(canonicalJson(payload), "utf8"),
    keys.privateKey).toString("base64url");
}

export function verifyDelegationSignature(keys, payload,
  signature) {
  try {
    return cryptoVerify(null,
      Buffer.from(canonicalJson(payload), "utf8"),
      keys.publicKey,
      Buffer.from(String(signature ?? ""), "base64url"));
  } catch {
    return false;
  }
}

// Pojmenovaný vlastník identity: kdo token vydal,
// jinak majitel Synthesis. Nikdy e-mail.
export function ownerNameOf(tokenRow) {
  const createdBy = String(tokenRow?.created_by ?? "").trim();
  if (createdBy && !createdBy.includes("@")) return createdBy;
  return "Jiří Šár";
}

export function validateDelegationInput(body, nowMs) {
  if (!body || typeof body !== "object" ||
      Array.isArray(body)) return { error: "invalid_body" };
  const taskKey = String(body.taskKey ?? "");
  if (!/^(msg:\d+|queue:[A-Za-z0-9._:-]+)$/.test(taskKey)) {
    return { error: "invalid_task_key" };
  }
  const actions = Array.isArray(body.actions)
    ? [...new Set(body.actions.map((a) =>
        String(a).trim().toLowerCase()).filter(Boolean))]
    : [];
  if (!actions.length || actions.length > 20) {
    return { error: "invalid_actions" };
  }
  const gate = actions.find(isGateAction);
  if (gate) return { error: "gate_action_not_delegable",
    action: gate };
  const unknown = actions.find(
    (a) => !(a in DELEGABLE_ACTIONS));
  if (unknown) return { error: "unknown_action",
    action: unknown };
  const projectIds = Array.isArray(body.projectIds)
    ? [...new Set(body.projectIds.map((p) =>
        String(p).trim()).filter(Boolean))]
    : [];
  if (projectIds.length > 20 ||
      projectIds.some((p) =>
        !/^[A-Z][A-Z0-9_-]{1,63}$/.test(p))) {
    return { error: "invalid_project_ids" };
  }
  let expiresAtMs;
  if (body.expiresAt != null) {
    expiresAtMs = Date.parse(String(body.expiresAt));
  } else {
    const hours = body.expiresInHours == null
      ? DELEGATION_DEFAULT_HOURS
      : Number(body.expiresInHours);
    if (!Number.isFinite(hours) || hours <= 0) {
      return { error: "invalid_expiry" };
    }
    expiresAtMs = nowMs + hours * 3600 * 1000;
  }
  if (!Number.isFinite(expiresAtMs) ||
      expiresAtMs <= nowMs ||
      expiresAtMs > nowMs +
        DELEGATION_MAX_HOURS * 3600 * 1000) {
    return { error: "invalid_expiry" };
  }
  const reason = body.reason == null ? null
    : String(body.reason).slice(0, 500);
  return { taskKey, actions, projectIds,
    expiresAt: new Date(expiresAtMs).toISOString(),
    reason };
}

export function delegationStatus(row, nowMs) {
  if (row.status === "revoked") return "revoked";
  if (Date.parse(row.expires_at) <= nowMs) return "expired";
  return "active";
}

export function delegationView(row, nowMs = Date.now()) {
  let payload = null;
  try { payload = JSON.parse(row.payload_json); } catch {}
  return {
    id: row.id,
    delegator: {
      tokenId: Number(row.delegator_token_id),
      actor: row.delegator_actor,
      name: row.delegator_name,
      owner: row.delegator_owner,
    },
    recipient: {
      tokenId: Number(row.recipient_token_id),
      actor: row.recipient_actor,
      name: row.recipient_name,
      owner: row.recipient_owner,
    },
    taskKey: row.task_key,
    actions: JSON.parse(row.actions_json || "[]"),
    projectIds: JSON.parse(row.project_ids_json || "[]"),
    reason: row.reason,
    status: delegationStatus(row, nowMs),
    issuedAt: row.issued_at,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    revokedBy: row.revoked_by,
    payload,
    signature: row.signature,
    keyId: row.key_id,
    signatureAlgorithm: "Ed25519",
  };
}

export function createDelegation(db, keys, {
  delegator, recipient, taskKey, actions, projectIds,
  reason, expiresAt, nowIso,
}) {
  const id = randomUUID();
  const nonce = randomUUID();
  const payload = {
    v: 1,
    id,
    delegator: {
      tokenId: Number(delegator.tokenId),
      actor: delegator.actor,
      name: delegator.name,
      owner: delegator.owner,
    },
    recipient: {
      tokenId: Number(recipient.tokenId),
      actor: recipient.actor,
      name: recipient.name,
      owner: recipient.owner,
    },
    taskKey,
    actions: [...actions].sort(),
    projectIds: [...projectIds].sort(),
    issuedAt: nowIso,
    expiresAt,
    nonce,
    keyId: keys.keyId,
  };
  const signature = signDelegationPayload(keys, payload);
  db.prepare(
    `INSERT INTO agent_delegations
       (id, delegator_token_id, delegator_actor,
        delegator_name, delegator_owner,
        recipient_token_id, recipient_actor,
        recipient_name, recipient_owner, task_key,
        actions_json, project_ids_json, reason, status,
        issued_at, expires_at, nonce, payload_json,
        signature, key_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
             'active', ?, ?, ?, ?, ?, ?)`,
  ).run(id, delegator.tokenId, delegator.actor,
    delegator.name, delegator.owner,
    recipient.tokenId, recipient.actor,
    recipient.name, recipient.owner, taskKey,
    JSON.stringify(payload.actions),
    JSON.stringify(payload.projectIds), reason,
    nowIso, expiresAt, nonce,
    canonicalJson(payload), signature, keys.keyId);
  return db.prepare(
    "SELECT * FROM agent_delegations WHERE id = ?",
  ).get(id);
}

// Rozhodnutí o konkrétní akci: projde jen když ji
// dovolí podepsané delegování (podpis, stav, platnost,
// úkol, akce, projekt) i aktuální oprávnění příjemce
// (scope + přístup k projektu) a delegující identita
// dál platí. Vrací {allowed, rule}.
export function authorizeDelegatedAction({
  row, keys, action, taskKey = null, projectId = null,
  recipientScopes = [], recipientCanAccessProject = null,
  delegatorActive = true, nowMs = Date.now(),
}) {
  const deny = (rule) => ({ allowed: false, rule });
  const a = String(action ?? "").trim().toLowerCase();
  if (isGateAction(a)) return deny("gate_held_by_sofie");
  if (!(a in DELEGABLE_ACTIONS)) {
    return deny("unknown_action");
  }
  let payload = null;
  try { payload = JSON.parse(row.payload_json); } catch {}
  if (!payload ||
      !verifyDelegationSignature(keys, payload,
        row.signature) ||
      payload.id !== row.id ||
      payload.keyId !== keys.keyId) {
    return deny("signature_invalid");
  }
  const status = delegationStatus(row, nowMs);
  if (status !== "active") return deny("delegation_" + status);
  if (!delegatorActive) return deny("delegator_inactive");
  if (taskKey != null && String(taskKey) !== row.task_key) {
    return deny("task_mismatch");
  }
  const actions = JSON.parse(row.actions_json || "[]");
  if (!actions.includes(a)) {
    return deny("action_not_delegated");
  }
  const projectIds =
    JSON.parse(row.project_ids_json || "[]");
  if (projectId != null && projectIds.length &&
      !projectIds.includes(projectId)) {
    return deny("project_not_delegated");
  }
  const neededScope = DELEGABLE_ACTIONS[a];
  if (!recipientScopes.includes(neededScope)) {
    return deny("recipient_scope_missing");
  }
  if (projectId != null &&
      typeof recipientCanAccessProject === "function" &&
      !recipientCanAccessProject(projectId)) {
    return deny("recipient_project_forbidden");
  }
  return { allowed: true, rule: "delegated_action_allowed",
    neededScope };
}
