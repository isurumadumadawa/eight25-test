import { writeFile, mkdir } from "node:fs/promises";
import { generateRefactorAndTests } from "./generation-agent";
import { createGeminiModel } from "./model";
import { runTestsWithAgent } from "./test-agent";

const legacyFunction = `
function countByRole(users) {
  const result = {};
  for (let i = 0; i < users.length; i++) {
    const role = users[i].role || 'unknown';
    if (result[role]) {
      result[role]++;
    } else {
      result[role] = 1;
    }
  }
  return result;
}
module.exports = { countByRole };
`.trim();

const model = createGeminiModel();
const result = await generateRefactorAndTests(model, legacyFunction);

const outputDir = "./generated";
await mkdir(outputDir, { recursive: true });
await writeFile(`${outputDir}/legacy-refactored.js`, result.refactoredCode, "utf8");
await writeFile(`${outputDir}/legacy-refactored.test.js`, result.unitTests, "utf8");

const testRun = await runTestsWithAgent(model, "generated/legacy-refactored.test.js");

console.log("AI output generated and integrated successfully.");
console.log("- Refactored code: generated/legacy-refactored.js");
console.log("- Unit tests: generated/legacy-refactored.test.js");
console.log("- Summary:", result.summary);
console.log("- Tool-based test run:", testRun);