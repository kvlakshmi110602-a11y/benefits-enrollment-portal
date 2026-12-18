// Shared benefits-enrollment logic — used by the REST API and the tests.
// Fictional sample data only. No real customer, employee, or employer data.

const CATEGORIES = ["medical", "dental", "vision", "life"];
const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract"];
const PAY_FREQUENCIES = { Monthly: 12, "Semi-monthly": 24, "Bi-weekly": 26, Weekly: 52 };

// monthlyEmployee: employee-only monthly premium (sample dollars).
// monthlyPerDependent: added per covered dependent. employerShare: 0-1 of
// the employee-only premium the sample employer covers (shown in summary,
// not charged to the employee).
const PLANS = [
  { id: "med-basic", category: "medical", name: "Medical Basic", monthlyEmployee: 120, monthlyPerDependent: 85, deductible: 3000, employerShare: 0.7, minHoursPerWeek: 30, minTenureMonths: 1, summary: "Lower premium, higher deductible; preventive care covered." },
  { id: "med-standard", category: "medical", name: "Medical Standard", monthlyEmployee: 210, monthlyPerDependent: 140, deductible: 1500, employerShare: 0.75, minHoursPerWeek: 30, minTenureMonths: 1, summary: "Balanced premium and deductible for most families." },
  { id: "med-premium", category: "medical", name: "Medical Premium", monthlyEmployee: 340, monthlyPerDependent: 220, deductible: 500, employerShare: 0.8, minHoursPerWeek: 30, minTenureMonths: 3, summary: "Highest premium, lowest deductible, widest network." },
  { id: "den-basic", category: "dental", name: "Dental Basic", monthlyEmployee: 18, monthlyPerDependent: 14, deductible: 100, employerShare: 0.5, minHoursPerWeek: 20, minTenureMonths: 1, summary: "Cleanings and basic fillings." },
  { id: "den-plus", category: "dental", name: "Dental Plus", monthlyEmployee: 38, monthlyPerDependent: 28, deductible: 50, employerShare: 0.6, minHoursPerWeek: 20, minTenureMonths: 1, summary: "Adds crowns and orthodontia allowance." },
  { id: "vis-basic", category: "vision", name: "Vision Basic", monthlyEmployee: 9, monthlyPerDependent: 7, deductible: 0, employerShare: 0.5, minHoursPerWeek: 20, minTenureMonths: 0, summary: "Annual exam and basic frames allowance." },
  { id: "vis-plus", category: "vision", name: "Vision Plus", monthlyEmployee: 17, monthlyPerDependent: 12, deductible: 0, employerShare: 0.5, minHoursPerWeek: 20, minTenureMonths: 0, summary: "Higher frames/contacts allowance." },
  { id: "life-basic", category: "life", name: "Life Basic ($50k)", monthlyEmployee: 6, monthlyPerDependent: 0, deductible: 0, employerShare: 1, minHoursPerWeek: 20, minTenureMonths: 0, summary: "Employer-paid sample term life coverage." },
  { id: "life-plus", category: "life", name: "Life Plus ($200k)", monthlyEmployee: 24, monthlyPerDependent: 0, deductible: 0, employerShare: 0.25, minHoursPerWeek: 30, minTenureMonths: 6, summary: "Supplemental term life coverage." },
];

const sampleEnrollments = [
  { id: "ENR-3001", employeeName: "Alex Sample", selections: { medical: "med-standard", dental: "den-basic", vision: "vis-basic", life: "life-basic" }, dependents: 1, monthlyTotal: 404, status: "Enrolled" },
  { id: "ENR-3002", employeeName: "Jordan Demo", selections: { medical: "med-basic", dental: null, vision: "vis-plus", life: "life-basic" }, dependents: 0, monthlyTotal: 143, status: "Enrolled" },
];

function planById(id) {
  return PLANS.find((p) => p.id === id) || null;
}

