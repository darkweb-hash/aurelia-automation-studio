export const CATEGORIES = {
  Support: {
    team: "Client Engineering",
    words: ["sync", "not working", "won't", "wont", "error", "fail", "failed", "bug", "crash", "blocked", "spinning", "broken", "issue", "help", "outage", "down", "can't", "cannot"],
  },
  Billing: {
    team: "Finance Operations",
    words: ["invoice", "charged", "charge", "refund", "payment", "billing", "subscription", "receipt", "direct debit", "reconcil", "paid", "vat"],
  },
  Sales: {
    team: "Commercial",
    words: ["evaluat", "rollout", "budget", "pricing", "quote", "demo", "walkthrough", "procurement", "shortlist", "contract", "plan", "annual"],
  },
  Security: {
    team: "Security Response",
    words: ["security", "breach", "vulnerab", "sso", "unauthorized", "audit log", "har file", "exposed", "phishing", "tenant", "responsible disclosure"],
  },
  Logistics: {
    team: "Supply Chain",
    words: ["delivery", "shipment", "tracking", "courier", "parcel", "address", "dispatch", "warehouse"],
  },
};

const URGENT = ["urgent", "asap", "immediately", "critical", "blocked", "outage", "today", "board papers", "deadline", "down", "escalate", "security issue"];
const SOON = ["this week", "month end", "next week", "shortlist", "due", "before"];

const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";

export function analyse(raw) {
  const text = String(raw).replace(/\s+/g, " ").trim();
  const lower = text.toLowerCase();
  const words = text.split(" ").filter(Boolean);

  let best = { cat: "Support", score: 0 };
  for (const [cat, def] of Object.entries(CATEGORIES)) {
    let score = 0;
    for (const w of def.words) if (lower.includes(w)) score += 1;
    if (score > best.score) best = { cat, score };
  }
  const cat = best.score === 0 ? "Support" : best.cat;
  const def = CATEGORIES[cat];

  let urgency = 0;
  for (const w of URGENT) if (lower.includes(w)) urgency += 2;
  for (const w of SOON) if (lower.includes(w)) urgency += 1;
  const priority = urgency >= 4 ? "High" : urgency >= 2 ? "Medium" : "Routine";

  const confidence = Math.min(0.985, 0.68 + best.score * 0.045 + Math.min(words.length, 120) / 900);

  const entities = [];
  const push = (k, v) => {
    if (!v) return;
    const value = String(v);
    if (entities.some((e) => e.value.toLowerCase() === value.toLowerCase())) return;
    if (entities.length < 6) entities.push({ key: k, value });
  };

  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]{2,}/);
  push("Contact", email && email[0]);

  const money = text.match(/(?:[$£€]\s?\d[\d,]*(?:\.\d{2})?|\b\d[\d,]*(?:\.\d{2})?\s?(?:USD|EUR|GBP)\b)/);
  push("Amount", money && money[0].replace(/\s+/g, " "));

  const reference = text.match(/\b[A-Z]{2,5}-\d{3,6}\b/);
  push("Reference", reference && reference[0]);

  const date = text.match(new RegExp(`\\b(\\d{1,2}[/\\-.]\\d{1,2}[/\\-.]\\d{2,4}|\\d{1,2}\\s+(?:${MONTHS})|(?:${MONTHS})\\s+\\d{1,2})\\b`, "i"));
  push("Timeline", date && date[0]);

  const org = text.match(/\b([A-Z][a-z]+(?:\s(?:&|and)\s[A-Z][a-z]+|(?:\s[A-Z][a-z]+)*))\s(?:& Co|Ltd|Limited|Group|Inc|GmbH|plc)\b/);
  push("Organisation", org && org[0]);

  const metric = text.match(/\b\d{1,3}(?:\.\d+)?%/);
  push("Metric", metric && metric[0]);

  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
  let summary = sentences[0] || text;
  if (summary.length > 168) summary = summary.slice(0, 165).replace(/[,;\s]+\S*$/, "") + "…";

  const ticket = reference ? reference[0] : "A-" + (2417 + Math.floor(Math.random() * 80));
  const actions = [
    { name: `Ticket ${ticket} created · ${cat.toLowerCase()} queue`, when: "38ms" },
    { name: `Routed to ${def.team}`, when: "74ms" },
    { name: email ? "Customer record enriched · CRM" : "Customer record created · CRM", when: "121ms" },
  ];
  if (priority === "High") actions.push({ name: `Escalation paged · ${priority.toLowerCase()} priority`, when: "160ms" });
  if (cat === "Billing" && money) actions.push({ name: `Reconciliation opened · ${money[0]}`, when: "204ms" });
  if (email) actions.push({ name: "Reply queued in shared inbox", when: "261ms" });

  const eta = priority === "High" ? "two hours" : priority === "Medium" ? "four business hours" : "one business day";
  const amount = money ? money[0] : null;
  const handle = email ? email[0].split("@")[0].split(/[._-]/)[0] : "";
  const firstName = handle ? handle.replace(/^\w/, (c) => c.toUpperCase()) : "";
  const hello = firstName.length > 2 ? `Hi ${firstName},` : "Hello,";

  const drafts = {
    Support: `${hello}\n\nThank you for the detail — you're right to expect this to simply work. I've opened ${ticket} with our engineering team at ${priority.toLowerCase()} priority, with the session details you shared attached.\n\nYour team should not be waiting on us while real work is in flight. Expect a substantive update within ${eta}, and I'll stay with it personally until it's closed.\n\nNo further information is needed from you for now.`,
    Billing: `${hello}\n\nThank you — I can see ${amount ? amount : "the charge"} on the account, and I understand why a duplicate is concerning.\n\nI've raised ${ticket} with Finance Operations for reconciliation and flagged the timeline around month end. You'll have a written breakdown and confirmation of the refund within ${eta}. If the bank statement is to hand, send it through and we'll match it line by line.\n\nNothing further is needed from you in the meantime.`,
    Sales: `${hello}\n\nThank you for thinking of us — this is exactly the shape of rollout we handle well.\n\nI've routed your note to our commercial team and reserved a 45-minute technical walkthrough for next week, ahead of your shortlist closing. I'll send a short agenda, the SSO and audit-log documentation and a data-residency overview before the call${amount ? `, with the ${amount} envelope as the working assumption` : ""}.\n\nWould Tuesday or Thursday suit better?`,
    Security: `${hello}\n\nThank you for reporting this responsibly, and for keeping it contained. That was the right call.\n\nI've opened ${ticket} at ${priority.toLowerCase()} priority and paged our security lead directly. Please preserve the screenshots and the HAR file exactly as they are — do not retry the request.\n\nWe'll confirm containment in writing within ${eta}, and I'll keep you updated personally until the disclosure is closed.`,
    Logistics: `${hello}\n\nThank you for flagging this.\n\nI've traced the movement with our logistics partner and raised ${ticket}. You'll have a revised delivery window within ${eta}, and I'll hold the case open until it lands.\n\nNothing further is needed from you for now.`,
  };

  return {
    category: cat,
    team: def.team,
    priority,
    confidence,
    summary,
    entities,
    draft: drafts[cat] || drafts.Support,
    actions,
    ticket,
    latency: Math.round(180 + words.length * 1.9 + best.score * 22),
    autonomy: Math.min(99, 88 + best.score * 2),
    minutesSaved: Math.round((priority === "High" ? 11 : priority === "Medium" ? 8 : 6) + best.score * 0.4),
  };
}

