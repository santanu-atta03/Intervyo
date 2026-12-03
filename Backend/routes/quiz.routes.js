import express from "express";
import QuizQuestion from "../models/QuizQuestion.model.js";

const router = express.Router();

router.get("/categories", async (req, res) => {
  try {
    const questions = await QuizQuestion.find({ isActive: true })
      .sort({ categoryOrder: 1, order: 1 })
      .lean();
    const categories = new Map();

    for (const question of questions) {
      if (!categories.has(question.categoryId)) {
        categories.set(question.categoryId, {
          id: question.categoryId,
          title: question.categoryTitle,
          description: question.categoryDescription,
          icon: question.categoryIcon,
          questions: [],
        });
      }

      categories.get(question.categoryId).questions.push({
        id: question.questionId,
        text: question.text,
        options: question.options,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
      });
    }

    return res.json({ success: true, data: [...categories.values()] });
  } catch (error) {
    console.error("Failed to fetch quiz categories:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch quiz questions.",
    });
  }
});

export default router;
