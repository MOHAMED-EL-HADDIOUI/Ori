import { config } from "./config.js";

export function quote({ seats, annual }) {
  const n = Math.min(config.maxSeats, Math.max(config.minSeats, Number(seats) || config.minSeats));
  const monthlyEach = config.pricePerUser;
  const annualEach = Math.round(monthlyEach * 12 * (1 - config.annualDiscount) * 100) / 100;
  const monthlyTotal = n * monthlyEach;
  const annualTotal = Math.round(n * annualEach * 100) / 100;
  return {
    plan: "Ori Team",
    seats: n,
    minSeats: config.minSeats,
    maxSeats: config.maxSeats,
    trialDays: config.trialDays,
    annualDiscount: config.annualDiscount,
    pricePerUserMonth: monthlyEach,
    pricePerUserYear: annualEach,
    monthlyTotal,
    annualTotal,
    billed: annual ? annualTotal : monthlyTotal,
    period: annual ? "year" : "month",
    annual: Boolean(annual),
    payment: "demo",
    includes: [
      "Google Drive, Notion, and Slack connectors",
      "Cited answers in the web app",
      "Slack slash command /ori",
      "Admin query log",
      "14-day trial, no credit card",
    ],
    excludes: ["Confluence, email, private DMs", "SSO beyond Google", "SCIM / on-prem", "Teams over 30 people"],
  };
}

export function quotePlan(plan, { seats, annual }) {
  const n = Math.min(plan.maxSeats, Math.max(plan.minSeats, Number(seats) || plan.minSeats));
  const monthlyEach = plan.monthlyPriceCents / 100;
  const annualEach = plan.annualPriceCents / 100;
  const monthlyTotal = Math.round(n * monthlyEach * 100) / 100;
  const annualTotal = Math.round(n * annualEach * 100) / 100;
  let features = [];
  try { features = JSON.parse(plan.features || "[]"); } catch { features = []; }
  return {
    plan: plan.name,
    planCode: plan.code,
    seats: n,
    minSeats: plan.minSeats,
    maxSeats: plan.maxSeats,
    trialDays: plan.trialDays,
    pricePerUserMonth: monthlyEach,
    pricePerUserYear: annualEach,
    monthlyTotal,
    annualTotal,
    billed: annual ? annualTotal : monthlyTotal,
    period: annual ? "year" : "month",
    annual: Boolean(annual),
    payment: "demo",
    includes: features,
    excludes: [],
  };
}
