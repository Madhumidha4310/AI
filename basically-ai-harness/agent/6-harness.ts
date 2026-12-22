
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

import { createTools } from "./1-tools.js";
import { createContext } from "./3-context.js";
import { runLoop } from "./5-loop.js";
import { BrowserSession } from "./browser.js";

export type HarnessConfig = {
  model: string;
  task: string;
};

export async function runHarness(config: HarnessConfig) {
  // Create browser session
  const session = new BrowserSession();

  console.log("Starting AI Agent Harness...");
  console.log(`Model: ${config.model}`);
  console.log(`Task: ${config.task}\n`);

  try {
    // Open browser
    await session.open();
    console.log("Browser session opened.");

    // Create browser tools
    const tools = createTools(session);

    // Create conversation context
    const messages: ChatCompletionMessageParam[] =
      createContext(config.task);

    // Run the agent loop
    const result = await runLoop(
      config.model,
      messages,
      tools
    );

    console.log("\nAgent execution completed.");
    console.log(`Stopped by: ${result.stoppedBy}`);
    console.log(`Iterations: ${result.iterations}`);

    return result;

  } catch (error) {
    console.error("Harness error:", error);
    throw error;

  } finally {
    // Always attempt to close browser
    try {
      await session.close();
      console.log("Browser session closed.");
    } catch (closeError) {
      console.error("Browser cleanup error:", closeError);
    }
  }
}
