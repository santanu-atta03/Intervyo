import { jest } from "@jest/globals";
import express from "express";
import request from "supertest";

const quizQuestionFindMock = jest.fn();

jest.unstable_mockModule("../models/QuizQuestion.model.js", () => ({
  default: { find: (...args) => quizQuestionFindMock(...args) },
}));

const { default: quizRoutes } = await import("../routes/quiz.routes.js");
const app = express();
app.use("/api/quiz", quizRoutes);

describe("GET /api/quiz/categories", () => {
  beforeEach(() => {
    quizQuestionFindMock.mockReset();
    quizQuestionFindMock.mockReturnValue({
      sort: () => ({
        lean: async () => [
          {
            categoryId: "tech",
            categoryTitle: "Technical Fundamentals",
            categoryDescription: "Core technical concepts.",
            categoryIcon: "Code",
            questionId: "t1",
            text: "What is the answer?",
            options: ["A", "B"],
            correctAnswer: "B",
            explanation: "B is correct.",
          },
        ],
      }),
    });
  });

  test("returns category and questions loaded from the database", async () => {
    const response = await request(app).get("/api/quiz/categories");

    expect(quizQuestionFindMock).toHaveBeenCalledWith({ isActive: true });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: [
        {
          id: "tech",
          title: "Technical Fundamentals",
          questions: [
            {
              id: "t1",
              text: "What is the answer?",
              options: ["A", "B"],
              correctAnswer: "B",
            },
          ],
        },
      ],
    });
  });

  test("returns an explicit error when the database query fails", async () => {
    quizQuestionFindMock.mockImplementation(() => {
      throw new Error("database unavailable");
    });

    const response = await request(app).get("/api/quiz/categories");

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({
      success: false,
      message: "Failed to fetch quiz questions.",
    });
  });
});
