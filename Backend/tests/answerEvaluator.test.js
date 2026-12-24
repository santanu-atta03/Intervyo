import { jest } from "@jest/globals";

const generateJSON = jest.fn();

jest.unstable_mockModule("../services/groqService.js", () => ({
  default: { generateJSON: (...args) => generateJSON(...args) },
}));

jest.unstable_mockModule("../config/ai.config.js", () => ({
  default: {},
}));

const { default: answerEvaluator } = await import(
  "../services/answerEvaluator.js"
);

describe("answer evaluator response validation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("rejects provider failures instead of fabricating a score", async () => {
    generateJSON.mockRejectedValue(new Error("provider unavailable"));

    await expect(
      answerEvaluator.evaluateAnswer(
        { question: "Explain closures.", type: "technical" },
        "A closure captures lexical scope.",
      ),
    ).rejects.toThrow("provider unavailable");
  });

  test("rejects out-of-range AI scores", async () => {
    generateJSON.mockResolvedValue({
      overallScore: 140,
      categoryScores: {},
      strengths: [],
      improvements: [],
      feedback: "Invalid score.",
      isComplete: true,
      missingPoints: [],
      needsFollowUp: false,
      recommendedFollowUp: null,
    });

    await expect(
      answerEvaluator.evaluateAnswer(
        { question: "Explain closures.", type: "technical" },
        "A closure captures lexical scope.",
      ),
    ).rejects.toThrow("invalid overall score");
  });
});
