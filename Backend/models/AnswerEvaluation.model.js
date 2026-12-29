import mongoose from "mongoose";

const answerEvaluationSchema = new mongoose.Schema(
  {
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AnswerSubmission",
      required: true,
      unique: true,
      index: true,
    },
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
    questionType: {
      type: String,
      enum: ["behavioral", "technical", "coding", "system-design", "hr"],
      required: true,
    },
    rubricVersion: {
      type: String,
      required: true,
      default: "v2.0",
    },
    modelName: {
      type: String,
      required: true,
    },
    promptVersion: {
      type: String,
      default: "v2.0",
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    weightedScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    rubricScores: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    categoryScores: {
      accuracy: { type: Number, min: 0, max: 100 },
      clarity: { type: Number, min: 0, max: 100 },
      completeness: { type: Number, min: 0, max: 100 },
      depth: { type: Number, min: 0, max: 100 },
    },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    missingConcepts: { type: [String], default: [] },
    improvementSuggestions: { type: [String], default: [] },
    evidence: { type: [String], default: [] },
    feedback: { type: String, required: true },
    isComplete: { type: Boolean, default: true },
    needsFollowUp: { type: Boolean, default: false },
    suggestedFollowUp: { type: String, default: null },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.75,
    },
    status: {
      type: String,
      enum: ["completed", "failed"],
      default: "completed",
    },
    rawModelResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
      select: false,
    },
    latencyMs: { type: Number, default: 0 },
    evaluatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  },
);

answerEvaluationSchema.index({ sessionId: 1, questionIndex: 1 });

export default mongoose.models.AnswerEvaluation ||
  mongoose.model("AnswerEvaluation", answerEvaluationSchema);
