# Benefits Enrollment Portal

An accessible, full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer) that models an employee benefits-enrollment flow — plan selection, eligibility rules, and a live cost summary — with **fictional sample data only**. No real employee, customer, employer, or proprietary data.

![Architecture diagram](docs/architecture.svg)

## Features
- Plan selection across four categories — medical, dental, vision, life — each with a "waive" option, monthly employee premium, per-dependent cost, deductible, and a plain-language summary
- Eligibility rules evaluated **per plan**: employment type (contract workers are ineligible in this sample), hours/week, and tenure months. Ineligible plans stay visible, disabled, with the reason in text — never silently hidden or color-only
- Live cost summary: monthly total, annual total, per-paycheck amount for monthly / semi-monthly / bi-weekly / weekly pay, and the sample employer's monthly contribution
- Server-side re-validation on submit — the API never trusts the client: valid email, dependents 0–10, at least one benefit selected, every selected plan eligible, explicit consent
- Accessible forms (WCAG): `fieldset`/`legend` radio groups, every field labelled, `role="alert"` error summary that receives focus, live-region summary and result, visible focus
- REST API with JSON validation and a payload-size guard; submitted sample enrollments get `ENR-####` IDs
- Shared enrollment logic (`lib/benefits.js`) used by the API and covered by tests

## Tech stack
React.js, TypeScript, JavaScript (ES6+), HTML5, CSS3, Node.js (built-in `http` REST API), REST APIs, WCAG accessibility. Tests use Node's built-in test runner; the same logic is structured for Jest / React Testing Library in a larger app.

## Architecture / flowchart
```mermaid
flowchart LR
  A[React + TypeScript portal<br/>plan radio groups · live summary] -->|POST /api/eligibility| B[Node.js REST API]
  B --> C[Benefits logic<br/>eligibility + cost math]
  A -->|POST /api/summary| B
  A -->|POST /api/enrollments| B
  C --> D[(Fictional sample<br/>enrollments)]
  C --> E[Automated tests]
  C -->|field errors or ENR id| A
```

## Run it (zero install)
```bash
node server/server.js
# open http://localhost:3004
```
The Node server serves a demo page (`public/index.html`) plus the API, so it runs with no dependencies. The React/TypeScript source for the same portal lives in `src/` (`App.tsx`, `components/EnrollmentPortal.tsx`, `types.ts`).

Try it: switch employment type to Part-time with 24 hours/week and watch the medical plans disable with reasons; add dependents and change pay frequency to see the summary update; then submit with consent to get a sample `ENR-####` ID.

## API
- `GET /api/plans` — sample plans, categories, employment types, pay frequencies
- `POST /api/eligibility` — `{ employmentType, hoursPerWeek, tenureMonths }` → per-plan eligibility with reasons
- `POST /api/summary` — `{ selections, dependents, payFrequency }` → line items, monthly/annual/per-paycheck totals
- `POST /api/enrollments` — full enrollment → `201 { ok, enrollment, summary }` or `422 { ok: false, errors }`
- `GET /api/enrollments` — fictional sample enrollments
- `GET /api/health` — `{ status: "ok", sampleDataOnly: true }`

## Tests
```bash
npm test   # node --test tests/benefits.test.js
```
Covers full/part-time/contract eligibility, tenure gates, dependent cost and per-paycheck math, waived categories, pay-frequency fallback, valid submission, ineligible-plan rejection, and empty/invalid submissions.

## What this demonstrates
Rules-driven UI state in React with TypeScript types (eligibility driving disabled states with explanations), client + server validation from one shared rule set, money math with rounding at the edges, REST API design with proper status codes, and accessible form patterns — the core patterns behind enterprise finance/insurance enrollment portals.
