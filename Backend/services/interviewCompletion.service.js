import Interview from "../models/Interview.model.js";
import InterviewSession from "../models/InterviewSession.js";
import InterviewReport from "../models/InterviewReport.model.js";
import AnswerSubmission from "../models/AnswerSubmission.model.js";
import CodingExecution from "../models/CodingExecution.model.js";
import resultsGenerator from "./resultsGenerator.js";
import { generateCertificate } from "../utils/interviewCertificate.js";
import {
  calculateInterviewPlan,
  getInterviewDetails,
  getInterviewPolicyDetails,
} from "../utils/interviewConfig.js";
import {
  LIFECYCLE_STATES,
  recordInterviewEvent,
  transitionSessionState,
} from "./interviewStateMachine.js";

function calculateGrade(score) {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 85) return "B+";
  if (score >= 80) return "B";
  if (score >= 75) return "C+";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

function avg(numbers) {
  const valid = numbers.filter(
    (n) => typeof n === "number" && Number.isFinite(n),
  );
  if (!valid.length) return 0;
  return Math.round(valid.reduce((sum, n) => sum + n, 0) / valid.length);
}

class InterviewCompletionService {
  /**
   * Unified, idempotent interview completion and canonical report generation.
   */
  async finalizeInterview({
    interviewId,
    userId,
    reason = "completed",
    correlationId = null,
  }) {
    const interviewQuery = Interview.findOne({
      _id: interviewId,
      userId,
    });
    let interview =
      typeof interviewQuery?.populate === "function"
        ? await interviewQuery.populate("userId", "name email")
        : await interviewQuery;

    const sessionQuery = InterviewSession.findOne({
      interviewId: interview?._id || interviewId,
      userId,
    });
    const session =
      typeof sessionQuery?.populate === "function"
        ? await sessionQuery.populate("interviewId")
        : await sessionQuery;

    if (!interview && session?.interviewId && typeof session.interviewId === "object") {
      interview = session.interviewId;
    }

    if (!interview) {
      return { notFound: true };
    }

    // Idempotency: if a ready canonical report already exists, return it immediately.
    let existingReport = null;
    try {
      const reportQuery = InterviewReport.findOne({
        interviewId: interview._id,
        userId,
        status: "ready",
      });
      existingReport =
        typeof reportQuery?.lean === "function"
          ? await reportQuery.lean()
          : await reportQuery;
    } catch {
      existingReport = null;
    }

    if (existingReport && interview.status === "completed") {
      return {
        alreadyCompleted: true,
        interview,
        session,
        report: existingReport,
        results: existingReport.canonicalResults || interview.results,
      };
    }

    // Mark session as COMPLETING if active
    if (
      session &&
      session.lifecycleState !== LIFECYCLE_STATES.COMPLETED &&
      session.lifecycleState !== LIFECYCLE_STATES.EXPIRED
    ) {
      try {
        await transitionSessionState({
          session,
          userId,
          toState: LIFECYCLE_STATES.COMPLETING,
          actor: "system",
          eventType: "COMPLETION_STARTED",
          metadata: { reason },
          correlationId,
        });
      } catch {
        // Proceed if already in COMPLETING or concurrent
      }
    }

    const now = new Date();
    const startedAt = interview.startTime || interview.createdAt || now;
    const totalDurationSeconds = Math.max(
      0,
      Math.floor((now.getTime() - new Date(startedAt).getTime()) / 1000),
    );

    const roundQuestions = (interview.rounds || []).flatMap(
      (round) => round.questions || [],
    );
    const roundAnswers = (interview.rounds || []).flatMap(
      (round) => round.answers || [],
    );
    const sessionEvals = session?.questionEvaluations || [];
    const plannedTotal = calculateInterviewPlan(interview).totalQuestions;
    const questions =
      roundQuestions.length > 0
        ? roundQuestions
        : sessionEvals.map((e, idx) => ({
            questionId: `session_q_${idx + 1}`,
            question: e.question || `Question ${idx + 1}`,
            type: e.category || "technical",
            difficulty: e.difficulty || interview.config?.difficulty || "medium",
          }));
    const totalQuestionsCount =
      roundQuestions.length > 0 ? roundQuestions.length : plannedTotal;

    // Check any pending submissions in queue
    let pendingEvaluations = 0;
    try {
      pendingEvaluations = await AnswerSubmission.countDocuments({
        interviewId: interview._id,
        evaluationStatus: { $in: ["pending", "processing", "retrying"] },
      });
    } catch {
      pendingEvaluations = 0;
    }

    let codingExecutions = [];
    try {
      codingExecutions = await CodingExecution.find({
        interviewId: interview._id,
        userId,
      })
        .sort({ executedAt: -1 })
        .limit(25)
        .lean();
    } catch {
      codingExecutions = session?.codeSubmissions || [];
    }

    // Deterministic aggregation across roundAnswers or sessionEvals
    const questionFeedback = questions.map((q, idx) => {
      const roundAns = roundAnswers.find((a) => a.questionId === q.questionId);
      const sessEval = sessionEvals.find(
        (e) =>
          e.questionNumber === idx + 1 ||
          (e.question && e.question === q.question),
      );

      const rawScore =
        roundAns?.evaluation?.score ??
        (sessEval ? sessEval.score * 10 : null);
      const skipped = Boolean(roundAns?.skipped);
      const answered = Boolean(
        !skipped &&
          ((roundAns?.answer && roundAns.answer.trim()) ||
            (sessEval?.userAnswer && sessEval.userAnswer.trim())),
      );

      return {
        questionId: q.questionId,
        questionNumber: idx + 1,
        question: q.question,
        type: q.type || "technical",
        difficulty: q.difficulty || interview.config?.difficulty || "medium",
        isFollowUp: Boolean(q.isFollowUp),
        parentQuestionId: q.parentQuestionId || null,
        yourAnswer:
          roundAns?.answer || sessEval?.userAnswer || (skipped ? "Skipped" : "Not answered"),
        answered,
        skipped,
        score: rawScore !== null ? Math.round(rawScore) : 0,
        maxScore: 100,
        timeTaken: roundAns?.timeTaken ?? sessEval?.timeSpent ?? 0,
        hintsUsed: roundAns?.hintsUsed ?? 0,
        feedback:
          roundAns?.evaluation?.feedback ||
          sessEval?.feedback ||
          (answered
            ? "Evaluation pending or unavailable."
            : "Question was not answered."),
        strengths:
          roundAns?.evaluation?.strengths || sessEval?.strengths || [],
        improvements:
          roundAns?.evaluation?.improvements || sessEval?.improvements || [],
        categoryScores:
          roundAns?.evaluation?.categoryScores || sessEval?.categoryScores || {},
        missingPoints:
          roundAns?.evaluation?.missingPoints || sessEval?.missingPoints || [],
        modelAnswer: q.expectedAnswer || "",
        tags: q.tags || [],
      };
    });

    const answeredItems = questionFeedback.filter((q) => q.answered);
    const skippedCount = questionFeedback.filter((q) => q.skipped).length;
    const unansweredCount = questionFeedback.filter(
      (q) => !q.answered && !q.skipped,
    ).length;

    const overallScore = avg(answeredItems.map((q) => q.score));
    const grade = calculateGrade(overallScore);
    const completionStatus =
      reason === "expired"
        ? "expired"
        : answeredItems.length < totalQuestionsCount
          ? "partial"
          : "completed";

    const byType = (type) =>
      avg(answeredItems.filter((q) => q.type === type).map((q) => q.score));

    const technicalScore = byType("technical");
    const behavioralScore = byType("behavioral");
    const codingScore = byType("coding");
    const systemDesignScore = byType("system-design");
    const hrScore = byType("hr");

    const communicationScore =
      answeredItems.length > 0 &&
      answeredItems.some((q) => q.categoryScores?.clarity !== undefined)
        ? avg(
            answeredItems
              .filter((q) => q.categoryScores?.clarity !== undefined)
              .map((q) => q.categoryScores.clarity),
          )
        : behavioralScore;
    const problemSolvingScore =
      answeredItems.length > 0 &&
      answeredItems.some((q) => q.categoryScores?.completeness !== undefined)
        ? avg(
            answeredItems
              .filter((q) => q.categoryScores?.completeness !== undefined)
              .map((q) => q.categoryScores.completeness),
          )
        : codingScore || technicalScore;

    // Sync performance metrics onto interview before narrative generation
    interview.status = "completed";
    interview.endTime = now;
    interview.totalDuration = totalDurationSeconds;
    interview.performance = {
      ...(interview.performance || {}),
      overallScore,
      totalQuestions: totalQuestionsCount,
      questionsAnswered: answeredItems.length,
      questionsSkipped: Math.max(0, totalQuestionsCount - answeredItems.length),
      categoryScores: {
        technical: technicalScore || overallScore,
        communication: communicationScore,
        problemSolving: problemSolvingScore,
        coding: codingScore,
        confidence: avg([overallScore, communicationScore]),
      },
    };

    // Attempt AI narrative feedback safely with deterministic fallback
    let narrativeSource = "deterministic_fallback";
    let detailedFeedback =
      (answeredItems.length > 0
        ? resultsGenerator.getFallbackFeedback(interview)
        : null) || {
        overallAssessment:
          answeredItems.length === 0
            ? "No answers were submitted during this session, so no performance score could be generated yet."
            : `Interview completed with an overall practice score of ${overallScore}/100.`,
        strengths: [],
        weaknesses:
          answeredItems.length === 0
            ? ["Complete at least one question to receive detailed feedback."]
            : [],
        keyHighlights: [],
        areasOfConcern: [],
        technicalAnalysis: {},
        behavioralAnalysis: {},
      };
    try {
      if (answeredItems.length > 0 && interview.rounds?.length > 0) {
        const aiNarrative =
          await resultsGenerator.generateDetailedFeedback(interview);
        if (aiNarrative && aiNarrative.overallAssessment) {
          detailedFeedback = aiNarrative;
          narrativeSource = "ai";
        }
      }
    } catch {
      narrativeSource = "deterministic_fallback";
    }

    const details = getInterviewDetails(interview);
    const policyDetails = getInterviewPolicyDetails(interview);
    const certificateData = session
      ? generateCertificate(
          {
            ...session.toObject?.(),
            interviewId: interview,
            userId: interview.userId,
          },
          { overallScore },
        )
      : {
          certificateId: `CERT-${interview._id.toString().slice(0, 8).toUpperCase()}`,
          issuedAt: now,
          validUntil: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000),
          userName: interview.userId?.name || "Candidate",
          interviewType: details.interviewType,
          domain: interview.config?.domain || "General",
          score: overallScore,
          grade,
        };

