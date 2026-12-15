import test from "node:test";
import assert from "node:assert/strict";
import { validateContactSubmission } from "../lib/content/contact-validation.mjs";

test("normalizes valid contact submissions", () => {
  assert.deepEqual(
    validateContactSubmission({
      name: "  Alex Example ",
      email: "  ALEX@EXAMPLE.COM ",
      message: "  Hello there. ",
      website: "",
    }),
    {
      name: "Alex Example",
      email: "alex@example.com",
      message: "Hello there.",
      website: "",
    },
  );
});

test("rejects malformed, empty, and oversized submissions", () => {
  assert.equal(validateContactSubmission(null), null);
  assert.equal(validateContactSubmission({ name: "Alex", email: "not-an-email", message: "Hello" }), null);
  assert.equal(validateContactSubmission({ name: " ", email: "alex@example.com", message: "Hello" }), null);
  assert.equal(
    validateContactSubmission({
      name: "Alex",
      email: "alex@example.com",
      message: "x".repeat(5001),
    }),
    null,
  );
});

test("rejects control characters in names and messages", () => {
  assert.equal(
    validateContactSubmission({ name: "Alex\nExample", email: "alex@example.com", message: "Hello" }),
    null,
  );
  assert.equal(
    validateContactSubmission({ name: "Alex", email: "alex@example.com", message: "Hello\u0000" }),
    null,
  );
});