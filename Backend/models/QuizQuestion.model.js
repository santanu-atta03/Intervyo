import mongoose from "mongoose";

const quizQuestionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true, unique: true, trim: true },
    categoryId: { type: String, required: true, trim: true, index: true },
    categoryTitle: { type: String, required: true, trim: true },
    categoryDescription: { type: String, required: true, trim: true },
    categoryIcon: { type: String, required: true, trim: true },
    categoryOrder: { type: Number, required: true, min: 0 },
    text: { type: String, required: true, trim: true },
    options: {
      type: [{ type: String, required: true, trim: true }],
      validate: {
        validator: (options) => options.length >= 2,
        message: "A quiz question must have at least two options.",
      },
    },
    correctAnswer: { type: String, required: true, trim: true },
    explanation: { type: String, required: true, trim: true },
    order: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

quizQuestionSchema.index({ categoryOrder: 1, categoryId: 1, order: 1 });

export default mongoose.model("QuizQuestion", quizQuestionSchema);