    const avgTime = avg(answeredItems.map((q) => q.timeTaken));
    const correctAnswers = answeredItems.filter((q) => q.score >= 80).length;
    const partialAnswers = answeredItems.filter(
      (q) => q.score >= 50 && q.score < 80,
    ).length;
    const incorrectAnswers = answeredItems.filter((q) => q.score < 50).length;

    const canonicalResults = {
      summary: {
        overallScore,
        grade,
        percentile: null,
        passed: overallScore >= 60,
        totalQuestions: totalQuestionsCount,
        questionsAnswered: answeredItems.length,
        questionsSkipped: Math.max(0, totalQuestionsCount - answeredItems.length),
        correctAnswers,
        partialAnswers,
        incorrectAnswers,
        averageTimePerQuestion: avgTime,
        totalHintsUsed: interview.performance?.hintsUsed || 0,
        timeTaken: totalDurationSeconds,
        completionStatus,
        pendingEvaluations,
        isPracticeFeedbackOnly: true,
      },
      categoryBreakdown: {
        technical: {
          score: technicalScore || overallScore,
          questionsAnswered: answeredItems.filter((q) => q.type === "technical")
            .length,
          strengths: (detailedFeedback.strengths || []).slice(0, 3),
          weaknesses: (detailedFeedback.weaknesses || []).slice(0, 3),
        },
        communication: {
          score: communicationScore,
          clarity: communicationScore,
          articulation: communicationScore,
          confidence: avg([overallScore, communicationScore]),
        },
        problemSolving: {
          score: problemSolvingScore,
        },
        coding: {
          score: codingScore,
          questionsAnswered: answeredItems.filter((q) => q.type === "coding")
            .length,
        },
        behavioral: {
          score: behavioralScore,
        },
        systemDesign: {
          score: systemDesignScore,
        },
        hr: {
          score: hrScore,
        },
      },
      detailedFeedback: {
        overallAssessment: detailedFeedback.overallAssessment || "",
        strengths: detailedFeedback.strengths || [],
        weaknesses: detailedFeedback.weaknesses || [],
        keyHighlights: detailedFeedback.keyHighlights || [],
        areasOfConcern: detailedFeedback.areasOfConcern || [],
        technicalAnalysis: detailedFeedback.technicalAnalysis || {},
        behavioralAnalysis: detailedFeedback.behavioralAnalysis || {},
      },
      improvementPlan: {
        shortTerm: detailedFeedback.shortTermGoals || [],
        mediumTerm: detailedFeedback.mediumTermGoals || [],
        longTerm: detailedFeedback.longTermGoals || [],
        recommendedCourses: detailedFeedback.recommendedCourses || [],
        practiceResources: detailedFeedback.practiceResources || [],
      },
      questionAnalysis: questionFeedback,
      performanceChart: questionFeedback.map((q) => ({
        questionNumber: q.questionNumber,
        score: q.score,
        timeTaken: q.timeTaken,
        avgScore: overallScore,
      })),
      codingExecutionResults: codingExecutions,
      certificateData,
    };

