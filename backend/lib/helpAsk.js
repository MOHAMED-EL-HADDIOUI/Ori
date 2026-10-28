import { HELP_ARTICLES, HELP_SUGGESTIONS } from "./helpCorpus.js";
import { rewriteHelpAnswer } from "./helpLlm.js";

const STOP = new Set(["a", "an", "and", "are", "do", "does", "for", "how", "i", "in", "is", "it", "me", "my", "of", "on", "or", "the", "to", "what", "where", "who", "with", "you"]);

function terms(text) {
  return [...new Set(String(text || "").toLowerCase().match(/[a-z0-9]+/g) || [])]
    .map((term) => term.length > 3 && term.endsWith("s") ? term.slice(0, -1) : term)
    .filter((term) => term.length > 1 && !STOP.has(term));
}

function rank(query, articles = HELP_ARTICLES) {
  const words = terms(query);
  if (!words.length) return [];
  return articles.map((article) => {
    const title = article.title.toLowerCase();
    const tags = article.tags.join(" ").toLowerCase();
    const body = article.body.toLowerCase();
    let score = 0;
    for (const word of words) {
      if (title.includes(word)) score += 4;
      if (tags.includes(word)) score += 3;
      if (body.includes(word)) score += 1;
    }
    const phrase = String(query || "").toLowerCase().trim();
    if (phrase && (title.includes(phrase) || tags.includes(phrase))) score += 5;
    return { article, score };
  }).filter((row) => row.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
}

function excerpt(article) {
  const body = article.body.trim();
  if (body.length <= 420) return body;
  const candidate = body.slice(0, 417);
  const boundary = candidate.lastIndexOf(" ");
  return `${candidate.slice(0, boundary > 300 ? boundary : 417)}…`;
}

export async function helpAsk({ query, previous = "", articles = HELP_ARTICLES, fetchImpl } = {}) {
  const cleanQuery = String(query || "").trim().slice(0, 280);
  const prior = String(previous || "").trim().slice(0, 280);
  const ranked = rank(prior && cleanQuery.length < 24 ? `${cleanQuery} ${prior}` : cleanQuery, articles);
  if (!ranked.length || ranked[0].score < 2) {
    return {
      answer: "I can help with sign-in, invites, connectors, Ask, Slack, pricing, roles, secrets, and workspace notes.",
      citations: [],
      mode: "none",
      suggestions: HELP_SUGGESTIONS,
    };
  }

  const matchedArticles = ranked.map(({ article }) => article);
  const aiAnswer = await rewriteHelpAnswer(cleanQuery, matchedArticles, { fetchImpl });
  return {
    answer: aiAnswer || `${excerpt(matchedArticles[0])}`,
    citations: matchedArticles.map(({ id, title }) => ({ id, title })),
    mode: aiAnswer ? "llm" : "extractive",
    suggestions: HELP_SUGGESTIONS,
  };
}

export async function answerHelp(query, previous = "", articles = HELP_ARTICLES) {
  return helpAsk({ query, previous, articles });
}
