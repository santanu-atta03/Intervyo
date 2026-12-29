import mongoose from "mongoose";

const answerSubmissionSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Interview",
      required: true,
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSession",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    questionId: {
      type: String,
      required: true,
    },
    questionIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    answerType: {
      type: String,
      enum: ["text", "voice", "code", "skipped"],
      default: "text",
    },
    answerText: {
      type: String,
      default: "",
      maxlength: 30000,
    },
    code: {
      type: String,
      default: "",
      maxlength: 30000,
    },
    language: {
      type: String,
      default: null,
    },
    codingExecutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CodingExecution",
      default: null,
    },
    deliveredAt: { type: Date, default: null },
    thinkingEndsAt: { type: Date, default: null },
    answerStartedAt: { type: Date, default: null },
    answerDeadlineAt: { type: Date, default: null },
    submittedAt: { type: Date, default: Date.now, required: true },
    actualAnswerDurationSeconds: { type: Number, default: 0, min: 0 },
    lateSubmission: { type: Boolean, default: false },
    evaluationStatus: {
      type: String,
      enum: ["pending", "processing", "completed", "failed", "retrying"],
      default: "pending",
      index: true,
    },
    evaluationAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastError: {
      type: String,
      default: null,
    },
    evaluationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AnswerEvaluation",
      default: null,
    },
    correlationId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

answerSubmissionSchema.index(
  { sessionId: 1, questionIndex: 1 },
  { unique: true },
);
answerSubmissionSchema.index(
  { sessionId: 1, idempotencyKey: 1 },
  { unique: true },
);
answerSubmissionSchema.index({ evaluationStatus: 1, updatedAt: 1 });

export default mongoose.models.AnswerSubmission ||
  mongoose.model("AnswerSubmission", answerSubmissionSchema);
