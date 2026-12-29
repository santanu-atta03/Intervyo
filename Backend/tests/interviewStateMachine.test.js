import { jest } from "@jest/globals";

const eventCreate = jest.fn(async (doc) => doc);
const sessionFindOneAndUpdate = jest.fn();

jest.unstable_mockModule("../models/InterviewEvent.model.js", () => ({
  INTERVIEW_LIFECYCLE_STATES: [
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
  ],
  default: { create: (...args) => eventCreate(...args) },
}));

jest.unstable_mockModule("../models/InterviewSession.js", () => ({
  default: {
    findOneAndUpdate: (...args) => sessionFindOneAndUpdate(...args),
  },
}));

const {
  LIFECYCLE_STATES,
  InvalidStateTransitionError,
  assertTransition,
  canTransition,
  transitionSessionState,
} = await import("../services/interviewStateMachine.js");

describe("Interview State Machine", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("allows valid lifecycle transitions", () => {
    expect(
      canTransition(LIFECYCLE_STATES.CREATED, LIFECYCLE_STATES.READY),
    ).toBe(true);
    expect(
      canTransition(LIFECYCLE_STATES.THINKING, LIFECYCLE_STATES.ANSWERING),
    ).toBe(true);
    expect(
      canTransition(LIFECYCLE_STATES.SUBMITTING, LIFECYCLE_STATES.EVALUATING),
    ).toBe(true);
    expect(
      canTransition(LIFECYCLE_STATES.COMPLETING, LIFECYCLE_STATES.COMPLETED),
    ).toBe(true);
  });

  test("rejects invalid transitions and transitions out of terminal states", () => {
    expect(() =>
      assertTransition(LIFECYCLE_STATES.CREATED, LIFECYCLE_STATES.COMPLETED),
    ).toThrow(InvalidStateTransitionError);

    expect(() =>
      assertTransition(LIFECYCLE_STATES.COMPLETED, LIFECYCLE_STATES.ANSWERING),
    ).toThrow(InvalidStateTransitionError);

    expect(() =>
      assertTransition(LIFECYCLE_STATES.EXPIRED, LIFECYCLE_STATES.IN_PROGRESS),
    ).toThrow(InvalidStateTransitionError);
  });

  test("performs atomic transition and records audit event", async () => {
    const session = {
      _id: "sess-1",
      interviewId: "int-1",
      userId: "user-1",
      lifecycleState: LIFECYCLE_STATES.READY,
      sessionStatus: "active",
    };
    sessionFindOneAndUpdate.mockResolvedValue({
      ...session,
      lifecycleState: LIFECYCLE_STATES.STARTING,
    });

    const result = await transitionSessionState({
      session,
      userId: "user-1",
      toState: LIFECYCLE_STATES.STARTING,
      actor: "candidate",
      eventType: "START_REQUESTED",
    });

    expect(result.transitioned).toBe(true);
    expect(result.toState).toBe(LIFECYCLE_STATES.STARTING);
    expect(eventCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        interviewId: "int-1",
        sessionId: "sess-1",
        fromState: LIFECYCLE_STATES.READY,
        toState: LIFECYCLE_STATES.STARTING,
        eventType: "START_REQUESTED",
      }),
    );
  });

  test("throws when concurrent update wins the atomic transition", async () => {
    const session = {
      _id: "sess-1",
      interviewId: "int-1",
      userId: "user-1",
      lifecycleState: LIFECYCLE_STATES.ANSWERING,
    };
    sessionFindOneAndUpdate.mockResolvedValue(null);

    await expect(
      transitionSessionState({
        session,
        userId: "user-1",
        toState: LIFECYCLE_STATES.SUBMITTING,
      }),
    ).rejects.toThrow(InvalidStateTransitionError);
  });
});
