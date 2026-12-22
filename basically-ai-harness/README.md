# Mini AI Harness

A minimal TypeScript implementation of two types of AI harness: an **Evaluation Harness** and an **Agent Harness**.

This project demonstrates how AI models can be evaluated against known answers and equipped with tools, browser access, context management, and guardrails to perform real-world tasks.

## Project Overview

An AI harness is the infrastructure surrounding an AI model that manages its tools, context, inputs, outputs, execution environment, and safety restrictions.

An AI harness allows a model to do more than generate text. It enables the model to interact with external environments, execute tools, process results, and complete tasks through an iterative loop.

The main components include:

- Tool interfaces and execution.
- Context and conversation management.
- Guardrails and execution limits.
- Error handling and retry mechanisms.
- Evaluation and result tracking.
- Browser automation.

## Project Objectives

1. Understand the difference between evaluation harnesses and agent harnesses.
2. Integrate Google Gemini API with a TypeScript application.
3. Develop browser automation using Playwright.
4. Implement tool calling and execution.
5. Manage conversation context.
6. Implement safety guardrails and error handling.
7. Evaluate model responses against predefined test cases.

## Technologies Used

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| TypeScript | Application development |
| Google Gemini API | AI model integration |
| OpenAI SDK | Gemini API compatibility |
| Playwright | Browser automation |
| Chromium | Browser environment |
| dotenv | Environment variable management |
| TSX | Running TypeScript files |

## Two Types of AI Harness

This project contains two implementations.

### 1. Evaluation Harness

The evaluation harness measures an AI model's response quality using predefined questions and expected answers.

**Workflow:**

Dataset → Model → Scorer → Results → Summary

Main features:

- Predefined test cases.
- Model response generation.
- Exact-match and keyword-based scoring.
- Pass/fail evaluation.
- Average score and response latency.
- Detection of predefined trap answers.
- Graceful handling of API rate limits.

Run the evaluation:

```bash
npm run eval
```

### 2. Agent Harness

The agent harness enables an AI model to interact with a browser using registered tools.

**Workflow:**

Task → Context → Model → Tool Calls → Tool Execution → Result → Final Answer

Main features:

- Gemini API integration.
- Browser navigation and interaction.
- Tool registration and execution.
- Conversation context management.
- Maximum tool-call restrictions.
- Maximum iteration restrictions.
- API retry and error handling.
- Automatic browser cleanup.

Run the agent:

```bash
npm run agent
```

In GitHub Codespaces, use:

```bash
xvfb-run -a npm run agent
```

This provides a virtual display for the headed Chromium browser used by the project.

## Project Folder Structure

```text
basically-ai-harness/
│
├── agent/
│   ├── 1-tools.ts
│   ├── 2-model.ts
│   ├── 3-context.ts
│   ├── 4-guardrails.ts
│   ├── 5-loop.ts
│   ├── 6-harness.ts
│   ├── 7-index.ts
│   └── browser.ts
│
├── eval/
│   ├── 1-dataset.ts
│   ├── 2-model.ts
│   ├── 3-scorers.ts
│   ├── 4-runner.ts
│   └── 5-index.ts
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── pnpm-lock.yaml
├── tsconfig.json
└── README.md
```

## Agent Module Explanation

| File | Responsibility |
|---|---|
| `1-tools.ts` | Defines browser tools and their execution functions. |
| `2-model.ts` | Configures the Gemini API client. |
| `3-context.ts` | Creates the initial conversation context and system instructions. |
| `4-guardrails.ts` | Controls allowed tools and maximum tool-call count. |
| `5-loop.ts` | Manages model requests, tool execution, retries, and conversation flow. |
| `6-harness.ts` | Manages browser lifecycle and agent execution. |
| `7-index.ts` | Configures the model and task and starts the agent. |
| `browser.ts` | Implements the Playwright browser session. |

## Evaluation Module Explanation

| File | Responsibility |
|---|---|
| `1-dataset.ts` | Contains predefined questions and expected answers. |
| `2-model.ts` | Sends evaluation prompts to Gemini. |
| `3-scorers.ts` | Provides response-scoring functions. |
| `4-runner.ts` | Executes test cases and calculates evaluation results. |
| `5-index.ts` | Starts the evaluation and displays the results. |

## Gemini API Configuration

This project uses Google Gemini through its OpenAI-compatible API endpoint.

The model configured in the project is:

