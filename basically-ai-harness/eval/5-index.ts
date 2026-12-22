import { dataset } from "./1-dataset.js";
import { scoreContains } from "./3-scorers.js";
import { runEval } from "./4-runner.js";
import type { EvalRun } from "./4-runner.js";

const MODELS = ["gemini-3.8-flash"];

function printRun(run: EvalRun): void {
  console.log(`\n=== ${run.model} ===\n`);

  console.table(
    run.results.map((r) => ({
      id: r.id,
      passed: r.passed ? "✓" : "✗",
      felForTrap: r.felForTrap ? "🪤" : "",
      expected: r.expected,
      actual: r.actual,
      latencyMs: r.latencyMs,
    }))
  );
}

function printComparison(runs: EvalRun[]): void {
  console.log("\n=== COMPARISON ===\n");

  console.table(
    runs.map((run) => ({
      model: run.model,
      passed: `${run.passed} / ${run.total}`,
      traps: run.results.filter((r) => r.felForTrap).length,
      avgScore: run.avgScore.toFixed(2),
      avgLatencyMs: run.avgLatencyMs.toFixed(0),
    }))
  );
}

const runs = await Promise.all(
  MODELS.map((model) => runEval(dataset, model, scoreContains))
);

for (const run of runs) printRun(run);

printComparison(runs);