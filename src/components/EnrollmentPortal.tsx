import { useEffect, useState } from "react";
import type {
  Category, EmployeeInput, EnrollmentSummary, Plan, PlanEligibility, Selections,
} from "../types";

const CATEGORIES: Category[] = ["medical", "dental", "vision", "life"];
const money = (n: number) => `$${n.toFixed(2)}`;

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json() as Promise<T>;
}

/**
 * Accessible benefits enrollment: eligibility explains why a plan is
 * disabled (never color-only), radio groups use fieldset/legend, the cost
 * summary and result are live regions, and server errors land in a
 * role="alert" summary. The server re-validates everything on submit.
 */
export function EnrollmentPortal() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [eligibility, setEligibility] = useState<PlanEligibility[]>([]);
  const [summary, setSummary] = useState<EnrollmentSummary | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [result, setResult] = useState("");
  const [employee, setEmployee] = useState<EmployeeInput>({
    employeeName: "Alex Sample",
    email: "alex@example.com",
    employmentType: "Full-time",
    hoursPerWeek: 40,
    tenureMonths: 12,
    dependents: 1,
    payFrequency: "Bi-weekly",
    consent: false,
  });
  const [selections, setSelections] = useState<Selections>({
    medical: null, dental: null, vision: null, life: null,
  });

  useEffect(() => {
    fetch("/api/plans").then((r) => r.json()).then((d) => setPlans(d.plans));
  }, []);

  useEffect(() => {
    postJson<{ plans: PlanEligibility[] }>("/api/eligibility", employee)
      .then((d) => setEligibility(d.plans));
  }, [employee.employmentType, employee.hoursPerWeek, employee.tenureMonths]);

  useEffect(() => {
    postJson<EnrollmentSummary>("/api/summary", {
      selections, dependents: employee.dependents, payFrequency: employee.payFrequency,
    }).then(setSummary);
  }, [selections, employee.dependents, employee.payFrequency]);

  const eligById = Object.fromEntries(eligibility.map((p) => [p.planId, p]));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...employee, selections }),
    });
    const data = await res.json();
    if (res.ok) {
      setErrors([]);
      setResult(`Enrolled (sample): ${data.enrollment.id} — ${money(data.enrollment.monthlyTotal)}/month.`);
    } else {
      setResult("");
      setErrors(Object.values(data.errors ?? {}));
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <fieldset>
        <legend>Employee</legend>
        <label htmlFor="employeeName">Full name</label>
        <input id="employeeName" value={employee.employeeName}
          onChange={(e) => setEmployee({ ...employee, employeeName: e.target.value })} />
        <label htmlFor="employmentType">Employment type</label>
        <select id="employmentType" value={employee.employmentType}
          onChange={(e) => setEmployee({ ...employee, employmentType: e.target.value as EmployeeInput["employmentType"] })}>
          <option>Full-time</option><option>Part-time</option><option>Contract</option>
        </select>
        <label htmlFor="hoursPerWeek">Hours per week</label>
        <input id="hoursPerWeek" type="number" value={employee.hoursPerWeek}
          onChange={(e) => setEmployee({ ...employee, hoursPerWeek: Number(e.target.value) })} />
        <label htmlFor="tenureMonths">Tenure (months)</label>
        <input id="tenureMonths" type="number" value={employee.tenureMonths}
          onChange={(e) => setEmployee({ ...employee, tenureMonths: Number(e.target.value) })} />
        <label htmlFor="dependents">Covered dependents</label>
        <input id="dependents" type="number" min={0} max={10} value={employee.dependents}
          onChange={(e) => setEmployee({ ...employee, dependents: Number(e.target.value) })} />
      </fieldset>

      {CATEGORIES.map((category) => (
        <fieldset key={category}>
          <legend>{category[0].toUpperCase() + category.slice(1)} plan</legend>
          <label>
            <input type="radio" name={category} checked={selections[category] === null}
              onChange={() => setSelections({ ...selections, [category]: null })} />
            Waive {category}
          </label>
          {plans.filter((p) => p.category === category).map((plan) => {
            const check = eligById[plan.id];
            const disabled = check ? !check.eligible : false;
            return (
              <label key={plan.id} aria-disabled={disabled}>
                <input type="radio" name={category} value={plan.id} disabled={disabled}
                  checked={selections[category] === plan.id}
                  onChange={() => setSelections({ ...selections, [category]: plan.id })} />
                {plan.name} — {money(plan.monthlyEmployee)}/mo
                <small>{plan.summary} Deductible ${plan.deductible}.</small>
                {disabled && <small>Not available: {check.reasons.join(" ")}</small>}
              </label>
            );
          })}
        </fieldset>
      ))}

      <label>
        <input type="checkbox" checked={employee.consent}
          onChange={(e) => setEmployee({ ...employee, consent: e.target.checked })} />
        I understand this is a sample enrollment with fictional data.
      </label>

      {errors.length > 0 && (
        <div role="alert">
          <h2>Please fix:</h2>
          <ul>{errors.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}

      <section aria-live="polite" aria-label="Cost summary">
        <h2>Summary</h2>
        {summary && summary.lines.length > 0 ? (
          <p>
            <strong>{money(summary.monthlyTotal)}/month</strong> ·{" "}
            {money(summary.perPaycheck)} per paycheck ({summary.payFrequency.toLowerCase()}) ·{" "}
            {money(summary.annualTotal)}/year
          </p>
        ) : (
          <p>No benefits selected yet.</p>
        )}
      </section>

      <button type="submit">Submit sample enrollment</button>
      <p aria-live="polite">{result}</p>
    </form>
  );
}