```text
gemini-3.8-flash
```

The model client is configured in:

```text
agent/2-model.ts
```

Example:

```typescript
import OpenAI from "openai";
import "dotenv/config";

export const client = new OpenAI({
  baseURL:
    "https://generativelanguage.googleapis.com/v1beta/openai/",
  apiKey: process.env.GEMINI_API_KEY,
});
```

The API key must be stored in a private `.env` file.

```env
GEMINI_API_KEY=your_gemini_api_key
```

Never upload your actual API key to GitHub.

## Guardrails and Safety

Guardrails prevent the agent from executing unauthorized or excessive tool operations.

The project implements:

| Guardrail | Configuration |
|---|---|
| Maximum tool calls | 10 |
| Maximum iterations | 15 |
| Maximum context messages | 20 |
| Maximum API retries | 3 |
| Allowed tools | 7 registered browser tools |

The agent allows only registered browser tools:

- `browser_navigate`
- `browser_url`
- `browser_get_text`
- `browser_fill`
- `browser_click`
- `browser_get_stories`
- `browser_has_class`

Unauthorized tools are blocked before execution.

## Current Agent Demonstration

The agent is configured to visit:

https://news.ycombinator.com

Its task is to identify:

1. The title of the highest-ranked story.
2. Its story ID.
3. Whether it has already been voted on.

The agent is instructed not to click, upvote, or modify anything.

The browser is opened and managed by the harness. The agent uses browser tools to collect information and returns a final answer.

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git
- GitHub Codespaces or a local development environment
- Google Gemini API key

### Step 1: Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd basically-ai-harness
```

### Step 2: Install dependencies

```bash
npm install
```

### Step 3: Install Playwright Chromium

```bash
npx playwright install chromium
```

For Linux or Codespaces, install the required browser dependencies if needed:

```bash
npx playwright install --with-deps chromium
```

### Step 4: Configure the Gemini API key

Create a `.env` file in the project root.

Add:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Do not share this key or commit the `.env` file.

### Step 5: Validate TypeScript

```bash
npx tsc --noEmit
```

### Step 6: Run the agent

For GitHub Codespaces:

```bash
xvfb-run -a npm run agent
```

For a local environment with a graphical display:

```bash
npm run agent
```

### Step 7: Run evaluation

```bash
npm run eval
```

## Guardrail Testing

The guardrails can be tested independently without making Gemini API requests.

Run:

```bash
npx tsx agent/test-guardrails.ts
```

Expected checks include:

- Maximum tool-call configuration.
- Authorized tool validation.
- Unauthorized tool rejection.
- Tool-call limit detection.
- Valid tool execution permission.
- Blocking unauthorized tools.
- Blocking calls after the maximum limit.

## Error Handling

The project includes error-handling mechanisms for:

- Gemini API rate limits (HTTP 429).
- Temporary model API failures.
- Empty model responses.
- Invalid tool arguments.
- Unauthorized tool calls.
- Missing tools.
- Browser execution failures.
- Maximum iteration limits.

The agent retries certain API failures up to three times. When a rate-limit response occurs, it stops instead of repeatedly sending requests.

**Note:** Gemini free-tier usage is subject to model-specific request and token quotas. Evaluation and agent execution may be unavailable until the applicable quota resets.

## Project Learning Outcomes

Through this project, the following concepts are demonstrated:

1. AI model integration using an API.
2. TypeScript application development.
3. Browser automation using Playwright.
4. Tool calling and execution.
5. Context engineering.
6. Agent loop implementation.
7. Guardrail and safety implementation.
8. Error handling and retry mechanisms.
9. Model evaluation and response scoring.
10. AI harness architecture.

## Conclusion

The Mini AI Harness project demonstrates two important approaches to working with AI models.

The Evaluation Harness measures model performance against predefined test cases, while the Agent Harness enables a model to interact with a browser and complete tasks using tools.

Together, these implementations demonstrate how context management, tool execution, safety restrictions, error handling, and evaluation can make AI systems more useful and reliable.

## References

- [What Is an Agent Harness?](https://tej.as/blog/what-is-an-agent-harness)
- [Harnesses in AI: A Deep Dive](https://www.youtube.com/watch?v=C_GG5g38vLU)
- [Google Gemini API Documentation](https://ai.google.dev/gemini-api/docs)
- [Playwright Documentation](https://playwright.dev/docs/intro)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
