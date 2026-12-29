import mongoose from "mongoose";

const codingExecutionSchema = new mongoose.Schema(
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
    },
    mode: {
      type: String,
      enum: ["run", "submit"],
      default: "run",
    },
    language: {
      type: String,
      required: true,
    },
    code: {
      type: String,
      required: true,
      maxlength: 30000,
    },
    executionStatus: {
      type: String,
      required: true,
    },
    stdout: { type: String, default: "" },
    stderr: { type: String, default: "" },
    compileError: { type: String, default: "" },
    executionTimeMs: { type: Number, default: null },
    memoryKb: { type: Number, default: null },
    testsPassed: { type: Number, default: null },
    totalTests: { type: Number, default: 0 },
    results: { type: [mongoose.Schema.Types.Mixed], default: [] },
    provider: { type: String, default: "external_sandbox" },
    executedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  },
);

codingExecutionSchema.index({ sessionId: 1, questionIndex: 1, executedAt: -1 });

export default mongoose.models.CodingExecution ||
  mongoose.model("CodingExecution", codingExecutionSchema);
