import { EnrollmentPortal } from "./components/EnrollmentPortal";

export default function App() {
  return (
    <main>
      <p>Sample project · fictional data only</p>
      <h1>Benefits Enrollment Portal</h1>
      <p>
        Choose sample medical, dental, vision, and life plans. Eligibility
        rules explain why a plan is unavailable, and the cost summary updates
        as you choose.
      </p>
      <EnrollmentPortal />
    </main>
  );
}
