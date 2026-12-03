import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import dotenv from "dotenv";
import QuizQuestion from "../models/QuizQuestion.model.js";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(scriptDirectory, "../.env") });

const seedPath = path.resolve(
  scriptDirectory,
  "../data/quizQuestions.seed.json",
);

function validateQuestion(question, index) {
  const requiredStrings = [
    "categoryId",
    "categoryTitle",
    "categoryDescription",
    "categoryIcon",
    "questionId",
    "text",
    "correctAnswer",
    "explanation",
  ];
  const missing = requiredStrings.filter(
    (field) =>
      typeof question[field] !== "string" || question[field].trim() === "",
  );
  if (missing.length) {
    throw new Error(
      `Question at index ${index} is missing: ${missing.join(", ")}`,
    );
  }
  if (!Number.isInteger(question.categoryOrder) || question.categoryOrder < 0) {
    throw new Error(
      `Question at index ${index} needs a non-negative integer categoryOrder.`,
    );
  }
  if (
    !Array.isArray(question.options) ||
    question.options.length < 2 ||
    question.options.some(
      (option) => typeof option !== "string" || !option.trim(),
    ) ||
    !question.options.includes(question.correctAnswer)
  ) {
    throw new Error(
      `Question at index ${index} needs at least two options and a correctAnswer that matches one option.`,
    );
  }
}

async function seedQuizQuestions() {
  const mongoUrl = process.env.MONGODB_URL || process.env.MONGODB_URI;
  if (!mongoUrl) {
    throw new Error("Set MONGODB_URL or MONGODB_URI in Backend/.env.");
  }

  const questions = JSON.parse(await fs.readFile(seedPath, "utf8"));
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("The quiz question seed file must contain a non-empty array.");
  }
  questions.forEach(validateQuestion);

  const questionIds = questions.map((question) => question.questionId);
  if (new Set(questionIds).size !== questionIds.length) {
    throw new Error("Quiz questionId values must be unique.");
  }

  await mongoose.connect(mongoUrl);
  try {
    const categoryOrders = new Map(
      questions.map((question) => [question.categoryId, question.categoryOrder]),
    );
    for (const [categoryId, categoryOrder] of categoryOrders) {
      if (
        questions.some(
          (question) =>
            question.categoryId === categoryId &&
            question.categoryOrder !== categoryOrder,
        )
      ) {
        throw new Error(`Category ${categoryId} has inconsistent categoryOrder values.`);
      }
    }

    const questionOrders = new Map();
    const operations = questions.map((question) => {
      const order = questionOrders.get(question.categoryId) || 0;
      questionOrders.set(question.categoryId, order + 1);
      return {
        updateOne: {
          filter: { questionId: question.questionId },
          update: {
            $setOnInsert: {
              ...question,
              order,
              isActive: true,
            },
          },
          upsert: true,
        },
      };
    });
    const result = await QuizQuestion.bulkWrite(operations);
    console.log(
      `Added ${result.upsertedCount} quiz questions; preserved ${questions.length - result.upsertedCount} existing questions.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

seedQuizQuestions().catch((error) => {
  console.error("Quiz question seeding failed:", error);
  process.exitCode = 1;
});
