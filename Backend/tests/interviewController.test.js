import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";

// Mock DB connection to prevent real connections during tests
jest.unstable_mockModule("../config/db.js", () => ({
  dbConnect: jest.fn(() => {}),
}));

// Mock auth to inject a test user on protected routes
jest.unstable_mockModule("../middlewares/auth.js", () => ({
  authenticateIdentity: (req, res, next) => {
    req.user = { id: "user1" };
    next();
  },
  authenticate: (req, res, next) => {
    req.user = { id: "user1" };
    next();
  },
  protect: (req, res, next) => {
    req.user = { id: "user1" };
    next();
  },
}));

// Mock Cloudinary upload helper used by createInterview
const uploadMock = jest.fn(() =>
  Promise.resolve({ secure_url: "https://cdn.example.com/resume.pdf" }),
);
const deleteMock = jest.fn(async () => {});
jest.unstable_mockModule("../config/cloudinary.js", () => ({
  uploadToCloudinary: uploadMock,
  deleteFromCloudinary: deleteMock,
  deleteAccountMediaFromCloudinary: jest.fn(async () => {}),
  upload: { single: () => (req, res, next) => next() },
  default: {},
}));

// Mock Passport config to avoid requiring real OAuth credentials
jest.unstable_mockModule("../config/Passport.js", () => ({
  default: {
    initialize: () => (req, res, next) => next(),
  },
}));

// Mock the outbound mail service for controller tests.
jest.unstable_mockModule("../config/email.js", () => ({
  mailSender: jest.fn(async () => ({ id: "mock-email" })),
}));

// Control mocks for Interview and InterviewSession models
const interviewCreateMock = jest.fn();
const interviewFindMock = jest.fn();
const interviewFindByIdMock = jest.fn();
const interviewFindOneMock = jest.fn();
const interviewFindOneAndUpdateMock = jest.fn();
const interviewFindByIdAndUpdateMock = jest.fn();
const interviewFindOneAndDeleteMock = jest.fn();

const sessionCreateMock = jest.fn();
const sessionFindOneMock = jest.fn();
const sessionFindByIdAndUpdateMock = jest.fn();
const sessionDeleteOneMock = jest.fn();
const realQuestionFindMock = jest.fn();
const consumeCreditForInterviewMock = jest.fn();
const releaseInterviewCreditMock = jest.fn();

class MockInterviewQuotaExceededError extends Error {}
class MockInterviewStartConflictError extends Error {}

jest.unstable_mockModule("../models/Interview.model.js", () => ({
  default: {
    create: (...args) => interviewCreateMock(...args),
    find: (...args) => interviewFindMock(...args),
    findById: (...args) => interviewFindByIdMock(...args),
    findOne: (...args) => interviewFindOneMock(...args),
    findOneAndUpdate: (...args) => interviewFindOneAndUpdateMock(...args),
    findByIdAndUpdate: (...args) => interviewFindByIdAndUpdateMock(...args),
    findOneAndDelete: (...args) => interviewFindOneAndDeleteMock(...args),
  },
}));

jest.unstable_mockModule("../models/InterviewSession.js", () => ({
  default: {
    create: (...args) => sessionCreateMock(...args),
    findOne: (...args) => sessionFindOneMock(...args),
    findByIdAndUpdate: (...args) => sessionFindByIdAndUpdateMock(...args),
    deleteOne: (...args) => sessionDeleteOneMock(...args),
  },
}));

jest.unstable_mockModule("../models/RealQuestion.model.js", () => ({
  default: {
    find: (...args) => realQuestionFindMock(...args),
  },
}));

jest.unstable_mockModule("../utils/interviewQuota.js", () => ({
  consumeCreditForInterview: (...args) =>
    consumeCreditForInterviewMock(...args),
  releaseInterviewCredit: (...args) => releaseInterviewCreditMock(...args),
  InterviewQuotaExceededError: MockInterviewQuotaExceededError,
  InterviewStartConflictError: MockInterviewStartConflictError,
  rollbackStartedInterviewCredit: jest.fn(),
  refreshInterviewQuota: jest.fn(),
  refundInterviewCredit: jest.fn(),
  consumeInterviewCredit: jest.fn(),
  getQuotaResetDate: (date = new Date()) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)),
  FREE_MONTHLY_INTERVIEW_LIMIT: 3,
  PRO_MONTHLY_INTERVIEW_LIMIT: 25,
}));

