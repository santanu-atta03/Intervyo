const POLICY_MULTIPLIERS = {
  strict: {
    overallMultiplier: 1.0,
    thinkingSeconds: 5,
    answerMultiplier: 1.0,
    networkGraceMs: 2000,
    allowLateSubmission: false,
  },
  standard: {
    overallMultiplier: 1.0,
    thinkingSeconds: 10,
    answerMultiplier: 1.0,
    networkGraceMs: 5000,
    allowLateSubmission: false,
  },
  relaxed: {
    overallMultiplier: 1.25,
    thinkingSeconds: 15,
    answerMultiplier: 1.5,
    networkGraceMs: 10000,
    allowLateSubmission: true,
  },
};

export function getTimerPolicy(config = {}) {
  const requested = config?.timerPolicy;
  if (requested && POLICY_MULTIPLIERS[requested]) {
    return { name: requested, ...POLICY_MULTIPLIERS[requested] };
  }
  if (config?.mode === "assessment") {
    return { name: "strict", ...POLICY_MULTIPLIERS.strict };
  }
  return { name: "standard", ...POLICY_MULTIPLIERS.standard };
}

export function computeOverallDeadline(interview) {
  if (interview?.deadlineAt) {
    return new Date(interview.deadlineAt);
  }
  const policy = getTimerPolicy(interview?.config);
  const startedAt = interview?.startTime || interview?.createdAt || Date.now();
  const baseDurationMinutes = Math.max(
    1,
    Number(interview?.config?.duration ?? interview?.duration) || 30,
  );
  const effectiveMs = Math.round(
    baseDurationMinutes * 60 * 1000 * policy.overallMultiplier,
  );
  return new Date(new Date(startedAt).getTime() + effectiveMs);
}

export function computeQuestionTimingPlan({
  question,
  questionIndex,
  interview,
  deliveredAt = new Date(),
}) {
  const policy = getTimerPolicy(interview?.config);
  const overallDeadline = computeOverallDeadline(interview);
  const isCoding =
    question?.type === "coding" || question?.requiresCode === true;

  const baseAnswerSeconds = Math.max(
    30,
    Number(question?.metadata?.timeLimit) || (isCoding ? 300 : 120),
  );
  const answerDurationSeconds = Math.round(
    baseAnswerSeconds * policy.answerMultiplier,
  );
  const thinkingDurationSeconds = isCoding ? 0 : policy.thinkingSeconds;

  const delivered = new Date(deliveredAt);
  const thinkingEndsAt = new Date(
    delivered.getTime() + thinkingDurationSeconds * 1000,
  );

  // Answer window starts after thinking (or when audio finishes if client signals).
  const initialAnswerStart = thinkingEndsAt;
  const uncappedDeadline = new Date(
    initialAnswerStart.getTime() + answerDurationSeconds * 1000,
  );
  const answerDeadlineAt =
    uncappedDeadline > overallDeadline ? overallDeadline : uncappedDeadline;

  return {
    questionIndex,
    questionId: question?.questionId || null,
    questionType: question?.type || "technical",
    requiresCode: isCoding,
    deliveredAt: delivered,
    thinkingDurationSeconds,
    thinkingEndsAt,
    answerStartedAt: initialAnswerStart,
    answerDeadlineAt,
    answerDurationSeconds,
    submittedAt: null,
    evaluatedAt: null,
  };
}

export function startAnswerWindow({
  currentQuestionState,
  interview,
  startedAt = new Date(),
}) {
  const overallDeadline = computeOverallDeadline(interview);
  const start = new Date(startedAt);
  const durationSeconds = Math.max(
    15,
    Number(currentQuestionState?.answerDurationSeconds) || 120,
  );
  const uncapped = new Date(start.getTime() + durationSeconds * 1000);
  const answerDeadlineAt =
    uncapped > overallDeadline ? overallDeadline : uncapped;

  return {
    ...currentQuestionState,
    answerStartedAt: start,
    answerDeadlineAt,
  };
}

export function validateSubmissionTiming({
  session,
  interview,
  submittedAt = new Date(),
}) {
  const policy = getTimerPolicy(interview?.config);
  const nowMs = new Date(submittedAt).getTime();
  const overallDeadline = computeOverallDeadline(interview);

  if (nowMs > overallDeadline.getTime() + policy.networkGraceMs) {
    return {
      allowed: false,
      expiredOverall: true,
      lateSubmission: true,
      reason: "The overall interview deadline has passed.",
    };
  }

  const qState = session?.currentQuestionState;
  const answerDeadlineMs = qState?.answerDeadlineAt
    ? new Date(qState.answerDeadlineAt).getTime()
    : null;

  const isPastQuestionDeadline =
    answerDeadlineMs !== null &&
    nowMs > answerDeadlineMs + policy.networkGraceMs;

  if (isPastQuestionDeadline && !policy.allowLateSubmission) {
    return {
      allowed: false,
      expiredOverall: false,
      expiredQuestion: true,
      lateSubmission: true,
      reason: "The time limit for this question has expired.",
    };
  }

  const answerStartMs = qState?.answerStartedAt
    ? new Date(qState.answerStartedAt).getTime()
    : qState?.deliveredAt
      ? new Date(qState.deliveredAt).getTime()
      : null;

  const actualAnswerDurationSeconds = answerStartMs
    ? Math.max(0, Math.round((nowMs - answerStartMs) / 1000))
    : 0;

  return {
    allowed: true,
    expiredOverall: false,
    expiredQuestion: false,
    lateSubmission: Boolean(isPastQuestionDeadline),
    actualAnswerDurationSeconds,
  };
}
