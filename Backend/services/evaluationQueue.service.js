import AnswerSubmission from "../models/AnswerSubmission.model.js";
import AnswerEvaluation from "../models/AnswerEvaluation.model.js";
import InterviewSession from "../models/InterviewSession.js";
import Interview from "../models/Interview.model.js";
import answerEvaluator from "./answerEvaluator.js";
import { recordInterviewEvent } from "./interviewStateMachine.js";

const MAX_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 1500;
const STALE_PROCESSING_MS = 2 * 60 * 1000;

class EvaluationQueueService {
  constructor() {
    this.queue = [];
    this.activeCount = 0;
    this.concurrency = 3;
    this.handlers = new Map();
    this.metrics = {
      enqueued: 0,
      completed: 0,
      failed: 0,
      retried: 0,
      totalLatencyMs: 0,
    };
  }

  getMetrics() {
    return {
      ...this.metrics,
      queued: this.queue.length,
      active: this.activeCount,
      avgLatencyMs:
        this.metrics.completed > 0
          ? Math.round(this.metrics.totalLatencyMs / this.metrics.completed)
          : 0,
    };
  }

  registerCompletionHook(sessionId, hook) {
    if (sessionId && typeof hook === "function") {
      this.handlers.set(String(sessionId), hook);
    }
  }

  unregisterCompletionHook(sessionId) {
    this.handlers.delete(String(sessionId));
  }

  enqueue(job) {
    this.metrics.enqueued += 1;
    const promise = new Promise((resolve) => {
      this.queue.push({ ...job, resolve });
    });
    this._drain();
    return promise;
  }

  _drain() {
    while (this.activeCount < this.concurrency && this.queue.length > 0) {
      const next = this.queue.shift();
      this.activeCount += 1;
      this._processJob(next)
        .then((result) => next.resolve(result))
        .catch((err) => next.resolve({ success: false, error: err.message }))
        .finally(() => {
          this.activeCount -= 1;
          this._drain();
        });
    }
  }

