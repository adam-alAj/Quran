import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const decisionPath = new URL(
  "../docs/decisions/ADR-000-assessment-scope.md",
  import.meta.url,
);

function parseDecisionRecord(record) {
  const frontmatter = record.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!frontmatter) {
    throw new Error("Assessment decision record has no YAML frontmatter.");
  }

  const fields = Object.fromEntries(
    frontmatter[1]
      .split(/\r?\n/)
      .map((line) => line.match(/^([a-z_]+):\s*(.*?)\s*$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.replace(/^['"]|['"]$/g, "")]),
  );

  for (const key of [
    "decision_id",
    "status",
    "approved_value",
    "approved_by",
    "approved_on",
  ]) {
    if (!fields[key]) {
      throw new Error(`Assessment decision record is missing '${key}'.`);
    }
  }
  if (fields.decision_id !== "D-00") {
    throw new Error("Assessment decision record must identify D-00.");
  }
  return fields;
}

export function checkAssessmentScope({
  enabled = process.env.QRL_ASSESSMENTS_ENABLED ?? "false",
  decisionRecord = readFileSync(decisionPath, "utf8"),
} = {}) {
  const flag = String(enabled).trim().toLowerCase();
  if (flag !== "true" && flag !== "false") {
    throw new Error(
      "QRL_ASSESSMENTS_ENABLED must be exactly 'true' or 'false'.",
    );
  }

  const decision = parseDecisionRecord(decisionRecord);
  if (flag === "false") {
    return "Assessment features are disabled; assessment is not a release condition.";
  }

  const signer = decision.approved_by.trim();
  const approvalDate = decision.approved_on.trim();
  const parsedDate = new Date(`${approvalDate}T00:00:00.000Z`);
  const hasSignature =
    signer.length > 0 &&
    !/^pending|null$/i.test(signer) &&
    /^\d{4}-\d{2}-\d{2}$/.test(approvalDate) &&
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === approvalDate;
  if (
    decision.status.toUpperCase() !== "APPROVED" ||
    decision.approved_value.toLowerCase() !== "include" ||
    !hasSignature
  ) {
    throw new Error(
      "Assessment features are enabled, but D-00 is not a signed APPROVED decision with value 'include'.",
    );
  }
  return "Assessment feature flag matches the signed D-00 decision.";
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    process.stdout.write(`${checkAssessmentScope()}\n`);
  } catch (error) {
    process.stderr.write(
      `${error instanceof Error ? error.message : "Assessment scope check failed."}\n`,
    );
    process.exitCode = 1;
  }
}
