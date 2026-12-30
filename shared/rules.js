const q = (text, priority, reason) => ({ text, priority, reason });

const decision = (tag, title, reason, question) => ({
  id: `rule_${tag}`, kind: "decision", title, description: title + " is not specified.",
  tag, status: "missing", evidence: null, needsReview: false, edited: false, reason, question,
  answer: null, origin: "rule",
});

// "15 days" or "one month" needs a start date. "by Friday" or "3 weeks from the advance" does not.
const needsStart = (words) =>
  /\b(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char)[\s-]*(days?|weeks?|months?|din|haft[ae]|mahin[ae])\b/i.test(words) && !/\b(from|after|baad)\b/i.test(words);

const DECISIONS = {
  payment_gateway: decision("payment_gateway", "Payment gateway",
    "Checkout cannot be finalised until a gateway is chosen.",
    q("Which payment gateway should we integrate, and do you already have an account?", "high", "It blocks the checkout flow.")),
  payment_methods: decision("payment_methods", "Payment methods",
    "Each method changes checkout work and testing.",
    q("Which payment methods must work at launch: UPI, cards, net banking, cash on delivery?", "medium", "It changes checkout scope.")),
  product_content: decision("product_content", "Product images and descriptions",
    "The store cannot launch without content, and preparing it takes time.",
    q("Who will provide product images, descriptions and prices, and by when?", "medium", "It affects the timeline.")),
  shipping_returns: decision("shipping_returns", "Shipping and returns",
    "Relevant if the store sells physical goods.",
    q("If you sell physical goods, where do you ship and what is the return policy?", "medium", "It affects checkout and order handling.")),
  timeline_start: decision("timeline_start", "Timeline start",
    "A deadline is given but not when it starts.",
    q("Does the deadline count from today, or from when scope and content are approved?", "high", "It decides whether the deadline is realistic.")),
};

// Adds missing decisions, deliverables and edges. Safe to run twice.
export function applyRules(input) {
  const a = structuredClone(input);
  // A tag only counts if the client's words back it, or a user added it.
  const stated = (tag) => a.items.find((i) => i.tag === tag && i.status !== "missing" && !i.needsReview && (i.evidence || i.origin === "user"));
  // Missing decisions may be reused, but an unverified claim must not become a rule dependency.
  const byTag = (tag) => a.items.find((i) => i.tag === tag && i.status === "missing" && !i.needsReview);
  const ensureItem = (tag) => {
    const found = stated(tag) ?? byTag(tag);
    if (found) return found;
    const made = structuredClone(DECISIONS[tag]);
    a.items.push(made);
    return made;
  };
  const ensureDeliverable = (tag, title) => {
    let d = a.deliverables.find((x) => x.tag === tag);
    if (!d) { d = { id: `rule_${tag}`, title, tag, origin: "rule" }; a.deliverables.push(d); }
    return d;
  };
  const link = (from, relationship, to) => {
    if (!from || !to || from.id === to.id) return;
    const same = a.edges.find((e) => e.source === from.id && e.target === to.id);
    if (same) { // the rule wins over an AI suggestion for the same pair
      if (same.relationship !== "conflicts_with") Object.assign(same, { relationship, origin: "rule" });
      return;
    }
    a.edges.push({ id: `${from.id}->${to.id}`, source: from.id, target: to.id, relationship, origin: "rule" });
  };

  // Any project type
  const timeline = stated("timeline");
  if (timeline && needsStart(timeline.evidence?.quote ?? `${timeline.title} ${timeline.description}`)) link(ensureItem("timeline_start"), "impacts", timeline);
  if (a.project.type !== "ecommerce") return a;

  // E-commerce only
  const content = ensureItem("product_content");
  const shipping = ensureItem("shipping_returns");
  link(content, "impacts", stated("catalogue"));

  const payment = stated("online_payment");
  if (payment) {
    const gateway = ensureItem("payment_gateway");
    const methods = ensureItem("payment_methods");
    const checkout = ensureDeliverable("checkout_flow", "Checkout flow");
    const testing = ensureDeliverable("payment_testing", "Payment testing");
    link(payment, "impacts", gateway);
    link(gateway, "blocks", checkout);
    link(gateway, "impacts", methods);
    link(methods, "impacts", checkout);
    link(checkout, "impacts", testing);
    link(stated("cart"), "impacts", checkout);
    link(shipping, "impacts", checkout);
    link(stated("discounts"), "impacts", checkout);
  }
  link(stated("discounts"), "impacts", stated("admin_panel"));
  return a;
}

const proposal = (id, title, kind, question = null) => ({
  id, kind, title, description: title, tag: "other", status: "proposed", evidence: null,
  needsReview: false, edited: false, reason: "Added by the scope simulator.", question, answer: null, origin: "simulation",
});

// Returns a preview. The analysis itself is never changed.
export function simulateCouponCodes(a) {
  if (a.project.type !== "ecommerce") return { supported: false };
  const coupon = proposal("sim_coupon", "Coupon codes", "requirement",
    q("Do you want coupon codes, and who creates them?", "medium", "It adds checkout, admin and testing work."));
  const parts = [
    proposal("sim_coupon_entry", "Code entry at checkout", "requirement"),
    proposal("sim_coupon_limits", "Expiry and usage limits", "decision",
      q("What expiry dates and usage limits should coupons have?", "medium", "It decides the validation logic.")),
    proposal("sim_coupon_admin", "Coupon setup in admin panel", "requirement"),
    proposal("sim_coupon_tests", "Tests for invalid and expired codes", "requirement"),
  ];
  const edges = [];
  const link = (s, relationship, t) => s && t && edges.push({ id: `${s}->${t}`, source: s, target: t, relationship, origin: "simulation" });
  link(a.items.find((i) => i.tag === "discounts")?.id, "impacts", coupon.id);
  parts.forEach((p) => link(coupon.id, "impacts", p.id));
  link("sim_coupon_entry", "impacts", a.deliverables.find((d) => d.tag === "checkout_flow")?.id);
  link("sim_coupon_admin", "impacts", a.items.find((i) => i.tag === "admin_panel" && i.status !== "missing")?.id);
  return { supported: true, items: [coupon, ...parts], edges };
}
