import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import dotenv from "dotenv";
import RealQuestion from "../models/RealQuestion.model.js";

dotenv.config();

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const questionsPath = path.join(
  scriptDirectory,
  "../data/interviewQuestions.json",
);
const validQuestionTypes = [
  "technical",
  "behavioral",
  "system-design",
  "coding",
];
const validDifficulties = ["easy", "medium", "hard", "expert"];

function validateQuestion(question, index) {
  const requiredStrings = [
    "domain",
    "subDomain",
    "questionType",
    "difficulty",
    "question",
  ];
  const missingFields = requiredStrings.filter(
    (field) =>
      typeof question[field] !== "string" || question[field].trim() === "",
  );

  if (missingFields.length) {
    throw new Error(
      `Question at index ${index} is missing: ${missingFields.join(", ")}`,
    );
  }
  if (!validQuestionTypes.includes(question.questionType)) {
    throw new Error(
      `Question at index ${index} has an invalid questionType. Use: ${validQuestionTypes.join(", ")}`,
    );
  }
  if (!validDifficulties.includes(question.difficulty)) {
    throw new Error(
      `Question at index ${index} has an invalid difficulty. Use: ${validDifficulties.join(", ")}`,
    );
  }
  for (const field of ["hints", "tags"]) {
    if (
      question[field] !== undefined &&
      (!Array.isArray(question[field]) ||
        question[field].some((value) => typeof value !== "string"))
    ) {
      throw new Error(`Question at index ${index}: ${field} must be an array of strings.`);
    }
  }
}

async function seedInterviewQuestions() {
  try {
    const mongoUrl = process.env.MONGODB_URL || process.env.MONGODB_URI;
    if (!mongoUrl) {
      throw new Error("Set MONGODB_URL or MONGODB_URI in Backend/.env.");
    }

    const questions = JSON.parse(await fs.readFile(questionsPath, "utf8"));
    if (!Array.isArray(questions)) {
      throw new Error("interviewQuestions.json must contain a JSON array.");
    }
    questions.forEach(validateQuestion);

    await mongoose.connect(mongoUrl);
    if (questions.length === 0) {
      console.log("No questions to import. Add entries to Backend/data/interviewQuestions.json.");
      return;
    }

    const operations = questions.map((question) => {
      const domain = question.domain.trim();
      const subDomain = question.subDomain.trim();
      const questionText = question.question.trim();

      return {
        updateOne: {
          filter: {
            domain: new RegExp(`^${domain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
            subDomain: new RegExp(
              `^${subDomain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
              "i",
            ),
            questionType: question.questionType,
            difficulty: question.difficulty,
            question: questionText,
          },
          update: {
            $setOnInsert: {
              domain,
              subDomain,
              questionType: question.questionType,
              difficulty: question.difficulty,
              question: questionText,
              sampleAnswer: question.sampleAnswer || "",
              hints: question.hints || [],
              tags: question.tags || [],
              expectedDuration: question.expectedDuration || 3,
              source: "manual",
              verified: true,
              status: "active",
              role: subDomain,
              company: "General",
              interviewDate: new Date(),
            },
          },
          upsert: true,
        },
      };
    });

    const result = await RealQuestion.bulkWrite(operations);
    console.log(
      `Added ${result.upsertedCount} new questions; preserved ${questions.length - result.upsertedCount} existing matching questions.`,
    );
  } catch (error) {
    console.error("Failed to import interview questions:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedInterviewQuestions();
