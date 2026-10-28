export function embeddingConfigured() {
  return Boolean(process.env.USER_LLM_API_KEY && process.env.USER_LLM_BASE_URL);
}

export async function embedTexts(texts, { fetchImpl = fetch } = {}) {
  if (!embeddingConfigured()) return null;
  const base = String(process.env.USER_LLM_BASE_URL).replace(/\/$/, "");
  const model = process.env.USER_LLM_MODEL || "text-embedding-3-small";
  try {
    const res = await fetchImpl(`${base}/embeddings`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.USER_LLM_API_KEY}`,
      },
      body: JSON.stringify({ model, input: texts }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const body = await res.json();
    if (!Array.isArray(body.data)) return null;
    return body.data.map((d) => d.embedding);
  } catch {
    return null;
  }
}

export function cosine(a, b) {
  if (!a?.length || !b?.length || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
