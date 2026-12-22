
import { runHarness } from "./6-harness.js";

// Model selection
const MODEL = "gemini-3.8-flash";

// Agent task
const TASK = `
Visit https://news.ycombinator.com.

Read the top stories and report:
1. The title of the highest-ranked story.
2. Its story ID.
3. Whether it has already been voted on.

Do not click, upvote, or modify anything.
`.trim();

// Start the AI Agent Harness
async function main(): Promise<void> {
  try {
    console.log("Starting AI Agent Harness...\n");

    const result = await runHarness({
      model: MODEL,
      task: TASK,
    });

    console.log("\nFinal Answer:");
    console.log(result.answer);

  } catch (error) {
    console.error("\nAgent execution failed:");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(String(error));
    }

    process.exitCode = 1;
  }
}

// Execute the application
main();