// Import app after setting up module mocks
const { app, server } = await import("../index.js");

describe("InterviewController routes", () => {
  afterAll(async () => {
    await mongoose.disconnect();
    if (server) server.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    consumeCreditForInterviewMock.mockResolvedValue({
      plan: "free",
      limit: 3,
      remaining: 2,
      periodStart: new Date("2026-10-01T00:00:00.000Z"),
    });
    releaseInterviewCreditMock.mockResolvedValue(undefined);
    realQuestionFindMock.mockReturnValue({
      lean: jest.fn().mockResolvedValue([
        {
          _id: "question-1",
          question: "Sample question",
          questionType: "technical",
        },
      ]),
    });
  });

  test("GET /api/interviews/all returns the authenticated user's interviews", async () => {
    const interviews = [
      {
        _id: "interview1",
        config: {
          domain: "backend",
          subDomain: "Node.js",
          difficulty: "hard",
          duration: 45,
        },
        status: "completed",
        performance: { overallScore: 82 },
      },
    ];
    const query = {
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      lean: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue(interviews),
    };
    interviewFindMock.mockReturnValue(query);

    const res = await request(app).get("/api/interviews/all");

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: [
        {
          ...interviews[0],
          role: "Node.js",
          difficulty: "hard",
          duration: 45,
          overallScore: 82,
          completedAt: null,
        },
      ],
    });
    expect(interviewFindMock).toHaveBeenCalledWith({ userId: "user1" });
  });

  test("POST /api/ai/complete-interview uses config-backed interview settings", async () => {
    const session = {
      _id: "session1",
      userId: {},
      interviewId: {
        _id: "interview1",
        config: {
          domain: "backend",
          subDomain: "Node.js",
          interviewType: "technical",
          difficulty: "medium",
          duration: 15,
        },
      },
      questionEvaluations: [],
      conversation: [],
      sessionStatus: "active",
      stats: {},
    };
    sessionFindOneMock.mockReturnValue({
      populate: jest.fn().mockResolvedValue(session),
    });
    sessionFindByIdAndUpdateMock.mockReturnValue({
      populate: jest.fn().mockResolvedValue(session),
    });
    interviewFindByIdAndUpdateMock.mockResolvedValue({});

    const res = await request(app)
      .post("/api/ai/complete-interview")
      .send({ interviewId: "interview1" });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.certificate).toMatchObject({
      domain: "Node.js",
      interviewType: "TECHNICAL",
    });
    expect(res.body.data.feedback.overallScore).toBe(0);
    expect(res.body.data.feedback.technicalScore).toBe(0);
    expect(res.body.data.feedback.communicationScore).toBe(0);
    expect(res.body.data.feedback.summary).toMatch(
      /no answers were submitted/i,
    );
    expect(
      sessionFindByIdAndUpdateMock.mock.calls[0][1].$set[
        "stats.totalQuestions"
      ],
    ).toBe(5);
  });

  test("POST /api/ai/complete-interview scores only questions that were answered", async () => {
    const session = {
      _id: "session2",
      userId: {},
      interviewId: {
        _id: "interview2",
        config: {
          domain: "backend",
          subDomain: "Node.js",
          interviewType: "technical",
          difficulty: "medium",
          duration: 15,
        },
      },
      questionEvaluations: [
        {
          userAnswer: "I identified the bottleneck and optimized it.",
          score: 8,
          category: "technical",
          question: "How do you optimize a system?",
        },
        {
          userAnswer: "  ",
          score: 10,
          category: "behavioral",
          question: "Tell me about a challenge.",
        },
        {
          userAnswer: "Return the input after validating it.",
          score: 6,
          category: "coding",
          question: "Implement an input validator.",
        },
      ],
      conversation: [],
      sessionStatus: "active",
      stats: {},
    };
    sessionFindOneMock.mockReturnValue({
      populate: jest.fn().mockResolvedValue(session),
    });
    sessionFindByIdAndUpdateMock.mockReturnValue({
      populate: jest.fn().mockResolvedValue(session),
    });
    interviewFindByIdAndUpdateMock.mockResolvedValue({});

    const res = await request(app)
      .post("/api/ai/complete-interview")
      .send({ interviewId: "interview2" });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.feedback.overallScore).toBe(70);
    expect(res.body.data.feedback.technicalScore).toBe(8);
    expect(res.body.data.feedback.codingScore).toBe(6);
    expect(res.body.data.feedback.communicationScore).toBe(0);
    expect(
      interviewFindByIdAndUpdateMock.mock.calls[0][1].$set[
        "performance.categoryScores.coding"
      ],
    ).toBe(60);
  });

  test("POST /api/interviews/create should return 400 when interview configuration is missing", async () => {
    const res = await request(app)
      .post("/api/interviews/create")
      .field("role", "Software Engineer")
      .field("difficulty", "medium")
      .field("duration", "30");

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty("success", false);
    expect(res.body.message).toMatch(/domain, subDomain, interviewType/i);
  });

  test("POST /api/ai/generate-questions retrieves questions for the saved interview config", async () => {
    interviewFindByIdMock.mockResolvedValue({
      config: {
        domain: "software",
        subDomain: "Node.js",
        interviewType: "technical",
        difficulty: "medium",
        duration: 30,
      },
    });

    const res = await request(app)
      .post("/api/ai/generate-questions")
      .send({ interviewId: "interview-from-db" });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data[0]).toMatchObject({
      questionId: "question-1",
      question: "Sample question",
    });
    expect(realQuestionFindMock).toHaveBeenCalledWith(
      expect.objectContaining({
        domain: /^(?:software)$/i,
        subDomain: /^Node\.js$/i,
        questionType: "technical",
        status: "active",
        difficulty: "medium",
      }),
    );
  });

  test("POST /api/interviews/:id/start consumes one quota and starts a pending interview", async () => {
    const interviewDoc = {
      _id: "int2",
      userId: "user1",
      config: {
        domain: "software",
        subDomain: "Node.js",
        interviewType: "technical",
        difficulty: "medium",
        duration: 30,
      },
      customQuestionsList: [],
      status: "pending",
    };
    const updatedInterview = {
      ...interviewDoc,
      status: "in-progress",
      config: { ...interviewDoc.config, duration: 30 },
      rounds: [{ questions: [] }],
      performance: {},
    };

    interviewFindOneMock.mockResolvedValue(interviewDoc);
    interviewFindOneAndUpdateMock.mockResolvedValue(updatedInterview);
    sessionFindOneMock.mockResolvedValue({
      _id: "sess1",
      interviewId: "int2",
      userId: "user1",
      conversation: [],
    });

    const requestStartedAt = Date.now();
    const res = await request(app).post("/api/interviews/int2/start");

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("success", true);
    expect(res.body.data.quota.remaining).toBe(2);
    expect(Date.parse(res.body.data.deadlineAt)).toBeGreaterThanOrEqual(
      requestStartedAt + 30 * 60 * 1000,
    );
    expect(res.body.data.serverTime).toBeTruthy();
    expect(res.body.data.currentQuestion).toMatchObject({
      questionId: "question-1",
      question: "Sample question",
    });
    expect(res.body.data.currentQuestion).not.toHaveProperty("expectedAnswer");
    expect(realQuestionFindMock).toHaveBeenCalledWith(
      expect.objectContaining({
        domain: /^(?:software)$/i,
        subDomain: /^Node\.js$/i,
        status: "active",
        difficulty: "medium",
        questionType: "technical",
      }),
    );
    expect(consumeCreditForInterviewMock).toHaveBeenCalledWith(
      expect.any(Object),
      "int2",
      "user1",
    );
    expect(interviewFindOneAndUpdateMock.mock.calls[0][0]).toMatchObject({
      _id: "int2",
      userId: "user1",
      status: "pending",
      quotaConsumed: true,
    });
    expect(
      interviewFindOneAndUpdateMock.mock.calls[0][1].$set.deadlineAt,
    ).toBeInstanceOf(Date);
  });

  test("does not start an interview when its domain has no saved questions", async () => {
    realQuestionFindMock.mockReturnValue({
      lean: jest.fn().mockResolvedValue([]),
    });
    const interviewDoc = {
      _id: "int-bank-empty",
      userId: "user1",
      config: {
        domain: "software",
        subDomain: "Node.js",
        interviewType: "technical",
        difficulty: "medium",
        duration: 30,
      },
      customQuestionsList: [],
      status: "pending",
    };
    interviewFindOneMock.mockResolvedValue(interviewDoc);

    const res = await request(app).post("/api/interviews/int-bank-empty/start");

    expect(res.statusCode).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/no active questions are available/i);
    expect(interviewFindOneAndUpdateMock).not.toHaveBeenCalled();
    expect(releaseInterviewCreditMock).toHaveBeenCalled();
  });

  test("shuffles the matching question bank before storing the interview set", async () => {
    const randomSpy = jest.spyOn(Math, "random").mockReturnValue(0);
    realQuestionFindMock.mockReturnValue({
      lean: jest.fn().mockResolvedValue([
        {
          _id: "question-1",
          question: "First question",
          questionType: "technical",
          sampleAnswer: "First reference answer.",
        },
        {
          _id: "question-2",
          question: "Second question",
          questionType: "technical",
          sampleAnswer: "Second reference answer.",
        },
      ]),
    });
    const interviewDoc = {
      _id: "int-shuffle",
      userId: "user1",
      config: {
        domain: "software",
        subDomain: "Node.js",
        interviewType: "technical",
        difficulty: "medium",
        duration: 30,
      },
      customQuestionsList: [],
      status: "pending",
    };
    interviewFindOneMock.mockResolvedValue(interviewDoc);
    interviewFindOneAndUpdateMock.mockResolvedValue({
      ...interviewDoc,
      status: "in-progress",
      rounds: [{ questions: [] }],
      performance: {},
    });
    sessionFindOneMock.mockResolvedValue({
      _id: "sess-shuffle",
      interviewId: "int-shuffle",
      userId: "user1",
      conversation: [],
    });

    try {
      const res = await request(app).post("/api/interviews/int-shuffle/start");
      const selectedQuestions =
        interviewFindOneAndUpdateMock.mock.calls[0][1].$set.rounds[0].questions;

      expect(res.statusCode).toBe(200);
      expect(selectedQuestions.map(({ questionId }) => questionId)).toEqual([
        "question-2",
        "question-1",
      ]);
    } finally {
      randomSpy.mockRestore();
    }
  });

  test("POST /api/interviews/:id/start blocks users with no monthly quota", async () => {
    interviewFindOneMock.mockResolvedValue({
      _id: "int3",
      userId: "user1",
      status: "pending",
      config: { interviewType: "technical" },
    });
    consumeCreditForInterviewMock.mockRejectedValue(
      new MockInterviewQuotaExceededError(
        "No interviews remaining this month. Your 3 interviews renew on the 1st.",
      ),
    );

    const res = await request(app).post("/api/interviews/int3/start");

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toMatch(/no interviews remaining this month/i);
    expect(interviewFindOneAndUpdateMock).not.toHaveBeenCalled();
  });

  describe("GET /api/ai/:interviewId/results", () => {
    test("should return 400 when interview not completed", async () => {
      interviewFindOneMock.mockResolvedValue({
        _id: "int3",
        userId: "user1",
        status: "in-progress",
      });

      const res = await request(app).get("/api/ai/int3/results");
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty("success", false);
      expect(res.body.message).toMatch(/not yet completed/i);
    });

    test("should return stored results when interview completed", async () => {
      const results = {
        summary: { overallScore: 85, grade: "B", passed: true },
      };
      interviewFindOneMock.mockResolvedValue({
        _id: "int4",
        userId: "user1",
        status: "completed",
        results,
        config: { domain: "software", subDomain: "Node.js" },
        performance: { overallScore: 85 },
        rounds: [],
        totalDuration: 120,
        endTime: new Date("2026-11-12T12:00:00.000Z"),
      });

      const res = await request(app).get("/api/ai/int4/results");
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.data.results).toEqual(results);
      expect(res.body.data.duration).toBe(120);
    });
  });
});