  async _processJob(job) {
    const { submissionId, question, context, codingExecution } = job;
    const startedAt = Date.now();

    let submission = await AnswerSubmission.findById(submissionId);
    if (!submission) {
      return { success: false, error: "Submission not found" };
    }
    if (submission.evaluationStatus === "completed" && submission.evaluationId) {
      return { success: true, alreadyEvaluated: true };
    }

    submission.evaluationStatus = "processing";
    submission.evaluationAttempts += 1;
    await submission.save();

    try {
      const answerContent =
        submission.answerType === "code"
          ? `Candidate code (${submission.language}):\n${submission.code}\n\nExecution status: ${codingExecution?.executionStatus || "not_executed"}\nAutomated tests passed: ${codingExecution?.testsPassed ?? "not configured"} of ${codingExecution?.totalTests ?? 0}`
          : submission.answerText;

      const evalResult = await answerEvaluator.evaluateAnswer(
        question,
        answerContent,
        context,
      );

      let finalScore = evalResult.overallScore;
      if (
        submission.answerType === "code" &&
        codingExecution &&
        codingExecution.totalTests > 0
      ) {
        finalScore = Math.round(
          (codingExecution.testsPassed / codingExecution.totalTests) * 70 +
            evalResult.overallScore * 0.3,
        );
      }

      const savedEvaluation = await AnswerEvaluation.findOneAndUpdate(
        { submissionId: submission._id },
        {
          $set: {
            submissionId: submission._id,
            interviewId: submission.interviewId,
            sessionId: submission.sessionId,
            userId: submission.userId,
            questionId: submission.questionId,
            questionIndex: submission.questionIndex,
            questionType: question?.type || "technical",
            rubricVersion: evalResult.rubricVersion || "v2.0",
            modelName: evalResult.modelName || "llama-3.3-70b-versatile",
            promptVersion: evalResult.promptVersion || "v2.0",
            overallScore: finalScore,
            weightedScore: evalResult.weightedScore || finalScore,
            rubricScores: evalResult.rubricScores || {},
            categoryScores: evalResult.categoryScores || {},
            strengths: evalResult.strengths || [],
            weaknesses: evalResult.weaknesses || [],
            missingConcepts: evalResult.missingConcepts || [],
            improvementSuggestions: evalResult.improvementSuggestions || [],
            evidence: evalResult.evidence || [],
            feedback: evalResult.feedback,
            isComplete: evalResult.isComplete !== false,
            needsFollowUp: Boolean(evalResult.needsFollowUp),
            suggestedFollowUp: evalResult.recommendedFollowUp || null,
            confidence: evalResult.confidence ?? 0.75,
            status: "completed",
            rawModelResponse: evalResult.rawModelResponse || null,
            latencyMs: evalResult.latencyMs || Date.now() - startedAt,
            evaluatedAt: new Date(),
          },
        },
        { upsert: true, new: true },
      );

      submission.evaluationStatus = "completed";
      submission.evaluationId = savedEvaluation._id;
      submission.lastError = null;
      await submission.save();

      this.metrics.completed += 1;
      this.metrics.totalLatencyMs += Date.now() - startedAt;

      await recordInterviewEvent({
        interviewId: submission.interviewId,
        sessionId: submission.sessionId,
        userId: submission.userId,
        correlationId: submission.correlationId,
        eventType: "EVALUATION_COMPLETED",
        actor: "worker",
        questionIndex: submission.questionIndex,
        questionId: submission.questionId,
        metadata: {
          evaluationId: savedEvaluation._id,
          score: finalScore,
          latencyMs: savedEvaluation.latencyMs,
        },
      });

      const hook = this.handlers.get(String(submission.sessionId));
      if (hook) {
        await hook({
          success: true,
          submission,
          evaluation: evalResult,
          savedEvaluation,
          finalScore,
        });
      }

      return { success: true, evaluation: savedEvaluation };
    } catch (error) {
      submission.lastError = error.message;
      if (submission.evaluationAttempts < MAX_ATTEMPTS) {
        submission.evaluationStatus = "retrying";
        await submission.save();
        this.metrics.retried += 1;

        const delay = BASE_RETRY_DELAY_MS * submission.evaluationAttempts;
        if (process.env.NODE_ENV !== "test") {
          const timer = setTimeout(() => {
            this.enqueue(job);
          }, delay);
          timer.unref?.();
        }
        return { success: false, retrying: true, error: error.message };
      }

      submission.evaluationStatus = "failed";
      await submission.save();
      this.metrics.failed += 1;

      await recordInterviewEvent({
        interviewId: submission.interviewId,
        sessionId: submission.sessionId,
        userId: submission.userId,
        correlationId: submission.correlationId,
        eventType: "EVALUATION_FAILED",
        actor: "worker",
        questionIndex: submission.questionIndex,
        questionId: submission.questionId,
        metadata: { error: error.message, attempts: submission.evaluationAttempts },
      });

      const hook = this.handlers.get(String(submission.sessionId));
      if (hook) {
        await hook({
          success: false,
          submission,
          error: error.message,
        });
      }

      return { success: false, failed: true, error: error.message };
    }
  }

  async recoverPendingEvaluations() {
    try {
      const staleCutoff = new Date(Date.now() - STALE_PROCESSING_MS);
      const pending = await AnswerSubmission.find({
        $or: [
          { evaluationStatus: { $in: ["pending", "retrying"] } },
          {
            evaluationStatus: "processing",
            updatedAt: { $lt: staleCutoff },
          },
        ],
      })
        .sort({ createdAt: 1 })
        .limit(50);

      for (const sub of pending) {
        const interview = await Interview.findById(sub.interviewId).lean();
        const session = await InterviewSession.findById(sub.sessionId).lean();
        if (!interview || !session) continue;

        const questions = (interview.rounds || []).flatMap(
          (r) => r.questions || [],
        );
        const question = questions[sub.questionIndex] || {
          questionId: sub.questionId,
          question: "Interview question",
          type: sub.answerType === "code" ? "coding" : "technical",
          difficulty: interview.config?.difficulty || "medium",
        };

        this.enqueue({
          submissionId: sub._id,
          question,
          context: {
            role: interview.config?.subDomain || interview.config?.domain,
            difficulty: interview.config?.difficulty,
            domain: interview.config?.domain,
          },
        });
      }
      return pending.length;
    } catch (error) {
      console.error("Failed to recover pending evaluations:", error.message);
      return 0;
    }
  }
}

export default new EvaluationQueueService();
