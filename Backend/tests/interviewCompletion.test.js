import { jest } from "@jest/globals";

const interviewFindOne = jest.fn();
const interviewFindByIdAndUpdate = jest.fn();
const sessionFindOne = jest.fn();
const sessionFindByIdAndUpdate = jest.fn();
const reportFindOne = jest.fn();
const reportFindOneAndUpdate = jest.fn();
const submissionCountDocuments = jest.fn();
const codingFind = jest.fn();
const generateDetailedFeedback = jest.fn();

jest.unstable_mockModule("../models/Interview.model.js", () => ({
  default: {
    findOne: (...args) => interviewFindOne(...args),
    findByIdAndUpdate: (...args) => interviewFindByIdAndUpdate(...args),
  },
}));

jest.unstable_mockModule("../models/InterviewSession.js", () => ({
  default: {
    findOne: (...args) => sessionFindOne(...args),
    findByIdAndUpdate: (...args) => sessionFindByIdAndUpdate(...args),
    findOneAndUpdate: jest.fn(async () => ({})),
  },
}));

jest.unstable_mockModule("../models/InterviewReport.model.js", () => ({
  default: {
    findOne: (...args) => reportFindOne(...args),
    findOneAndUpdate: (...args) => reportFindOneAndUpdate(...args),
  },
}));

jest.unstable_mockModule("../models/AnswerSubmission.model.js", () => ({
  default: {
    countDocuments: (...args) => submissionCountDocuments(...args),
  },
}));

jest.unstable_mockModule("../models/CodingExecution.model.js", () => ({
  default: {
    find: (...args) => codingFind(...args),
  },
}));

jest.unstable_mockModule("../models/InterviewEvent.model.js", () => ({
  INTERVIEW_LIFECYCLE_STATES: ["COMPLETED", "EXPIRED", "COMPLETING"],
  default: { create: jest.fn(async () => ({})) },
}));

jest.unstable_mockModule("../services/resultsGenerator.js", () => ({
  default: {
    generateDetailedFeedback: (...args) => generateDetailedFeedback(...args),
    getFallbackFeedback: jest.fn(() => ({
      overallAssessment: "Fallback deterministic assessment",
      strengths: ["Completed questions"],
      weaknesses: ["Review missed concepts"],
      keyHighlights: [],
      areasOfConcern: [],
      technicalAnalysis: {},
      behavioralAnalysis: {},
    })),
  },
}));

const { default: interviewCompletionService } = await import(
  "../services/interviewCompletion.service.js"
);

describe("Unified Interview Completion & Canonical Report", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    submissionCountDocuments.mockResolvedValue(0);
    codingFind.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    });
  });

  test("returns existing canonical report idempotently without re-running AI", async () => {
    const existingReport = {
      _id: "rep-1",
      status: "ready",
      canonicalResults: { summary: { overallScore: 88, grade: "B+" } },
    };
    interviewFindOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: "int-1",
        status: "completed",
      }),
    });
    sessionFindOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue(null),
    });
    reportFindOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue(existingReport),
    });

    const outcome = await interviewCompletionService.finalizeInterview({
      interviewId: "int-1",
      userId: "user-1",
    });

    expect(outcome.alreadyCompleted).toBe(true);
    expect(outcome.results.summary.overallScore).toBe(88);
    expect(generateDetailedFeedback).not.toHaveBeenCalled();
  });

  test("persists deterministic canonical report even if AI narrative generation fails", async () => {
    const interviewDoc = {
      _id: "int-2",
      userId: { _id: "user-1", name: "Alice", email: "alice@example.com" },
      status: "in-progress",
      startTime: new Date(Date.now() - 60_000),
      config: {
        domain: "Backend",
        subDomain: "Node.js",
        interviewType: "technical",
        difficulty: "medium",
        duration: 30,
      },
      rounds: [
        {
          questions: [
            {
              questionId: "q1",
              question: "Explain event loop.",
              type: "technical",
              difficulty: "medium",
            },
          ],
          answers: [
            {
              questionId: "q1",
              answer: "The event loop processes microtasks and macrotasks.",
              timeTaken: 45,
              evaluation: { score: 82, feedback: "Good explanation." },
            },
          ],
        },
      ],
      save: jest.fn(async () => {}),
    };

    interviewFindOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue(interviewDoc),
    });
    sessionFindOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue(null),
    });
    reportFindOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue(null),
    });
    generateDetailedFeedback.mockRejectedValue(new Error("AI timeout"));
    reportFindOneAndUpdate.mockImplementation(async (_q, update) => ({
      _id: "rep-2",
      ...update.$set,
    }));

    const outcome = await interviewCompletionService.finalizeInterview({
      interviewId: "int-2",
      userId: "user-1",
    });

    expect(outcome.alreadyCompleted).toBe(false);
    expect(outcome.results.summary.overallScore).toBe(82);
    expect(outcome.report.narrativeSource).toBe("deterministic_fallback");
    expect(interviewDoc.save).toHaveBeenCalled();
  });
});