export const SAMPLES = [
  {
    label: "Support escalation",
    text: `Hi — I'm the operations lead at Halden & Co. Since this morning our workspace won't sync. Two of my analysts are blocked and we have board papers due Thursday 14 March. The desktop app just throws "SYNC_FAIL" and the browser tab spins. This is urgent for us. You can reach me at m.reyes@haldenco.com — please don't send me a help-centre link, we've already tried that.`,
  },
  {
    label: "Billing dispute",
    text: `Hello, I've just reviewed invoice INV-88421 for £2,480.00 and we appear to have been charged twice on 12/02/2026 — once by card and once by direct debit. Our finance director needs this reconciled before month end on 28 February. Could you confirm the refund within the week? Happy to send the bank statement if useful.`,
  },
  {
    label: "Enterprise enquiry",
    text: `We're evaluating platforms for a 240-person rollout across three offices and your name keeps coming up. Budget sits around $85,000 annually and we'd need SSO, audit logs and a data residency option in the EU. Could you do a 45-minute technical walkthrough sometime next week? Our procurement closes the shortlist on 30 January. You can reach me at j.okafor@meridianhealth.eu.`,
  },
  {
    label: "Security report",
    text: `I'm writing to report what I believe is a security issue. While testing our SSO integration I was able to access another tenant's audit log by changing the URL parameter to a sequential ID — ticket SEC-4471. I have screenshots and a HAR file and have not shared this with anyone else. This is critical and I'd appreciate a response today, ideally from your security lead. I'm at d.lin@northgate.io.`,
  },
];
