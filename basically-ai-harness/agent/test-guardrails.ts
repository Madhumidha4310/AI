import {
  MAX_TOOL_CALLS,
  isToolAllowed,
  isToolLimitReached,
  validateTool,
} from "./4-guardrails.js";

console.log("Maximum tool calls:", MAX_TOOL_CALLS);

console.log("Allowed tool:", isToolAllowed("browser_navigate"));

console.log("Unauthorized tool:", isToolAllowed("delete_database"));

console.log("Tool limit reached:", isToolLimitReached(10));

console.log("Valid tool check:", validateTool("browser_navigate", 0));

console.log("Unauthorized tool check:", validateTool("delete_database", 0));

console.log("Tool limit check:", validateTool("browser_navigate", 10));
