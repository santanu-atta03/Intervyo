import mongoose from "mongoose";

const interviewReportSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Interview",
      required: true,
      unique: true,
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSession",
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reportVersion: {
      type: String,
      default: "2.0.0",
    },
    status: {
      type: String,
      enum: ["generating", "ready", "failed"],
      default: "ready",
      index: true,
    },
    isPracticeFeedbackOnly: {
      type: Boolean,
      default: true,
    },
    disclaimer: {
      type: String,
      default:
        "Scores and AI feedback are calibrated for practice and self-improvement, not as an objective hiring decision.",
    },
    overview: {
      domain: String,
      subDomain: String,
      interviewType: String,
      difficulty: String,
      mode: { type: String, default: "practice" },
      targetCompany: String,
      startedAt: Date,
      completedAt: Date,
      totalDurationSeconds: Number,
      completionStatus: String,
    },
    overallPerformance: {
      overallScore: { type: Number, default: 0, min: 0, max: 100 },
      grade: { type: String, default: "F" },
      passed: { type: Boolean, default: false },
      totalQuestions: { type: Number, default: 0 },
      questionsAnswered: { type: Number, default: 0 },
      questionsSkipped: { type: Number, default: 0 },
      correctAnswers: { type: Number, default: 0 },
      partialAnswers: { type: Number, default: 0 },
      incorrectAnswers: { type: Number, default: 0 },
      averageTimePerQuestionSeconds: { type: Number, default: 0 },
      pendingEvaluations: { type: Number, default: 0 },
    },
    categoryScores: {
      technical: { type: Number, default: 0 },
      behavioral: { type: Number, default: 0 },
      coding: { type: Number, default: 0 },
      systemDesign: { type: Number, default: 0 },
      hr: { type: Number, default: 0 },
      communication: { type: Number, default: 0 },
      problemSolving: { type: Number, default: 0 },
    },
    questionFeedback: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    technicalKnowledge: {
      score: { type: Number, default: 0 },
      summary: { type: String, default: "" },
    },
    communicationAssessment: {
      score: { type: Number, default: 0 },
      summary: { type: String, default: "" },
    },
    problemSolvingAssessment: {
      score: { type: Number, default: 0 },
      summary: { type: String, default: "" },
    },
    recommendedLearningAreas: { type: [mongoose.Schema.Types.Mixed], default: [] },
    suggestedPracticeQuestions: { type: [String], default: [] },
    codingExecutionResults: { type: [mongoose.Schema.Types.Mixed], default: [] },
    narrativeSource: {
      type: String,
      enum: ["ai", "deterministic_fallback"],
      default: "deterministic_fallback",
    },
    canonicalResults: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    certificateData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    generatedAt: { type: Date, default: Date.now },
    error: { type: String, default: null },
  },
  {
    timestamps: true,
  },
);

export default mongoose.models.InterviewReport ||
  mongoose.model("InterviewReport", interviewReportSchema);
