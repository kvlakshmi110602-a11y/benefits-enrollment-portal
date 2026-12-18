// Zero-dependency Node.js REST API + static demo server.
const http = require("http");
const fs = require("fs");
const path = require("path");
const {
  PLANS, CATEGORIES, EMPLOYMENT_TYPES, PAY_FREQUENCIES, sampleEnrollments,
  evaluateEligibility, calculateSummary, submitEnrollment,
} = require("../lib/benefits");

const PORT = process.env.PORT || 3004;

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readJson(req, res, handler) {
  let body = "";
  req.on("data", (chunk) => { body += chunk; if (body.length > 10000) req.destroy(); });
  req.on("end", () => {
    let data;
    try { data = JSON.parse(body || "{}"); } catch { return sendJson(res, 400, { error: "Invalid JSON." }); }
    handler(data);
  });
}

const server = http.createServer((req, res) => {
  if (req.url === "/" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/html" });
    return res.end(fs.readFileSync(path.join(__dirname, "..", "public", "index.html")));
  }
  if (req.url === "/api/health") return sendJson(res, 200, { status: "ok", sampleDataOnly: true });
  if (req.url === "/api/plans" && req.method === "GET")
    return sendJson(res, 200, { plans: PLANS, categories: CATEGORIES, employmentTypes: EMPLOYMENT_TYPES, payFrequencies: Object.keys(PAY_FREQUENCIES), sampleDataOnly: true });
  if (req.url === "/api/enrollments" && req.method === "GET")
    return sendJson(res, 200, { enrollments: sampleEnrollments, sampleDataOnly: true });

  if (req.url === "/api/eligibility" && req.method === "POST")
    return readJson(req, res, (data) => sendJson(res, 200, evaluateEligibility(data)));
  if (req.url === "/api/summary" && req.method === "POST")
    return readJson(req, res, (data) => sendJson(res, 200, calculateSummary(data.selections, data.dependents, data.payFrequency)));
  if (req.url === "/api/enrollments" && req.method === "POST")
    return readJson(req, res, (data) => {
      const result = submitEnrollment(data);
      sendJson(res, result.ok ? 201 : 422, result);
    });

  sendJson(res, 404, { error: "Not found." });
});

if (require.main === module) server.listen(PORT, () => console.log(`Benefits Enrollment Portal at http://localhost:${PORT}`));
module.exports = server;
