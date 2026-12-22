
// Maximum number of tool calls allowed in one run
export const MAX_TOOL_CALLS = 10;

// Tools that the agent is allowed to execute
const ALLOWED_TOOLS = [
  "browser_navigate",
  "browser_url",
  "browser_get_text",
  "browser_fill",
  "browser_click",
  "browser_get_stories",
  "browser_has_class",
];

// Check whether a tool is allowed
export function isToolAllowed(toolName: string): boolean {
  return ALLOWED_TOOLS.includes(toolName);
}

// Check whether the agent has reached its tool-call limit
export function isToolLimitReached(toolCallCount: number): boolean {
  return (
    !Number.isInteger(toolCallCount) ||
    toolCallCount < 0 ||
    toolCallCount >= MAX_TOOL_CALLS
  );
}

// Validate a tool before execution
export function validateTool(
  toolName: string,
  toolCallCount: number
): string | null {
  if (!Number.isInteger(toolCallCount) || toolCallCount < 0) {
    return "Guardrail blocked: Invalid tool-call count.";
  }

  if (isToolLimitReached(toolCallCount)) {
    return "Guardrail blocked: Maximum tool-call limit reached.";
  }

  if (!isToolAllowed(toolName)) {
    return `Guardrail blocked: Tool "${toolName}" is not allowed.`;
  }

  return null;
}
