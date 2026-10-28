import { prisma } from "./prisma.js";
import { isSensitiveQuery, redactText, refuseSensitive } from "./redact.js";
import { cosine, embedTexts, embeddingConfigured } from "./embed.js";

const STOP = new Set([
  "a", "an", "the", "for", "of", "to", "in", "on", "and", "or", "is", "are",
  "where's", "wheres", "where", "whats", "what's", "what", "who", "whom",
  "doc", "docs", "document", "file", "our", "we", "me", "my", "please",
  "can", "you", "find", "show", "get", "need", "looking", "look", "latest",
  "this", "that", "with", "from", "not", "one",
]);

const SYN = {
  onboarding: ["onboard", "newhire", "starter"],
  hiring: ["recruiting", "headcount"],
  staging: ["stage"],
  brand: ["kit", "logo", "teal"],
  pricing: ["price", "plan", "billing", "cost"],
  incident: ["outage", "runbook", "5xx", "oncall", "pager"],
  pto: ["vacation", "holiday", "leave"],
  owner: ["owns", "raci"],
  security: ["infosec", "2fa"],
  okr: ["okrs", "goals"],
  vendor: ["saas", "spend"],
  vpn: ["sso"],
  office: ["tuesday", "hq"],
  partner: ["dpa"],
};

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^\w#+/.-]+/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[#/]+/, ""))
    .filter((t) => t.length > 1 && !STOP.has(t) && !/^\d+$/.test(t));
}

function expand(tokens) {
  const out = new Set(tokens);
  for (const t of tokens) {
    for (const [k, vals] of Object.entries(SYN)) {
      if (t === k || vals.includes(t)) {
        out.add(k);
        vals.forEach((v) => out.add(v));
      }
    }
  }
  return [...out].filter((t) => t.length > 1 && !STOP.has(t));
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tf(blob, term) {
  const re = new RegExp(`\\b${escapeRe(term)}\\b`, "g");
  return (blob.match(re) || []).length;
}

function bm25(tfv, df, n, dl, avgdl, k1 = 1.2, b = 0.75) {
  if (tfv === 0 || n === 0) return 0;
  const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
  return idf * ((tfv * (k1 + 1)) / (tfv + k1 * (1 - b + b * (dl / avgdl))));
}

function daysAgo(iso) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 999;
  return Math.max(0, (Date.now() - t) / 86400000);
}

function sourceLabel(s) {
  if (s === "drive") return "Google Drive";
  if (s === "notion") return "Notion";
  if (s === "slack") return "Slack";
  if (s === "manual") return "Workspace notes";
  return s;
}

function bestParagraph(doc, terms) {
  const parts = String(doc.body || "")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 24);
  if (!parts.length) return redactText(doc.snippet).text;
  let best = parts[0];
  let bestScore = -1;
  for (const p of parts) {
    const low = p.toLowerCase();
    let s = 0;
    for (const t of terms) if (low.includes(t)) s += 1;
    if (s > bestScore) {
      bestScore = s;
      best = p;
    }
  }
  const clean = redactText(best).text;
  return clean.length > 280 ? `${clean.slice(0, 277)}…` : clean;
}

