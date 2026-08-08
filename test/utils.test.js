const test = require("node:test");
const assert = require("node:assert/strict");
const sanitizeHtml = require("../src/utils/sanitizeHtml");
const slugify = require("../src/utils/slugify");
const { sendError, sendSuccess } = require("../src/utils/sendResponse");

const response = () => ({
  locals: { requestId: "test-request" },
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; }
});

test("HTML sanitizer preserves editor markup and removes active content", () => {
  const clean = sanitizeHtml('<h2 id="safe">Hi</h2><script>alert(1)</script><a href="javascript:alert(1)" onclick="x()">bad</a><img src="https://cdn.test/a.png" onerror="x()" alt="A">');
  assert.match(clean, /<h2 id="safe">Hi<\/h2>/);
  assert.doesNotMatch(clean, /script|javascript:|onclick|onerror/);
  assert.match(clean, /src="https:\/\/cdn\.test\/a\.png"/);
});

test("slugify creates normalized path-safe values", () => {
  assert.equal(slugify("  Solidity & Security 101! "), "solidity-security-101");
});

test("error envelope includes stable code and request ID", () => {
  const res = response();
  sendError(res, "Missing", 404);
  assert.deepEqual(res.body, { success: false, message: "Missing", code: "NOT_FOUND", errors: [], requestId: "test-request" });
});

test("list success envelope accepts pagination", () => {
  const res = response();
  sendSuccess(res, [], 200, { pagination: { page: 1, limit: 20, total: 0, pages: 0 } });
  assert.equal(res.body.success, true);
  assert.equal(res.body.pagination.pages, 0);
});
