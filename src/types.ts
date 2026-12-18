export type Category = "medical" | "dental" | "vision" | "life";
export type EmploymentType = "Full-time" | "Part-time" | "Contract";
export type PayFrequency = "Monthly" | "Semi-monthly" | "Bi-weekly" | "Weekly";

export interface Plan {
  id: string;
  category: Category;
  name: string;
  monthlyEmployee: number;
  monthlyPerDependent: number;
  deductible: number;
  employerShare: number;
  minHoursPerWeek: number;
  minTenureMonths: number;
  summary: string;
}

export interface EmployeeInput {
  employeeName: string;
  email: string;
  employmentType: EmploymentType;
  hoursPerWeek: number;
  tenureMonths: number;
  dependents: number;
  payFrequency: PayFrequency;
  consent: boolean;
}

export type Selections = Record<Category, string | null>;

export interface PlanEligibility {
  planId: string;
  category: Category;
  eligible: boolean;
  reasons: string[];
}

export interface SummaryLine {
  category: Category;
  planId: string;
  planName: string;
  monthlyEmployee: number;
  monthlyDependents: number;
  monthlyTotal: number;
  employerMonthly: number;
  deductible: number;
}

export interface EnrollmentSummary {
  lines: SummaryLine[];
  dependents: number;
  monthlyTotal: number;
  annualTotal: number;
  perPaycheck: number;
  payFrequency: PayFrequency;
  employerMonthlyTotal: number;
}
