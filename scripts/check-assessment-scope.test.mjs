import assert from "node:assert/strict";
import test from "node:test";
import { checkAssessmentScope } from "./check-assessment-scope.mjs";

const pendingDecision = `---
decision_id: D-00
status: PENDING
approved_value: pending
approved_by: pending
approved_on: pending
---
`;

const includedDecision = `---
decision_id: D-00
status: APPROVED
approved_value: include
approved_by: Project Owner
approved_on: 2026-12-28
---
`;

const excludedDecision = `---
decision_id: D-00
status: APPROVED
approved_value: exclude
approved_by: Project Owner
approved_on: 2026-12-28
---
`;

test("US-039-AC2: flag off passes while D-00 is pending", () => {
  assert.match(
    checkAssessmentScope({ enabled: "false", decisionRecord: pendingDecision }),
    /disabled/,
  );
});

test("US-039-AC2: flag on fails while D-00 is pending", () => {
  assert.throws(
    () =>
      checkAssessmentScope({
        enabled: "true",
        decisionRecord: pendingDecision,
      }),
    /not a signed APPROVED decision/,
  );
});

test("flag on passes only for a signed include decision", () => {
  assert.match(
    checkAssessmentScope({ enabled: "true", decisionRecord: includedDecision }),
    /matches the signed D-00/,
  );
});

test("flag on fails for a signed exclude decision", () => {
  assert.throws(
    () =>
      checkAssessmentScope({
        enabled: "true",
        decisionRecord: excludedDecision,
      }),
    /not a signed APPROVED decision/,
  );
});

test("invalid flag values fail closed", () => {
  assert.throws(
    () =>
      checkAssessmentScope({ enabled: "yes", decisionRecord: pendingDecision }),
    /must be exactly 'true' or 'false'/,
  );
});

test("approval status without signer and date does not enable assessments", () => {
  const unsignedDecision = includedDecision
    .replace("approved_by: Project Owner", "approved_by: pending")
    .replace("approved_on: 2026-12-28", "approved_on: pending");
  assert.throws(
    () =>
      checkAssessmentScope({
        enabled: "true",
        decisionRecord: unsignedDecision,
      }),
    /not a signed APPROVED decision/,
  );
});