    if (typeof interview.save === "function") {
      await interview.save();
    }
    if (typeof Interview.findByIdAndUpdate === "function") {
      try {
        await Interview.findByIdAndUpdate(
          interview._id,
          {
            $set: {
              status: "completed",
              endTime: now,
              totalDuration: totalDurationSeconds,
              "performance.overallScore": overallScore,
              "performance.questionsAnswered": answeredItems.length,
              "performance.totalQuestions": totalQuestionsCount,
              "performance.categoryScores.technical": technicalScore || overallScore,
              "performance.categoryScores.coding": codingScore,
              "performance.categoryScores.communication": communicationScore,
              "performance.categoryScores.problemSolving": problemSolvingScore,
              results: canonicalResults,
            },
          },
          { new: true },
        );
      } catch {
        // Ignore if mocked or cast fails on non-ObjectId test IDs
      }
    }

    let reportDoc = null;
    try {
      reportDoc = await InterviewReport.findOneAndUpdate(
        { interviewId: interview._id },
        {
          $set: {
            interviewId: interview._id,
            sessionId: session?._id || null,
            userId: interview.userId?._id || userId,
            status: "ready",
            isPracticeFeedbackOnly: true,
            overview: {
              domain: interview.config?.domain,
              subDomain: interview.config?.subDomain,
              interviewType: details.interviewType,
              difficulty: details.difficulty,
              mode: policyDetails.mode,
              targetCompany: details.targetCompany,
              startedAt,
              completedAt: now,
              totalDurationSeconds,
              completionStatus,
            },
            overallPerformance: {
              overallScore,
              grade,
              passed: overallScore >= 60,
              totalQuestions: questions.length,
              questionsAnswered: answeredItems.length,
              questionsSkipped: skippedCount + unansweredCount,
              correctAnswers,
              partialAnswers,
              incorrectAnswers,
              averageTimePerQuestionSeconds: avgTime,
              pendingEvaluations,
            },
            categoryScores: {
              technical: technicalScore,
              behavioral: behavioralScore,
              coding: codingScore,
              systemDesign: systemDesignScore,
              hr: hrScore,
              communication: communicationScore,
              problemSolving: problemSolvingScore,
            },
            questionFeedback,
            strengths: detailedFeedback.strengths || [],
            weaknesses: detailedFeedback.weaknesses || [],
            technicalKnowledge: {
              score: technicalScore || overallScore,
              summary: detailedFeedback.technicalAnalysis?.coreConcepts || "",
            },
            communicationAssessment: {
              score: communicationScore,
              summary: detailedFeedback.behavioralAnalysis?.communication || "",
            },
            problemSolvingAssessment: {
              score: problemSolvingScore,
              summary:
                detailedFeedback.technicalAnalysis?.problemSolvingApproach || "",
            },
            recommendedLearningAreas: detailedFeedback.shortTermGoals || [],
            suggestedPracticeQuestions: questionFeedback
              .filter((q) => q.score < 70)
              .map((q) => q.question)
              .slice(0, 5),
            codingExecutionResults: codingExecutions,
            narrativeSource,
            canonicalResults,
            certificateData,
            generatedAt: now,
            error: null,
          },
        },
        { upsert: true, new: true },
      );
    } catch {
      reportDoc = null;
    }

