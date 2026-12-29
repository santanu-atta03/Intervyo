import {
  computeOverallDeadline,
  computeQuestionTimingPlan,
  getTimerPolicy,
  startAnswerWindow,
  validateSubmissionTiming,
} from "../services/interviewTimer.service.js";

describe("Server-authoritative interview timers", () => {
  test("applies timer policies correctly", () => {
    expect(getTimerPolicy({ timerPolicy: "strict" }).allowLateSubmission).toBe(false);
    expect(getTimerPolicy({ timerPolicy: "relaxed" }).allowLateSubmission).toBe(true);
    expect(getTimerPolicy({ mode: "assessment" }).name).toBe("strict");
  });

  test("computes overall deadline with relaxed multiplier", () => {
    const startTime = new Date("2026-01-01T10:00:00.000Z");
    const deadline = computeOverallDeadline({
      startTime,
      config: { duration: 20, timerPolicy: "relaxed" },
    });
    // 20 min * 1.25 = 25 min
    expect(deadline.toISOString()).toBe("2026-01-01T10:25:00.000Z");
  });

  test("separates thinking time from answer duration", () => {
    const deliveredAt = new Date("2026-01-01T10:00:00.000Z");
    const interview = {
      startTime: deliveredAt,
      config: { duration: 30, timerPolicy: "standard" },
    };
    const plan = computeQuestionTimingPlan({
      question: {
        questionId: "q1",
        type: "technical",
        metadata: { timeLimit: 120 },
      },
      questionIndex: 0,
      interview,
      deliveredAt,
    });

    expect(plan.thinkingDurationSeconds).toBe(10);
    expect(plan.answerDurationSeconds).toBe(120);
    expect(plan.thinkingEndsAt.toISOString()).toBe("2026-01-01T10:00:10.000Z");
    expect(plan.answerDeadlineAt.toISOString()).toBe("2026-01-01T10:02:10.000Z");
  });

  test("caps answer deadline at overall interview deadline", () => {
    const startTime = new Date("2026-01-01T10:00:00.000Z");
    const interview = {
      startTime,
      deadlineAt: new Date("2026-01-01T10:01:00.000Z"),
      config: { duration: 1, timerPolicy: "standard" },
    };

    const updated = startAnswerWindow({
      currentQuestionState: { answerDurationSeconds: 180 },
      interview,
      startedAt: new Date("2026-01-01T10:00:20.000Z"),
    });

    expect(updated.answerDeadlineAt.toISOString()).toBe(
      "2026-01-01T10:01:00.000Z",
    );
  });

  test("rejects submissions past overall or question deadline in standard mode", () => {
    const startTime = new Date("2026-01-01T10:00:00.000Z");
    const interview = {
      startTime,
      deadlineAt: new Date("2026-01-01T10:30:00.000Z"),
      config: { duration: 30, timerPolicy: "standard" },
    };
    const session = {
      currentQuestionState: {
        answerStartedAt: new Date("2026-01-01T10:01:00.000Z"),
        answerDeadlineAt: new Date("2026-01-01T10:03:00.000Z"),
      },
    };

    const onTime = validateSubmissionTiming({
      session,
      interview,
      submittedAt: new Date("2026-01-01T10:02:30.000Z"),
    });
    expect(onTime.allowed).toBe(true);
    expect(onTime.actualAnswerDurationSeconds).toBe(90);

    const expiredQuestion = validateSubmissionTiming({
      session,
      interview,
      submittedAt: new Date("2026-01-01T10:03:20.000Z"),
    });
    expect(expiredQuestion.allowed).toBe(false);
    expect(expiredQuestion.expiredQuestion).toBe(true);

    const expiredOverall = validateSubmissionTiming({
      session,
      interview,
      submittedAt: new Date("2026-01-01T10:31:00.000Z"),
    });
    expect(expiredOverall.allowed).toBe(false);
    expect(expiredOverall.expiredOverall).toBe(true);
  });
});
