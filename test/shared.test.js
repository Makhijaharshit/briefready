import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyQuote } from "../shared/verifyQuote.js";
import { applyRules, simulateCouponCodes } from "../shared/rules.js";
import { getImpact, getOpenBlockers } from "../shared/graph.js";
import { buildAnalysis } from "../shared/normalise.js";
import { Analysis } from "../shared/schema.js";

const sample = JSON.parse(readFileSync(new URL("../client/src/sample.json", import.meta.url)));
const item = (key, tag, quote, extra = {}) => ({ key, kind: "requirement", title: key, description: "", tag,
  status: "confirmed", quote, reason: null, question: null, affects: [], ...extra });
const llm = (items, type = "ecommerce") => ({ isProjectRequest: true,
  project: { title: "t", type, typeLabel: "t", objective: "o", summary: "s" },
  items, deliverables: [], contradictions: [], exclusions: [] });
const byTag = (a, tag) => a.items.filter((i) => i.tag === tag);
const blockers = (a) => getOpenBlockers(a, a.deliverables.find((d) => d.tag === "checkout_flow").id);

test("quote check accepts case, space, curly quote and Hinglish differences", () => {
  assert.equal(verifyQuote("don't  WAIT", "Please Don\u2019t wait"), "Don\u2019t wait");
  assert.equal(verifyQuote("UPI se payment", "Bhai UPI se payment ho"), "UPI se payment");
  assert.equal(verifyQuote("ऑनलाइन भुगतान", "हमें ऑनलाइन भुगतान चाहिए"), "ऑनलाइन भुगतान");
});

test("quote check rejects invented, partial, empty and joined quotes", () => {
  const text = "Customers should be able to pay online";
  for (const q of ["refunds", "onlin", "", "Customers ... pay online"]) assert.equal(verifyQuote(q, text), null);
});

test("rejected quote becomes unclear, needs review and triggers no rules", () => {
  const a = buildAnalysis(llm([item("p", "online_payment", "pay by card")]), "We sell shoes");
  assert.equal(a.items[0].status, "unclear");
  assert.equal(a.items[0].needsReview, true);
  assert.equal(byTag(a, "payment_gateway").length, 0);
});

test("main sample has one gateway that blocks checkout until answered", () => {
  const a = structuredClone(Analysis.parse(sample.analysis));
  assert.equal(byTag(a, "payment_gateway").length, 1);
  assert.equal(blockers(a).length, 1);
  byTag(a, "payment_gateway")[0].answer = "Razorpay";
  assert.equal(blockers(a).length, 0);
});

test("a gateway named by the client blocks nothing", () => {
  const a = buildAnalysis(llm([item("p", "online_payment", "pay online"), item("g", "payment_gateway", "Razorpay")]),
    "Customers pay online with Razorpay");
  assert.equal(byTag(a, "payment_gateway").length, 1);
  assert.equal(blockers(a).length, 0);
});

test("an unverified gateway is not reused as the checkout blocker", () => {
  const a = buildAnalysis(llm([
    item("p", "online_payment", "pay online"),
    item("g", "payment_gateway", "Razorpay"),
  ]), "Customers pay online");
  const unverified = byTag(a, "payment_gateway").find((i) => i.needsReview);
  const missing = byTag(a, "payment_gateway").find((i) => i.origin === "rule");
  assert.ok(unverified);
  assert.ok(missing);
  assert.deepEqual(blockers(a).map((i) => i.id), [missing.id]);
  assert.ok(!a.edges.some((e) => e.source === unverified.id && e.relationship === "blocks"));
  assert.deepEqual(applyRules(a), a);
});

test("a verified gateway takes precedence over an unverified one", () => {
  const a = buildAnalysis(llm([
    item("p", "online_payment", "pay online"),
    item("bad", "payment_gateway", "Razorpay"),
    item("good", "payment_gateway", "Stripe"),
  ]), "Customers pay online with Stripe");
  const verified = byTag(a, "payment_gateway").find((i) => i.evidence?.quote === "Stripe");
  const checkout = a.deliverables.find((d) => d.tag === "checkout_flow");
  assert.ok(verified);
  assert.ok(a.edges.some((e) => e.source === verified.id && e.target === checkout.id && e.relationship === "blocks"));
  assert.equal(blockers(a).length, 0);
});

test("portfolio request gets no e-commerce items", () => {
  const a = buildAnalysis(llm([item("g", "other", "a gallery")], "other"), "Portfolio with a gallery");
  assert.equal(a.items.length, 1);
});

test("impact handles cycles and ignores conflicts", () => {
  const e = (source, target, relationship = "impacts") => ({ id: source + target, source, target, relationship });
  const edges = [e("a", "b"), e("b", "c"), e("c", "a"), e("a", "x", "conflicts_with")];
  assert.deepEqual(getImpact(edges, "a").nodeIds, ["b", "c"]);
  assert.deepEqual(getImpact(edges, "a", "direct").nodeIds, ["b"]);
});

test("edges point to real nodes and running rules twice changes nothing", () => {
  const a = sample.analysis;
  const ids = new Set([...a.items, ...a.deliverables].map((n) => n.id));
  assert.ok(a.edges.every((e) => ids.has(e.source) && ids.has(e.target)));
  assert.deepEqual(applyRules(applyRules(a)), applyRules(a));
});

test("coupon preview is all proposed and leaves the analysis alone", () => {
  const before = structuredClone(sample.analysis);
  const sim = simulateCouponCodes(sample.analysis);
  assert.equal(sim.items.length, 5);
  assert.ok(sim.items.every((i) => i.status === "proposed"));
  assert.deepEqual(sample.analysis, before);
});

test("start date is asked for a length of time, not for a fixed date", () => {
  const asks = (quote) => byTag(buildAnalysis(llm([item("t", "timeline", quote)], "other"), quote), "timeline_start").length === 1;
  for (const q of ["in 15 days", "launch in one month", "15 din mein chahiye", "in ten days"]) assert.ok(asks(q), q);
  for (const q of ["by 14 February", "by Friday", "jaldi chahiye", "3 weeks from the day I pay the advance"]) assert.ok(!asks(q), q);
});

test("vague words the AI confirmed become unclear with a question", () => {
  const first = (tag, quote) => buildAnalysis(llm([item("v", tag, quote)], "other"), quote).items[0];
  for (const [tag, q] of [["design_style", "It should look professional"], ["design_style", "design ekdum mast hona chahiye"], ["discounts", "Add discounts"]]) {
    assert.equal(first(tag, q).status, "unclear", q);
    assert.ok(first(tag, q).question && first(tag, q).reason, q);
    assert.equal(first(tag, q).needsReview, false, q);
  }
  for (const [tag, q] of [["design_style", "modern black theme"], ["discounts", "10% discount on first order"], ["discounts", "discount codes"], ["other", "professional"]]) {
    assert.equal(first(tag, q).status, "confirmed", q);
  }
});