function publicDoc(d, extra = {}) {
  return {
    id: d.id,
    source: d.source,
    type: d.type,
    title: d.title,
    path: d.path,
    url: d.url,
    owner: d.owner,
    snippet: redactText(d.snippet).text,
    tags: String(d.tags || "").split(",").filter(Boolean),
    updated: d.updatedOn,
    created: d.createdOn,
    channel: d.source === "slack" ? (d.path || "").replace(/^#/, "") : "",
    deleted: d.deleted,
    redacted: d.redacted,
    ...extra,
  };
}

function canned(query) {
  const q = query.toLowerCase();
  const rules = [
    { test: (x) => x.includes("onboard") || x.includes("new hire"), titleHint: "onboarding" },
    { test: (x) => x.includes("staging") || (x.includes("url") && x.includes("stage")), titleHint: "staging" },
    { test: (x) => x.includes("brand") || x.includes("kit") || x.includes("teal") || x.includes("logo"), titleHint: "brand kit" },
    { test: (x) => x.includes("pric") || x.includes("billing") || x.includes("plan") || x.includes("seat"), titleHint: "pricing" },
    { test: (x) => x.includes("runbook") || x.includes("incident") || x.includes("5xx") || x.includes("oncall"), titleHint: "runbook" },
    { test: (x) => x.includes("pto") || x.includes("vacation") || x.includes("time off"), titleHint: "pto" },
    { test: (x) => x.includes("who owns") || x.includes("raci"), titleHint: "who owns" },
    { test: (x) => x.includes("okr") || x.includes("goals"), titleHint: "okr" },
    { test: (x) => x.includes("hiring") || x.includes("headcount"), titleHint: "hiring" },
    { test: (x) => x.includes("partner") || x.includes("dpa") || x.includes("agreement"), titleHint: "design partner" },
    { test: (x) => x.includes("office") || x.includes("tuesday"), titleHint: "office" },
  ];
  return rules.find((r) => r.test(q)) || null;
}

function followups(query, ranked) {
  const q = query.toLowerCase();
  if (q.includes("onboard")) return ["Who owns access?", "PTO policy", "Engineering handbook"];
  if (q.includes("brand") || q.includes("kit")) return ["Figma for contractors", "Brand voice & naming", "Who owns design?"];
  if (q.includes("pric") || q.includes("billing")) return ["Who owns pricing?", "Design partner agreement", "Q4 OKRs"];
  if (q.includes("incident") || q.includes("runbook")) return ["Incident log", "Slack bot spec", "Who is on-call?"];
  if (q.includes("staging")) return ["VPN & access", "Engineering handbook", "Friday release notes"];
  return ranked.slice(1, 4).map((d) => d.title);
}

export async function search({ teamId, query, sources, owner, type, limit, weights, previous, updatedAfter, updatedBefore }) {
  const started = Date.now();
  const q = String(query || "").trim().slice(0, 280);
  const prev = String(previous || "").trim().slice(0, 280);
  if (!q) {
    return {
      query: q,
      answer: { text: "Ask a question about a doc, owner, or decision.", confidence: "low", primaryId: null },
      results: [],
      followups: [],
      tookMs: Date.now() - started,
      mode: "extractive",
    };
  }

  if (isSensitiveQuery(q)) {
    return {
      query: q,
      answer: { text: refuseSensitive(), confidence: "high", primaryId: null },
      results: [],
      followups: ["Office & Tuesday in-person", "Security policy (short)"],
      tookMs: Date.now() - started,
      mode: "refused",
    };
  }

  const terms = expand(tokenize(q.length < 24 && prev ? `${q} ${prev}` : q));
  const where = { teamId, deleted: false, restricted: false };
  if (sources?.length) where.source = { in: sources };
  if (owner) where.owner = { contains: owner };
  if (type) {
    const map = {
      doc: ["gdoc", "doc", "gslides", "figma", "note"],
      page: ["page", "database", "canvas"],
      message: ["thread", "message"],
      sheet: ["gsheet", "sheet"],
    };
    where.type = { in: map[type] || [type] };
  }
  if (updatedAfter) where.updatedOn = { ...(where.updatedOn || {}), gte: String(updatedAfter).slice(0, 10) };
  if (updatedBefore) where.updatedOn = { ...(where.updatedOn || {}), lte: String(updatedBefore).slice(0, 10) };

  const docs = await prisma.document.findMany({ where });
  const n = docs.length || 1;
  const avgdl = docs.reduce((s, d) => s + `${d.title} ${d.body}`.split(/\s+/).length, 0) / n || 1;
  const df = {};
  for (const t of terms) {
    df[t] = docs.filter((d) => `${d.title} ${d.body} ${d.tags}`.toLowerCase().includes(t)).length;
  }

  const titleW = weights?.titleWeight ?? 14;
  const recency = weights?.recencyBoost ?? 3;
  const slackPen = weights?.slackPenalty ?? 2;
  const maxResults = Math.min(20, Math.max(1, weights?.maxResults ?? limit ?? 6));

  const ranked = docs
    .map((d) => {
      const title = d.title.toLowerCase();
      const blob = `${d.title} ${d.path} ${d.tags} ${d.snippet} ${d.body} ${d.owner}`.toLowerCase();
      const dl = blob.split(/\s+/).length || 1;
      let score = 0;
      const hits = [];
      for (const t of terms) {
        const inTitle = title.split(/[^a-z0-9]+/).includes(t);
        if (inTitle) {
          score += titleW;
          hits.push(t);
        } else if (title.includes(t)) {
          score += titleW * 0.55;
          hits.push(t);
        }
        const tfv = tf(blob, t);
        if (tfv) {
          score += bm25(tfv, df[t] || 1, n, dl, avgdl) * 6;
          hits.push(t);
        }
        if (String(d.tags).toLowerCase().includes(t)) score += 5;
        if (d.owner.toLowerCase().includes(t)) score += 2;
      }
      if (q.toLowerCase().includes(title.slice(0, 12))) score += 6;
      const age = daysAgo(d.updatedOn);
      if (age < 14) score += recency;
      else if (age < 45) score += recency * 0.5;
      else if (age > 180) score -= 1;
      if (d.source === "slack" && /spec|handbook|policy|kit|agreement|runbook|onboard/.test(q.toLowerCase())) {
        score -= slackPen;
      }
      const unique = [...new Set(hits)];
      if (!unique.length) score = 0;
      return { d, score: Math.round(score * 10) / 10, hits: unique };
    });

  if (embeddingConfigured()) {
    try {
      const vectors = await embedTexts([q, ...ranked.slice(0, 8).map((x) => `${x.d.title}\n${x.d.snippet}`)]);
      if (vectors?.length > 1) {
        const qv = vectors[0];
        ranked.slice(0, 8).forEach((row, i) => {
          const sim = cosine(qv, vectors[i + 1]);
          if (sim > 0.2) row.score = Math.round((row.score + sim * 6) * 10) / 10;
        });
      }
    } catch {
      /* lexical ranking still stands */
    }
  }

  ranked.sort((a, b) => b.score - a.score || String(b.d.updatedOn).localeCompare(String(a.d.updatedOn)));
  const filtered = ranked.filter((x) => x.score > 4);

  const top = filtered.slice(0, maxResults);
  const results = top.map((x) =>
    publicDoc(x.d, {
      score: x.score,
      hits: x.hits,
      excerpt: bestParagraph(x.d, terms),
    })
  );

  let answer;
  let mode = "extractive";
  if (!top.length) {
    answer = {
      text: "I couldn't find a reliable source for that answer. Here are the closest documents I found.",
      confidence: "low",
      primaryId: null,
    };
  } else {
    const first = top[0].d;
    const second = top[1]?.d;
    const hint = canned(q);
    let text;
    if (hint && first.title.toLowerCase().includes(hint.titleHint.split(" ")[0])) {
      text = `${redactText(bestParagraph(first, terms)).text} Canonical: "${first.title}" in ${sourceLabel(first.source)} (${first.path}), owned by ${first.owner}, updated ${first.updatedOn}.`;
      mode = "grounded";
    } else {
      const extra = second && top[1].score > 8 ? ` Related: "${second.title}" in ${sourceLabel(second.source)}.` : "";
      text = `"${first.title}" in ${sourceLabel(first.source)} (${first.path}), owned by ${first.owner}, updated ${first.updatedOn}. ${bestParagraph(first, terms)}${extra}`;
    }
    if (second && /disagree|instead|retired|old /.test(`${first.body} ${second.body}`.toLowerCase()) && first.title !== second.title) {
      if (/teal|retired|current/.test(q.toLowerCase())) {
        text = `Sources disagree on the current file. Prefer "${first.title}" (${first.updatedOn}) over "${second.title}" (${second.updatedOn}).`;
      }
    }
    const confidence = top[0].score >= 22 ? "high" : top[0].score >= 12 ? "medium" : "low";
    answer = { text: redactText(text).text, confidence, primaryId: first.id };
  }

  return {
    query: q,
    answer,
    results,
    followups: followups(q, top.map((x) => x.d)),
    embeddings: embeddingConfigured(),
    tookMs: Date.now() - started,
    mode,
  };
}

export async function getDocument(teamId, id) {
  const d = await prisma.document.findFirst({ where: { id, teamId } });
  if (!d || d.deleted) return null;
  const related = await prisma.document.findMany({
    where: { teamId, deleted: false, id: { not: id }, source: d.source },
    take: 4,
    orderBy: { updatedOn: "desc" },
  });
  return {
    ...publicDoc(d),
    body: redactText(d.body).text,
    related: related.map((r) => publicDoc(r)),
  };
}
