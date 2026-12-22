
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { client } from "./2-model.js";
import type { ToolRegistry } from "./1-tools.js";
import { validateTool } from "./4-guardrails.js";

const MAX_CONTEXT_MESSAGES = 20;
const MAX_ITERATIONS = 15;
const MAX_RETRIES = 3;

export type ToolEvent = {
  tool: string;
  args: Record<string, unknown>;
  result: string;
};

export type LoopIteration = {
  index: number;
  outcome: "tool_calls" | "answer";
  toolEvents: ToolEvent[];
  contextSize: number;
};

export type LoopResult = {
  answer: string;
  iterations: number;
  trace: LoopIteration[];
  stoppedBy: "model" | "guardrail" | "success";
};

// Trim old conversation messages while preserving tool-call relationships
function trimContext(messages: ChatCompletionMessageParam[]): void {
  if (messages.length <= MAX_CONTEXT_MESSAGES) return;

  let start = messages.length - (MAX_CONTEXT_MESSAGES - 1);

  while (start < messages.length) {
    const current = messages[start];
    const previous = messages[start - 1];

    const currentIsTool = current?.role === "tool";

    const previousHasToolCalls =
      previous?.role === "assistant" &&
      "tool_calls" in previous &&
      Array.isArray(previous.tool_calls) &&
      previous.tool_calls.length > 0;

    if (!currentIsTool && !previousHasToolCalls) break;

    start++;
  }

  if (start > 1) {
    messages.splice(1, start - 1);
  }
}

// Get a readable error message
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

// Check whether the API returned a rate-limit error
function isRateLimitError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  return "status" in error && error.status === 429;
}

