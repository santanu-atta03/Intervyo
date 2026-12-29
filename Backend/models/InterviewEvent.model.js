import mongoose from "mongoose";

export const INTERVIEW_LIFECYCLE_STATES = [
  "CREATED",
  "READY",
  "STARTING",
  "IN_PROGRESS",
  "QUESTION_LOADING",
  "THINKING",
  "ANSWERING",
  "RECORDING",
  "SUBMITTING",
  "EVALUATING",
  "FOLLOW_UP_PENDING",
  "QUESTION_COMPLETED",
  "PAUSED",
  "RECONNECTING",
  "COMPLETING",
  "COMPLETED",
  "INTERRUPTED",
  "EXPIRED",
  "FAILED",
];

const interviewEventSchema = new mongoose.Schema(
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
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    correlationId: {
      type: String,
      trim: true,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    fromState: {
      type: String,
      enum: [...INTERVIEW_LIFECYCLE_STATES, null],
      default: null,
    },
    toState: {
      type: String,
      enum: [...INTERVIEW_LIFECYCLE_STATES, null],
      default: null,
    },
    actor: {
      type: String,
      enum: ["system", "candidate", "timer", "evaluator", "worker", "socket"],
      default: "system",
    },
    questionIndex: {
      type: Number,
      default: null,
    },
    questionId: {
      type: String,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  },
);

interviewEventSchema.index({ interviewId: 1, timestamp: 1 });
interviewEventSchema.index({ sessionId: 1, timestamp: 1 });

export default mongoose.models.InterviewEvent ||
  mongoose.model("InterviewEvent", interviewEventSchema);
