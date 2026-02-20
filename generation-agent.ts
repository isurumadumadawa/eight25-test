import type { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import * as z from "zod";

export const outputSchema = z.object({
  refactoredCode: z
    .string()
    .describe("Complete refactored JavaScript module code only"),
  unitTests: z
    .string()
    .describe("Complete JavaScript unit test file code only"),
  summary: z
    .string()
    .describe("Short summary of the refactor decisions and test strategy"),
});

export type GenerationResult = z.infer<typeof outputSchema>;

export function buildPrompt(legacyFunction: string) {
  return `You are a senior JavaScript engineer.

Task:
1) Refactor the given legacy JavaScript code for readability and maintainability.
2) Generate a suite of unit tests for the refactored code.

Requirements for refactor:
- Keep the same behavior/output as original.
- Use modern JavaScript style (const/let, clear naming, safe guards).
- Handle missing or invalid input defensively without changing intended outcomes.
- Keep the public API compatible with the original code.
- Export using ESM (named export or default export).
- The refactored filename target is legacy-refactored.js.

Requirements for tests:
- Use Node's built-in test runner syntax: describe/it from node:test and assert from node:assert/strict.
- Include happy-path tests and at least 3 edge-case tests inferred from the function's behavior.
- Edge cases should be meaningful for the given function's inputs/outputs.
- Use ESM imports and import from ./legacy-refactored.js.
- Keep tests deterministic and self-contained.

Response format rules:
- Return ONLY valid JSON matching this shape:
  {
    "refactoredCode": "...",
    "unitTests": "...",
    "summary": "..."
  }
- In refactoredCode and unitTests, include plain code strings only.
- Do not wrap code in markdown fences.

Legacy code to refactor:
${legacyFunction}
`;
}

export function validateResult(payload: GenerationResult) {
  const refactored = payload.refactoredCode;
  const tests = payload.unitTests;

  if (!refactored.trim() || !tests.trim()) {
    throw new Error("AI output is incomplete. Refactored code or tests are empty.");
  }

  if (refactored.includes("```") || tests.includes("```")) {
    throw new Error("Output must be plain code without markdown fences.");
  }

  if (!refactored.includes("export")) {
    throw new Error("Refactored code must use ESM export.");
  }

  const normalizedTests = tests.toLowerCase();
  if (
    !normalizedTests.includes("from 'node:test'") &&
    !normalizedTests.includes('from "node:test"')
  ) {
    throw new Error("Unit tests must use node:test.");
  }

  if (
    !normalizedTests.includes("from 'node:assert/strict'") &&
    !normalizedTests.includes('from "node:assert/strict"')
  ) {
    throw new Error("Unit tests must use node:assert/strict.");
  }

  if (
    !normalizedTests.includes("./legacy-refactored.js") &&
    !normalizedTests.includes("./legacy-refactored")
  ) {
    throw new Error("Unit tests must import from ./legacy-refactored.js.");
  }

  const testCaseCount = (tests.match(/\b(it|test)\s*\(/g) || []).length;
  if (testCaseCount < 4) {
    throw new Error("Unit tests must include at least 4 test cases (happy path + edge cases).");
  }
}

export async function generateRefactorAndTests(
  model: ChatGoogleGenerativeAI,
  legacyFunction: string
): Promise<GenerationResult> {
  const structuredModel = model.withStructuredOutput(outputSchema);
  const prompt = buildPrompt(legacyFunction);
  const result = await structuredModel.invoke(prompt);
  validateResult(result);
  return result;
}