    if (session) {
      const targetLifecycle =
        reason === "expired"
          ? LIFECYCLE_STATES.EXPIRED
          : LIFECYCLE_STATES.COMPLETED;
      const sessionUpdateSet = {
        sessionStatus: "completed",
        lifecycleState: targetLifecycle,
        overallScore,
        technicalScore: Math.round(technicalScore / 10),
        codingScore: Math.round(codingScore / 10),
        communicationScore: Math.round(communicationScore / 10),
        problemSolvingScore: Math.round(problemSolvingScore / 10),
        "stats.totalQuestions": totalQuestionsCount,
        "stats.questionsAnswered": answeredItems.length,
        "stats.questionsSkipped": Math.max(
          0,
          totalQuestionsCount - answeredItems.length,
        ),
      };
      if (typeof InterviewSession.findByIdAndUpdate === "function") {
        try {
          const upd = InterviewSession.findByIdAndUpdate(
            session._id,
            {
              $set: sessionUpdateSet,
              $unset: { disconnectExpiresAt: 1 },
            },
            { new: true },
          );
          if (typeof upd?.populate === "function") {
            await upd.populate("interviewId");
          } else {
            await upd;
          }
        } catch {
          // Fallback below
        }
      }
      try {
        await transitionSessionState({
          session,
          userId,
          toState: targetLifecycle,
          actor: "system",
          eventType: "INTERVIEW_COMPLETED",
          metadata: {
            overallScore,
            completionStatus,
            narrativeSource,
          },
          correlationId,
          extraSet: sessionUpdateSet,
          extraUnset: { disconnectExpiresAt: 1 },
        });
      } catch {
        // Already updated above
      }
    }

    await recordInterviewEvent({
      interviewId: interview._id,
      sessionId: session?._id || null,
      userId: interview.userId?._id || userId,
      correlationId,
      eventType: "REPORT_GENERATED",
      actor: "system",
      metadata: {
        reportId: reportDoc?._id || null,
        overallScore,
        completionStatus,
      },
    });

    return {
      alreadyCompleted: false,
      interview,
      session,
      report: reportDoc,
      results: canonicalResults,
    };
  }
}

export default new InterviewCompletionService();
