import InterviewEvent, {
  INTERVIEW_LIFECYCLE_STATES,
} from "../models/InterviewEvent.model.js";
import InterviewSession from "../models/InterviewSession.js";

export const LIFECYCLE_STATES = Object.freeze(
  INTERVIEW_LIFECYCLE_STATES.reduce((acc, state) => {
    acc[state] = state;
    return acc;
  }, {}),
);

export const TERMINAL_STATES = new Set([
  LIFECYCLE_STATES.COMPLETED,
  LIFECYCLE_STATES.EXPIRED,
  LIFECYCLE_STATES.FAILED,
]);

export const ALLOWED_TRANSITIONS = Object.freeze({
  CREATED: ["READY", "STARTING", "FAILED", "EXPIRED"],
  READY: ["STARTING", "IN_PROGRESS", "COMPLETING", "EXPIRED", "FAILED"],
  STARTING: ["IN_PROGRESS", "QUESTION_LOADING", "READY", "FAILED", "EXPIRED"],
  IN_PROGRESS: [
    "QUESTION_LOADING",
    "THINKING",
    "ANSWERING",
    "PAUSED",
    "RECONNECTING",
    "INTERRUPTED",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  QUESTION_LOADING: [
    "THINKING",
    "ANSWERING",
    "PAUSED",
    "RECONNECTING",
    "INTERRUPTED",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  THINKING: [
    "ANSWERING",
    "RECORDING",
    "SUBMITTING",
    "PAUSED",
    "RECONNECTING",
    "INTERRUPTED",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  ANSWERING: [
    "RECORDING",
    "SUBMITTING",
    "PAUSED",
    "RECONNECTING",
    "INTERRUPTED",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  RECORDING: [
    "ANSWERING",
    "SUBMITTING",
    "PAUSED",
    "RECONNECTING",
    "INTERRUPTED",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  SUBMITTING: [
    "EVALUATING",
    "ANSWERING",
    "QUESTION_COMPLETED",
    "RECONNECTING",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  EVALUATING: [
    "FOLLOW_UP_PENDING",
    "QUESTION_COMPLETED",
    "QUESTION_LOADING",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  FOLLOW_UP_PENDING: [
    "QUESTION_LOADING",
    "THINKING",
    "ANSWERING",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  QUESTION_COMPLETED: [
    "QUESTION_LOADING",
    "THINKING",
    "ANSWERING",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  PAUSED: [
    "IN_PROGRESS",
    "THINKING",
    "ANSWERING",
    "RECONNECTING",
    "INTERRUPTED",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  RECONNECTING: [
    "IN_PROGRESS",
    "QUESTION_LOADING",
    "THINKING",
    "ANSWERING",
    "PAUSED",
    "INTERRUPTED",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  INTERRUPTED: [
    "IN_PROGRESS",
    "THINKING",
    "ANSWERING",
    "PAUSED",
    "RECONNECTING",
    "COMPLETING",
    "EXPIRED",
    "FAILED",
  ],
  COMPLETING: ["COMPLETED", "EXPIRED", "FAILED"],
  COMPLETED: [],
  EXPIRED: [],
  FAILED: [],
});

export class InvalidStateTransitionError extends Error {
  constructor(fromState, toState, reason = "") {
    super(
      `Invalid interview state transition from ${fromState} to ${toState}${reason ? `: ${reason}` : ""}`,
    );
    this.name = "InvalidStateTransitionError";
    this.fromState = fromState;
    this.toState = toState;
  }
}

export function canTransition(fromState, toState) {
  if (!fromState || !toState) return false;
  if (fromState === toState) return !TERMINAL_STATES.has(fromState);
  const allowed = ALLOWED_TRANSITIONS[fromState];
  return Array.isArray(allowed) && allowed.includes(toState);
}

export function assertTransition(fromState, toState) {
  if (TERMINAL_STATES.has(fromState)) {
    throw new InvalidStateTransitionError(
      fromState,
      toState,
      "Cannot transition out of a terminal state.",
    );
  }
  if (!canTransition(fromState, toState)) {
    throw new InvalidStateTransitionError(fromState, toState);
  }
}

export function sessionStatusForLifecycle(lifecycleState) {
  if (lifecycleState === LIFECYCLE_STATES.COMPLETED) return "completed";
  if (
    lifecycleState === LIFECYCLE_STATES.EXPIRED ||
    lifecycleState === LIFECYCLE_STATES.FAILED
  ) {
    return "abandoned";
  }
  return "active";
}

export async function recordInterviewEvent({
  interviewId,
  sessionId = null,
  userId,
  correlationId = null,
  eventType,
  fromState = null,
  toState = null,
  actor = "system",
  questionIndex = null,
  questionId = null,
  metadata = {},
}) {
  try {
    if (typeof InterviewEvent?.create !== "function") return null;
    return await InterviewEvent.create({
      interviewId,
      sessionId,
      userId,
      correlationId,
      eventType,
      fromState,
      toState,
      actor,
      questionIndex,
      questionId,
      metadata,
      timestamp: new Date(),
    });
  } catch {
    // Audit logging must not crash active interview flow if event store is mocked/degraded.
    return null;
  }
}

export async function transitionSessionState({
  session,
  sessionId,
  userId,
  toState,
  actor = "system",
  eventType = "STATE_TRANSITION",
  questionIndex = null,
  questionId = null,
  metadata = {},
  correlationId = null,
  extraSet = {},
  extraUnset = {},
}) {
  const targetSession =
    session ||
    (typeof InterviewSession?.findOne === "function"
      ? await InterviewSession.findOne({ _id: sessionId, userId })
      : null);

  if (!targetSession) {
    throw new Error("Interview session not found");
  }

  const fromState =
    targetSession.lifecycleState ||
    (targetSession.sessionStatus === "completed"
      ? LIFECYCLE_STATES.COMPLETED
      : LIFECYCLE_STATES.IN_PROGRESS);

  if (fromState === toState && TERMINAL_STATES.has(fromState)) {
    return { session: targetSession, transitioned: false, fromState, toState };
  }

  assertTransition(fromState, toState);

  const nextSessionStatus = sessionStatusForLifecycle(toState);
  const updateQuery = {
    $set: {
      lifecycleState: toState,
      sessionStatus: nextSessionStatus,
      ...extraSet,
    },
  };
  if (Object.keys(extraUnset).length > 0) {
    updateQuery.$unset = extraUnset;
  }

  let updatedSession = targetSession;
  if (typeof InterviewSession?.findOneAndUpdate === "function") {
    const atomic = await InterviewSession.findOneAndUpdate(
      {
        _id: targetSession._id,
        ...(userId ? { userId } : {}),
        $or: [
          { lifecycleState: fromState },
          { lifecycleState: { $exists: false } },
          { lifecycleState: null },
        ],
      },
      updateQuery,
      { new: true },
    );

    if (!atomic) {
      throw new InvalidStateTransitionError(
        fromState,
        toState,
        "Concurrent state update detected.",
      );
    }
    updatedSession = atomic;
  } else {
    targetSession.lifecycleState = toState;
    targetSession.sessionStatus = nextSessionStatus;
    Object.assign(targetSession, extraSet);
  }

  await recordInterviewEvent({
    interviewId: updatedSession.interviewId?._id || updatedSession.interviewId,
    sessionId: updatedSession._id,
    userId: updatedSession.userId || userId,
    correlationId: correlationId || updatedSession.correlationId || null,
    eventType,
    fromState,
    toState,
    actor,
    questionIndex,
    questionId,
    metadata,
  });

  return {
    session: updatedSession,
    transitioned: true,
    fromState,
    toState,
  };
}
