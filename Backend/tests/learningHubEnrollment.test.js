import { jest } from "@jest/globals";
import express from "express";
import request from "supertest";

const topicFindByIdMock = jest.fn();
const moduleFindMock = jest.fn();
const progressFindOneMock = jest.fn();
const progressCreateMock = jest.fn();
const userFindByIdAndUpdateMock = jest.fn();
const generateTopicContentMock = jest.fn();

jest.unstable_mockModule("../models/LearningHub.model.js", () => ({
  Topic: { findById: (...args) => topicFindByIdMock(...args) },
  Module: { find: (...args) => moduleFindMock(...args) },
  UserProgress: {
    findOne: (...args) => progressFindOneMock(...args),
    create: (...args) => progressCreateMock(...args),
  },
  AIContentCache: {},
}));

jest.unstable_mockModule("../models/User.model.js", () => ({
  default: {
    findByIdAndUpdate: (...args) => userFindByIdAndUpdateMock(...args),
  },
}));

jest.unstable_mockModule("../services/aiContentGenerator.js", () => ({
  generateTopicContent: (...args) => generateTopicContentMock(...args),
  generateModuleContent: jest.fn(),
}));

jest.unstable_mockModule("../middlewares/auth.js", () => ({
  authenticate: (req, res, next) => {
    req.user = { id: "user-1" };
    next();
  },
}));

const { default: learningHubRoutes } = await import(
  "../routes/learningHub.routes.js"
);
const app = express();
app.use("/api/learning-hub", learningHubRoutes);

describe("POST /api/learning-hub/topics/:topicId/enroll", () => {
  beforeEach(() => {
    topicFindByIdMock.mockResolvedValue({
      _id: "topic-1",
      title: "Test course",
    });
    progressFindOneMock.mockResolvedValue(null);
    progressCreateMock.mockResolvedValue({ _id: "progress-1" });
    userFindByIdAndUpdateMock.mockResolvedValue({});
    moduleFindMock.mockReturnValue({ sort: async () => [] });
    generateTopicContentMock.mockReset();
  });

  test("persists enrollment even if AI module generation fails", async () => {
    generateTopicContentMock.mockRejectedValue(new Error("AI unavailable"));

    const response = await request(app)
      .post("/api/learning-hub/topics/topic-1/enroll")
      .send();

    expect(response.status).toBe(200);
    expect(progressCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        topicId: "topic-1",
        status: "in_progress",
      }),
    );
    expect(response.body).toMatchObject({
      success: true,
      data: {
        xpAwarded: 50,
        contentGenerationPending: true,
      },
    });
  });

  test("does not award enrollment XP again to an existing enrollee", async () => {
    progressFindOneMock.mockResolvedValue({ _id: "progress-1" });
    moduleFindMock.mockReturnValue({
      sort: async () => [{ _id: "module-1" }],
    });

    const response = await request(app)
      .post("/api/learning-hub/topics/topic-1/enroll")
      .send();

    expect(response.status).toBe(200);
    expect(userFindByIdAndUpdateMock).not.toHaveBeenCalled();
    expect(progressCreateMock).not.toHaveBeenCalled();
    expect(response.body.data.xpAwarded).toBe(0);
  });
});