// Eligibility is evaluated per plan so the UI can explain *why* a plan is
// unavailable instead of silently hiding it.
function evaluateEligibility(employee = {}) {
  const hours = Number(employee.hoursPerWeek);
  const tenure = Number(employee.tenureMonths);
  const reasons = [];
  if (!EMPLOYMENT_TYPES.includes(employee.employmentType)) reasons.push("Choose an employment type.");
  if (employee.employmentType === "Contract") reasons.push("Contract workers are not eligible in this sample portal.");
  if (!Number.isFinite(hours) || hours < 0 || hours > 80) reasons.push("Enter hours per week between 0 and 80.");
  if (!Number.isFinite(tenure) || tenure < 0) reasons.push("Enter tenure in months (0 or more).");

  const plans = PLANS.map((plan) => {
    const planReasons = [...reasons];
    if (Number.isFinite(hours) && hours < plan.minHoursPerWeek)
      planReasons.push(`Requires at least ${plan.minHoursPerWeek} hours/week.`);
    if (Number.isFinite(tenure) && tenure < plan.minTenureMonths)
      planReasons.push(`Requires at least ${plan.minTenureMonths} month(s) of tenure.`);
    return { planId: plan.id, category: plan.category, eligible: planReasons.length === 0, reasons: planReasons };
  });
  return { eligible: plans.some((p) => p.eligible), reasons, plans };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

// selections: { medical: planId|null, dental: ..., vision: ..., life: ... }
function calculateSummary(selections = {}, dependents = 0, payFrequency = "Bi-weekly") {
  const depCount = Math.max(0, Math.min(10, Number(dependents) || 0));
  const lines = [];
  for (const category of CATEGORIES) {
    const plan = planById(selections[category]);
    if (!plan || plan.category !== category) continue;
    const dependentCost = plan.monthlyPerDependent * depCount;
    lines.push({
      category,
      planId: plan.id,
      planName: plan.name,
      monthlyEmployee: plan.monthlyEmployee,
      monthlyDependents: dependentCost,
      monthlyTotal: round2(plan.monthlyEmployee + dependentCost),
      employerMonthly: round2(plan.monthlyEmployee * plan.employerShare),
      deductible: plan.deductible,
    });
  }
  const monthlyTotal = round2(lines.reduce((s, l) => s + l.monthlyTotal, 0));
  const periods = PAY_FREQUENCIES[payFrequency] || PAY_FREQUENCIES["Bi-weekly"];
  return {
    lines,
    dependents: depCount,
    monthlyTotal,
    annualTotal: round2(monthlyTotal * 12),
    perPaycheck: round2((monthlyTotal * 12) / periods),
    payFrequency: PAY_FREQUENCIES[payFrequency] ? payFrequency : "Bi-weekly",
    employerMonthlyTotal: round2(lines.reduce((s, l) => s + l.employerMonthly, 0)),
  };
}

function validateEnrollment(data = {}) {
  const errors = {};
  if (!data.employeeName?.trim()) errors.employeeName = "Employee name is required.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email || "")) errors.email = "Enter a valid email address.";
  const dependents = Number(data.dependents ?? 0);
  if (!Number.isInteger(dependents) || dependents < 0 || dependents > 10)
    errors.dependents = "Dependents must be a whole number from 0 to 10.";
  if (data.payFrequency && !PAY_FREQUENCIES[data.payFrequency])
    errors.payFrequency = "Choose a valid pay frequency.";

  const eligibility = evaluateEligibility(data);
  if (eligibility.reasons.length) errors.eligibility = eligibility.reasons.join(" ");

  const selections = data.selections || {};
  let selectedCount = 0;
  for (const category of CATEGORIES) {
    const id = selections[category];
    if (!id) continue; // waiving a category is allowed
    const plan = planById(id);
    if (!plan || plan.category !== category) {
      errors[category] = `Choose a valid ${category} plan or waive it.`;
      continue;
    }
    selectedCount += 1;
    const check = eligibility.plans.find((p) => p.planId === id);
    if (check && !check.eligible) errors[category] = `${plan.name} is not available: ${check.reasons.join(" ")}`;
  }
  if (selectedCount === 0 && !errors.medical)
    errors.selections = "Select at least one benefit, or this enrollment has nothing to submit.";
  if (data.consent !== true) errors.consent = "Consent is required to submit this sample enrollment.";
  return { valid: Object.keys(errors).length === 0, errors };
}

let nextId = 3003;
function submitEnrollment(data = {}) {
  const { valid, errors } = validateEnrollment(data);
  if (!valid) return { ok: false, errors };
  const summary = calculateSummary(data.selections, data.dependents, data.payFrequency);
  const enrollment = {
    id: `ENR-${nextId++}`,
    employeeName: data.employeeName.trim(),
    selections: data.selections,
    dependents: summary.dependents,
    monthlyTotal: summary.monthlyTotal,
    perPaycheck: summary.perPaycheck,
    payFrequency: summary.payFrequency,
    status: "Enrolled",
    sampleDataOnly: true,
  };
  sampleEnrollments.push(enrollment);
  return { ok: true, enrollment, summary };
}

module.exports = {
  CATEGORIES, EMPLOYMENT_TYPES, PAY_FREQUENCIES, PLANS, sampleEnrollments,
  planById, evaluateEligibility, calculateSummary, validateEnrollment, submitEnrollment,
};
