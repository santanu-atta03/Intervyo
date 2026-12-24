import axios from "axios";
import mongoose from "mongoose";
import RealQuestion from "../models/RealQuestion.model.js";

const SUPPORTED_LANGUAGES = new Set([
  "javascript",
  "python",
  "java",
  "cpp",
  "typescript",
]);

const MAX_SOURCE_LENGTH = 20000;
const MAX_TEST_CASES = 8;
const OUTPUT_LIMIT = 8000;

export class CodeExecutionUnavailableError extends Error {
  constructor(message = "Code execution is not configured.") {
    super(message);
    this.name = "CodeExecutionUnavailableError";
  }
}

const trimOutput = (value) =>
  typeof value === "string" ? value.slice(0, OUTPUT_LIMIT) : "";

async function executeInProvider({ code, language, stdin }) {
  const providerUrl = process.env.CODE_EXECUTION_API_URL;
  if (!providerUrl) {
    throw new CodeExecutionUnavailableError();
  }

  const headers = {};
  if (process.env.CODE_EXECUTION_API_KEY) {
    headers.Authorization = `Bearer ${process.env.CODE_EXECUTION_API_KEY}`;
  }

  const response = await axios.post(
    providerUrl,
    {
      language,
      sourceCode: code,
      stdin,
      limits: {
        cpuTimeMs: 2000,
        wallTimeMs: 5000,
        memoryMb: 128,
        outputBytes: OUTPUT_LIMIT,
      },
    },
    { headers, timeout: 10000, maxContentLength: OUTPUT_LIMIT * 2 },
  );
  const result = response.data;

  if (
    !result ||
    !["completed", "compile_error", "runtime_error", "time_limit_exceeded"].includes(
      result.status,
    )
  ) {
    throw new Error("Code execution provider returned an invalid response.");
  }

  return {
    status: result.status,
    stdout: trimOutput(result.stdout),
    stderr: trimOutput(result.stderr),
    exitCode: Number.isInteger(result.exitCode) ? result.exitCode : null,
    timeMs:
      Number.isFinite(result.timeMs) && result.timeMs >= 0
        ? result.timeMs
        : null,
  };
}

export async function executeQuestionCode({
  question,
  code,
  language,
  includeHidden = false,
}) {
  if (typeof code !== "string" || !code.trim() || code.length > MAX_SOURCE_LENGTH) {
    throw new Error("Code must contain 1 to 20,000 characters.");
  }

  const normalizedLanguage = String(language || "").toLowerCase();
  if (!SUPPORTED_LANGUAGES.has(normalizedLanguage)) {
    throw new Error("This programming language is not supported.");
  }

  const allowedLanguages = question.codingChallenge?.supportedLanguages || [];
  if (
    allowedLanguages.length &&
    !allowedLanguages.some(
      (supported) => supported.toLowerCase() === normalizedLanguage,
    )
  ) {
    throw new Error("This language is not enabled for the current question.");
  }

  const visibleTestCases = question.codingChallenge?.visibleTestCases || [];
  let hiddenTestCases = [];
  if (includeHidden && mongoose.Types.ObjectId.isValid(question.questionId)) {
    const storedQuestion = await RealQuestion.findById(question.questionId).lean();
    hiddenTestCases = storedQuestion?.codingChallenge?.hiddenTestCases || [];
  }
  const testCases = includeHidden
    ? [
        ...visibleTestCases.slice(0, MAX_TEST_CASES / 2).map((testCase) => ({
          ...testCase,
          isHidden: false,
        })),
        ...hiddenTestCases.slice(0, MAX_TEST_CASES / 2).map((testCase) => ({
          ...testCase,
          isHidden: true,
        })),
      ]
    : visibleTestCases
        .slice(0, MAX_TEST_CASES)
        .map((testCase) => ({ ...testCase, isHidden: false }));

  if (!testCases.length) {
    const execution = await executeInProvider({
      code,
      language: normalizedLanguage,
      stdin: "",
    });
    return {
      executionStatus: execution.status,
      stdout: execution.stdout,
      stderr: execution.stderr,
      testsPassed: null,
      totalTests: 0,
      results: [],
    };
  }

  const results = [];
  for (const testCase of testCases) {
    const execution = await executeInProvider({
      code,
      language: normalizedLanguage,
      stdin: String(testCase.input ?? ""),
    });
    const passed =
      execution.status === "completed" &&
      execution.exitCode === 0 &&
      execution.stdout.trim() ===
        String(testCase.expectedOutput ?? "").trim();

    results.push({
      isHidden: testCase.isHidden,
      passed,
      status: execution.status,
      stdout: execution.stdout,
      stderr: execution.stderr,
      timeMs: execution.timeMs,
    });
  }

  const passedCount = results.filter((result) => result.passed).length;
  const publicResults = results.filter((result) => !result.isHidden);
  return {
    executionStatus: results.every((result) => result.status === "completed")
      ? "completed"
      : "failed",
    stdout: publicResults
      .map((result, index) => `Test ${index + 1}:\n${result.stdout}`)
      .join("\n\n")
      .slice(0, OUTPUT_LIMIT),
    stderr: publicResults
      .map((result, index) =>
        result.stderr ? `Test ${index + 1}:\n${result.stderr}` : "",
      )
      .filter(Boolean)
      .join("\n\n")
      .slice(0, OUTPUT_LIMIT),
    testsPassed: passedCount,
    totalTests: results.length,
    results: publicResults.map(({ passed, status, stdout, stderr, timeMs }) => ({
      passed,
      status,
      stdout,
      stderr,
      timeMs,
    })),
  };
}
