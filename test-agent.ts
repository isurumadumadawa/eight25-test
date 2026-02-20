import type { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent, tool } from "langchain";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import * as z from "zod";

const execFileAsync = promisify(execFile);

export const runGeneratedTests = tool(
  async ({ testFile }) => {
    if (!testFile.startsWith("generated/") || !testFile.endsWith(".test.js")) {
      throw new Error("Only generated/*.test.js paths are allowed.");
    }

    try {
      const { stdout, stderr } = await execFileAsync("node", ["--test", testFile], {
        cwd: process.cwd(),
      });

      return JSON.stringify({
        ok: true,
        command: `node --test ${testFile}`,
        stdout,
        stderr,
      });
    } catch (error: any) {
      return JSON.stringify({
        ok: false,
        command: `node --test ${testFile}`,
        stdout: error?.stdout ?? "",
        stderr: error?.stderr ?? "",
        message: error?.message ?? "Unknown test execution error",
      });
    }
  },
  {
    name: "run_generated_tests",
    description: "Run Node test runner for a generated JavaScript test file and return the result.",
    schema: z.object({
      testFile: z
        .string()
        .default("generated/legacy-refactored.test.js")
        .describe("Relative path to generated test file, e.g. generated/legacy-refactored.test.js"),
    }),
  }
);

export async function runTestsWithAgent(model: ChatGoogleGenerativeAI, testFile: string) {
  const testAgent = createAgent({
    model,
    tools: [runGeneratedTests],
  });

  const testRun = await testAgent.invoke({
    messages: [
      {
        role: "user",
        content: `Use the run_generated_tests tool once with ${testFile} and report whether tests passed.`,
      },
    ],
  });

  return testRun.messages.at(-1)?.content;
}