// Main AI agent loop
export async function runLoop(
  model: string,
  messages: ChatCompletionMessageParam[],
  tools: ToolRegistry,
): Promise<LoopResult> {
  const trace: LoopIteration[] = [];
  let toolCallCount = 0;

  while (true) {
    const iterationIndex = trace.length + 1;

    // Maximum iteration guardrail
    if (iterationIndex > MAX_ITERATIONS) {
      return {
        answer: "Guardrail blocked: Maximum iteration limit reached.",
        iterations: trace.length,
        trace,
        stoppedBy: "guardrail",
      };
    }

    console.log(`[iter ${iterationIndex}] calling model...`);

    // Model API request with retry handling
    let response;

    let retryCount = 0;

    while (retryCount < MAX_RETRIES) {
      try {
        response = await client.chat.completions.create({
          model,
          messages,
          tools: tools.definitions,
        });

        break;
      } catch (error) {
        const message = getErrorMessage(error);

        // Stop immediately if Gemini quota or rate limit is reached
        if (isRateLimitError(error)) {
          console.error("Gemini API rate limit reached.");
          console.error("Please wait for your quota to reset.");
          console.error("Error:", message);

          return {
            answer:
              "Gemini API rate limit reached. Please wait until your quota resets before trying again.",
            iterations: trace.length,
            trace,
            stoppedBy: "guardrail",
          };
        }

        retryCount++;

        console.error(
          `Model API error (attempt ${retryCount}/${MAX_RETRIES}):`,
          message
        );

        // Stop after maximum retry attempts
        if (retryCount >= MAX_RETRIES) {
          return {
            answer: `Model API failed after ${MAX_RETRIES} attempts: ${message}`,
            iterations: trace.length,
            trace,
            stoppedBy: "guardrail",
          };
        }

        // Wait before retrying: 1 second, then 2 seconds
        const delay = 1000 * Math.pow(2, retryCount - 1);

        console.log(`Retrying in ${delay / 1000} seconds...`);

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    // Check whether a response was received
    if (!response) {
      return {
        answer: "Model API failed: No response received.",
        iterations: trace.length,
        trace,
        stoppedBy: "guardrail",
      };
    }

    const choice = response.choices[0];

    // Handle empty model responses
    if (!choice) {
      return {
        answer: "Error: Model returned no choices.",
        iterations: trace.length,
        trace,
        stoppedBy: "guardrail",
      };
    }

    const contextSize = messages.length;

    console.log(`Model response: ${choice.finish_reason}`);

    messages.push(choice.message as ChatCompletionMessageParam);

    // Handle final answer
    if (choice.finish_reason === "stop") {
      const answer = choice.message.content?.trim();

      if (!answer) {
        return {
          answer: "Error: Model returned an empty answer.",
          iterations: trace.length,
          trace,
          stoppedBy: "guardrail",
        };
      }

      trace.push({
        index: iterationIndex,
        outcome: "answer",
        toolEvents: [],
        contextSize,
      });

      return {
        answer,
        iterations: trace.length,
        trace,
        stoppedBy: "model",
      };
    }

    // Handle tool calls
    if (choice.finish_reason === "tool_calls") {
      const toolEvents: ToolEvent[] = [];
      const toolCalls = choice.message.tool_calls ?? [];

      if (toolCalls.length === 0) {
        return {
          answer: "Error: Model requested tools but provided no tool calls.",
          iterations: trace.length,
          trace,
          stoppedBy: "guardrail",
        };
      }

      for (const call of toolCalls) {
        const name = call.function.name;

        // Check whether the requested tool exists
        const tool = tools.byName.get(name);

        if (!tool) {
          const result = `Error: Tool "${name}" was not found.`;

          console.error(result);

          toolEvents.push({
            tool: name,
            args: {},
            result,
          });

          trace.push({
            index: iterationIndex,
            outcome: "tool_calls",
            toolEvents,
            contextSize,
          });

          return {
            answer: result,
            iterations: trace.length,
            trace,
            stoppedBy: "guardrail",
          };
        }

        // Validate tool arguments
        let args: Record<string, unknown>;

        try {
          const parsed: unknown = JSON.parse(call.function.arguments);

          if (
            typeof parsed !== "object" ||
            parsed === null ||
            Array.isArray(parsed)
          ) {
            throw new Error("Tool arguments must be a JSON object.");
          }

          args = parsed as Record<string, unknown>;
        } catch (error) {
          const message = getErrorMessage(error);
          const result = `Invalid tool arguments: ${message}`;

          console.error(result);

          toolEvents.push({
            tool: name,
            args: {},
            result,
          });

          trace.push({
            index: iterationIndex,
            outcome: "tool_calls",
            toolEvents,
            contextSize,
          });

          return {
            answer: result,
            iterations: trace.length,
            trace,
            stoppedBy: "guardrail",
          };
        }

        // Apply guardrails
        const guardrailError = validateTool(name, toolCallCount);

        if (guardrailError) {
          console.log(`BLOCKED: ${guardrailError}`);

          toolEvents.push({
            tool: name,
            args,
            result: guardrailError,
          });

          trace.push({
            index: iterationIndex,
            outcome: "tool_calls",
            toolEvents,
            contextSize,
          });

          return {
            answer: guardrailError,
            iterations: trace.length,
            trace,
            stoppedBy: "guardrail",
          };
        }

        console.log(`→ Executing ${name}(${JSON.stringify(args)})`);

        let result: string;

        // Count every tool execution attempt, including failures
        toolCallCount++;

        // Handle tool execution errors
        try {
          result = await tool.execute(args);

          console.log("Tool execution successful.");
        } catch (error) {
          result = `Tool execution error: ${getErrorMessage(error)}`;

          console.error(result);
        }

        toolEvents.push({
          tool: name,
          args,
          result,
        });

        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: result,
        });
      }

      trace.push({
        index: iterationIndex,
        outcome: "tool_calls",
        toolEvents,
        contextSize,
      });

      trimContext(messages);

      continue;
    }

    // Handle unexpected finish reasons
    return {
      answer: `Unexpected model response: ${choice.finish_reason}`,
      iterations: trace.length,
      trace,
      stoppedBy: "guardrail",
    };
  }
}
