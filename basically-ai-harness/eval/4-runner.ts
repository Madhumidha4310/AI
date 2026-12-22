
import type { TestCase } from "./1-dataset.js";
import type { ScorerFn } from "./3-scorers.js";
import { callModel } from "./2-model.js";

export type RunResult = {
  id: string;
  expected: string;
  actual: string;
  trap: string | undefined;
  felForTrap: boolean;
  score: number;
  passed: boolean;
  latencyMs: number;
};

export type EvalRun = {
  model: string;
  results: RunResult[];
  passed: number;
  total: number;
  avgScore: number;
  avgLatencyMs: number;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isRateLimitError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 429
  );
}

export async function runEval(
  cases: TestCase[],
  model: string,
  scorer: ScorerFn
): Promise<EvalRun> {
  const results: RunResult[] = [];

  for (const testCase of cases) {
    const start = Date.now();

    let actual: string;

    try {
      actual = await callModel(model, testCase.input);
    } catch (error) {
      if (isRateLimitError(error)) {
        console.error(
          "\nGemini rate limit reached. Stopping evaluation."
        );
        console.error(
          "Please wait until your quota resets before trying again."
        );
        console.error("Error:", getErrorMessage(error));

        break;
      }

      throw error;
    }

    const latencyMs = Date.now() - start;
    const score = scorer(actual, testCase.expected);

    const felForTrap =
      testCase.trap !== undefined &&
      actual.toLowerCase().includes(testCase.trap.toLowerCase());

    results.push({
      id: testCase.id,
      expected: testCase.expected,
      actual,
      trap: testCase.trap,
      felForTrap,
      score,
      passed: score >= 1,
      latencyMs,
    });

    console.log(
      `Completed ${results.length}/${cases.length}: ${testCase.id}`
    );

    // Small delay between requests to reduce RPM pressure.
    if (results.length < cases.length) {
      await new Promise((resolve) => setTimeout(resolve, 15000));
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const total = results.length;

  const avgScore =
    total > 0
      ? results.reduce((sum, r) => sum + r.score, 0) / total
      : 0;

  const avgLatencyMs =
    total > 0
      ? results.reduce((sum, r) => sum + r.latencyMs, 0) / total
      : 0;

  return {
    model,
    results,
    passed,
    total,
    avgScore,
    avgLatencyMs,
  };
}
