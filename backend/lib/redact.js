export const DEFAULT_RULES = [
  { label: "wifi", pattern: String.raw`\b(wifi|wi-fi|wlan)\b.{0,40}\b(password|passwd|pwd)\b.{0,20}[:\s]+\S+` },
  { label: "door", pattern: String.raw`\b(door\s*code|access\s*code|pin)\b.{0,20}[:\s]+\S+` },
  { label: "aws", pattern: String.raw`\bAKIA[0-9A-Z]{16}\b` },
  { label: "sk", pattern: String.raw`\bsk[-_]live[-_][A-Za-z0-9]{10,}\b` },
  { label: "bearer", pattern: String.raw`\bBearer\s+[A-Za-z0-9\-._~+/]+=*` },
  { label: "pem", pattern: String.raw`-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]+?-----END [A-Z ]+PRIVATE KEY-----` },
  { label: "password", pattern: String.raw`\b(password|passwd|secret)\s*[:=]\s*\S+` },
  { label: "slack", pattern: String.raw`\bxox[baprs]-[A-Za-z0-9-]{10,}\b` },
  { label: "gh", pattern: String.raw`\bgh[pousr]_[A-Za-z0-9]{20,}\b` },
];

function compile(rules) {
  return rules.map((r) => ({
    label: r.label,
    re: new RegExp(r.pattern, "gi"),
  }));
}

let PATTERNS = compile(DEFAULT_RULES);

export function setExtraRules(rules) {
  const extra = (rules || []).filter((r) => r.active !== false && r.pattern && r.label);
  const seen = new Set(DEFAULT_RULES.map((r) => r.label));
  const merged = [...DEFAULT_RULES];
  for (const r of extra) {
    if (seen.has(r.label)) {
      const i = merged.findIndex((x) => x.label === r.label);
      merged[i] = { label: r.label, pattern: r.pattern };
    } else {
      merged.push({ label: r.label, pattern: r.pattern });
      seen.add(r.label);
    }
  }
  PATTERNS = compile(merged);
}

export async function loadRules(prisma) {
  try {
    const rows = await prisma.sensitiveRule.findMany({ where: { active: true } });
    setExtraRules(rows);
    return rows;
  } catch {
    PATTERNS = compile(DEFAULT_RULES);
    return [];
  }
}

export function redactText(text) {
  let out = String(text || "");
  const hits = [];
  for (const p of PATTERNS) {
    if (p.re.test(out)) {
      hits.push(p.label);
      out = out.replace(p.re, `[redacted:${p.label}]`);
    }
    p.re.lastIndex = 0;
  }
  return { text: out, redacted: hits.length > 0, hits };
}

export function isSensitiveQuery(q) {
  const s = String(q || "").toLowerCase();
  return /\b(wifi|wi-fi|wlan)\b|\bdoor code\b|\b(password|passwd)\b|\bprivate key\b|\bapi[_-]?key\b|\bsecret token\b|\bAKIA[0-9A-Z]{8,}|\bxox[baprs]-/.test(s);
}

export function refuseSensitive() {
  return "Door codes, wifi passwords, and secrets live in 1Password, not in Ori. I will not quote them from indexed docs.";
}
