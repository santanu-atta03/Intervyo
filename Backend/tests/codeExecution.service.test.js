import { jest } from "@jest/globals";
import mongoose from "mongoose";

const axiosPost = jest.fn();
const questionFindById = jest.fn();

jest.unstable_mockModule("axios", () => ({
  default: { post: (...args) => axiosPost(...args) },
}));

jest.unstable_mockModule("../models/RealQuestion.model.js", () => ({
  default: { findById: (...args) => questionFindById(...args) },
}));

const {
  CodeExecutionUnavailableError,
  executeQuestionCode,
} = await import("../services/codeExecution.service.js");

describe("sandboxed code execution adapter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CODE_EXECUTION_API_URL = "https://sandbox.example/execute";
    delete process.env.CODE_EXECUTION_API_KEY;
  });

  afterEach(() => {
    delete process.env.CODE_EXECUTION_API_URL;
    delete process.env.CODE_EXECUTION_API_KEY;
  });

  test("fails explicitly when the sandbox provider is not configured", async () => {
    delete process.env.CODE_EXECUTION_API_URL;

    await expect(
      executeQuestionCode({
        question: { questionId: "custom-question" },
        code: "print('hello')",
        language: "python",
      }),
    ).rejects.toBeInstanceOf(CodeExecutionUnavailableError);
    expect(axiosPost).not.toHaveBeenCalled();
  });

  test("runs visible cases with explicit resource limits", async () => {
    axiosPost.mockResolvedValue({
      data: {
        status: "completed",
        stdout: "4\n",
        stderr: "",
        exitCode: 0,
        timeMs: 2,
      },
    });

    const result = await executeQuestionCode({
      question: {
        questionId: "custom-question",
        codingChallenge: {
          visibleTestCases: [{ input: "2", expectedOutput: "4" }],
        },
      },
      code: "print(int(input()) * 2)",
      language: "python",
    });

    expect(axiosPost).toHaveBeenCalledWith(
      "https://sandbox.example/execute",
      expect.objectContaining({
        language: "python",
        stdin: "2",
        limits: expect.objectContaining({
          cpuTimeMs: 2000,
          wallTimeMs: 5000,
          memoryMb: 128,
        }),
      }),
      expect.objectContaining({ timeout: 10000 }),
    );
    expect(result).toMatchObject({
      executionStatus: "completed",
      testsPassed: 1,
      totalTests: 1,
    });
  });

  test("uses hidden tests server-side without returning hidden outputs", async () => {
    const questionId = new mongoose.Types.ObjectId().toString();
    questionFindById.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        codingChallenge: {
          hiddenTestCases: [{ input: "4", expectedOutput: "8" }],
        },
      }),
    });
    axiosPost
      .mockResolvedValueOnce({
        data: {
          status: "completed",
          stdout: "4",
          stderr: "",
          exitCode: 0,
        },
      })
      .mockResolvedValueOnce({
        data: {
          status: "completed",
          stdout: "8",
          stderr: "",
          exitCode: 0,
        },
      });

    const result = await executeQuestionCode({
      question: {
        questionId,
        codingChallenge: {
          visibleTestCases: [{ input: "2", expectedOutput: "4" }],
        },
      },
      code: "print(int(input()) * 2)",
      language: "python",
      includeHidden: true,
    });

    expect(result).toMatchObject({ testsPassed: 2, totalTests: 2 });
    expect(result.stdout).toContain("4");
    expect(result.stdout).not.toContain("8");
    expect(result.results).toHaveLength(1);
  });
});
