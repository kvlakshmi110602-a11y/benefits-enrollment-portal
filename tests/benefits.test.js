const test = require("node:test");
const assert = require("node:assert/strict");
const {
  evaluateEligibility, calculateSummary, validateEnrollment, submitEnrollment,
} = require("../lib/benefits");

const fullTime = { employmentType: "Full-time", hoursPerWeek: 40, tenureMonths: 12 };
const valid = {
  employeeName: "Alex Sample", email: "alex@example.com", ...fullTime,
  dependents: 1, payFrequency: "Bi-weekly",
  selections: { medical: "med-standard", dental: "den-basic", vision: "vis-basic", life: "life-basic" },
  consent: true,
};

test("full-time tenured employee is eligible for every plan", () => {
  const result = evaluateEligibility(fullTime);
  assert.equal(result.eligible, true);
  assert.ok(result.plans.every((p) => p.eligible));
});

test("part-time hours block medical but allow dental/vision", () => {
  const result = evaluateEligibility({ employmentType: "Part-time", hoursPerWeek: 24, tenureMonths: 12 });
  const byId = Object.fromEntries(result.plans.map((p) => [p.planId, p]));
  assert.equal(byId["med-basic"].eligible, false);
  assert.match(byId["med-basic"].reasons.join(" "), /30 hours/);
  assert.equal(byId["den-basic"].eligible, true);
  assert.equal(byId["vis-basic"].eligible, true);
});

test("tenure gates premium medical and life plus", () => {
  const result = evaluateEligibility({ employmentType: "Full-time", hoursPerWeek: 40, tenureMonths: 2 });
  const byId = Object.fromEntries(result.plans.map((p) => [p.planId, p]));
  assert.equal(byId["med-premium"].eligible, false);
  assert.equal(byId["life-plus"].eligible, false);
  assert.equal(byId["med-standard"].eligible, true);
});

test("contract workers are ineligible with an explanation", () => {
  const result = evaluateEligibility({ employmentType: "Contract", hoursPerWeek: 40, tenureMonths: 24 });
  assert.equal(result.eligible, false);
  assert.match(result.reasons.join(" "), /Contract/);
});

test("summary adds dependent costs and per-paycheck math", () => {
  const s = calculateSummary(valid.selections, 1, "Bi-weekly");
  // 210+140 + 18+14 + 9+7 + 6+0 = 404
  assert.equal(s.monthlyTotal, 404);
  assert.equal(s.annualTotal, 4848);
  assert.equal(s.perPaycheck, 186.46); // 4848 / 26
  assert.equal(s.lines.length, 4);
});

test("waived categories are excluded from the summary", () => {
  const s = calculateSummary({ medical: "med-basic", dental: null, vision: null, life: null }, 0, "Monthly");
  assert.equal(s.monthlyTotal, 120);
  assert.equal(s.perPaycheck, 120);
  assert.equal(s.lines.length, 1);
});

test("unknown pay frequency falls back to bi-weekly", () => {
  const s = calculateSummary({ medical: "med-basic" }, 0, "Daily");
  assert.equal(s.payFrequency, "Bi-weekly");
});

test("valid enrollment passes validation and submits with an ENR id", () => {
  assert.equal(validateEnrollment(valid).valid, true);
  const result = submitEnrollment(valid);
  assert.equal(result.ok, true);
  assert.match(result.enrollment.id, /^ENR-\d+$/);
  assert.equal(result.enrollment.monthlyTotal, 404);
});

test("selecting an ineligible plan is rejected with the reason", () => {
  const result = validateEnrollment({
    ...valid, employmentType: "Part-time", hoursPerWeek: 24,
  });
  assert.equal(result.valid, false);
  assert.match(result.errors.medical, /not available/);
});

test("empty selections, bad email, and missing consent are rejected", () => {
  const result = validateEnrollment({
    ...valid, email: "nope", consent: false,
    selections: { medical: null, dental: null, vision: null, life: null },
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.email);
  assert.ok(result.errors.consent);
  assert.ok(result.errors.selections);
});

test("a plan in the wrong category is rejected", () => {
  const result = validateEnrollment({ ...valid, selections: { medical: "den-basic" } });
  assert.equal(result.valid, false);
  assert.ok(result.errors.medical);
});
