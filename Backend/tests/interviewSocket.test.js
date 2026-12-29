import { jest } from "@jest/globals";

const interview = {
  _id: "interview-1",
  status: "in-progress",
  config: {
    subDomain: "Node.js",
    difficulty: "easy",
    duration: 15,
    interviewType: "technical",
  },
  customQuestionsList: [],
  rounds: [
    {
      questions: [
        {
          questionId: "question-1",
          question: "Explain closures.",
          type: "technical",
          difficulty: "easy",
          expectedAnswer: "Closures retain access to lexical scope.",
          evaluationCriteria: ["Accuracy", "Clarity"],
        },
        {
          questionId: "question-2",
          question: "Describe a project challenge.",
          type: "behavioral",
          difficulty: "easy",
          expectedAnswer: "Use the STAR method.",
          evaluationCriteria: ["Relevance", "Structure"],
        },
      ],
      answers: [],
    },
  ],
  performance: {
    overallScore: 0,
    questionsAnswered: 0,
    categoryScores: { technical: 0, communication: 0 },
  },
  save: jest.fn(async () => {}),
};
const session = {
  _id: "session-1",
  interviewId: interview,
  sessionStatus: "active",
  conversation: [],
  questionEvaluations: [],
  submissionLocks: [],
  codeSubmissions: [],
  populate: jest.fn(async () => session),
  save: jest.fn(async () => {}),
};
const interviewFindOne = jest.fn();
const sessionFindOne = jest.fn();
const sessionFindOneAndUpdate = jest.fn();
const evaluateAnswer = jest.fn();
const evaluateReferenceAnswer = jest.fn();
const executeQuestionCode = jest.fn();

jest.unstable_mockModule("../models/Interview.model.js", () => ({
  default: { findOne: interviewFindOne },
}));

jest.unstable_mockModule("../services/codeExecution.service.js", () => ({
  CodeExecutionUnavailableError: class CodeExecutionUnavailableError extends Error {},
  executeQuestionCode: (...args) => executeQuestionCode(...args),
}));

jest.unstable_mockModule("../models/InterviewSession.js", () => ({
  default: {
    findOne: sessionFindOne,
    findOneAndUpdate: (...args) => sessionFindOneAndUpdate(...args),
  },
}));

jest.unstable_mockModule("../config/openai.js", () => ({
  evaluateAnswer,
  generateNextQuestion: jest.fn(async () => {
    throw new Error("AI service unavailable");
  }),
}));

jest.unstable_mockModule("../services/answerEvaluator.js", () => ({
  default: {
    evaluateAnswer: (...args) => evaluateReferenceAnswer(...args),
  },
}));

jest.unstable_mockModule("../config/elevenlabs.js", () => ({
  textToSpeech: jest.fn(async () => null),
}));

jest.unstable_mockModule("../services/gamification.service.js", () => ({
  calculateXP: jest.fn(),
  checkAndAwardBadges: jest.fn(),
  updateUserStreak: jest.fn(),
}));

const { default: attachInterviewSocket } = await import(
  "../sockets/InterviewSocket.js"
);

describe("interview socket startup", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    session.conversation = [];
    session.questionEvaluations = [];
    session.submissionLocks = [];
    session.codeSubmissions = [];
    session.adaptiveFollowUpsAsked = 0;
    session.disconnectExpiresAt = null;
    session.stats = { totalTimeSpent: 0, questionsAnswered: 0 };
    session.sessionStatus = "active";
    interview.status = "in-progress";
    interview.deadlineAt = undefined;
    interview.rounds[0].answers = [];
    interview.rounds[0].questions = [
      {
        questionId: "question-1",
        question: "Explain closures.",
        type: "technical",
        difficulty: "easy",
        expectedAnswer: "Closures retain access to lexical scope.",
        evaluationCriteria: ["Accuracy", "Clarity"],
      },
      {
        questionId: "question-2",
        question: "Describe a project challenge.",
        type: "behavioral",
        difficulty: "easy",
        expectedAnswer: "Use the STAR method.",
        evaluationCriteria: ["Relevance", "Structure"],
      },
    ];
    interview.performance = {
      overallScore: 0,
      questionsAnswered: 0,
      categoryScores: { technical: 0, communication: 0 },
    };
    interviewFindOne.mockResolvedValue(interview);
    sessionFindOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue(session),
    });
    sessionFindOneAndUpdate.mockImplementation(async (filter, update) => {
      if (update.$push?.submissionLocks) {
        const index = update.$push.submissionLocks.questionIndex;
        const hasEvaluation = session.questionEvaluations.some(
          (item) => item.questionNumber === index + 1,
        );
        const hasLock = session.submissionLocks.some(
          (item) => item.questionIndex === index && item.status === "processing",
        );
        if (hasEvaluation || hasLock) return null;
        session.submissionLocks.push(update.$push.submissionLocks);
        return session;
      }

      if (update.$pull?.submissionLocks) {
        session.submissionLocks = session.submissionLocks.filter(
          (item) =>
            item.questionIndex !== update.$pull.submissionLocks.questionIndex ||
            item.idempotencyKey !== update.$pull.submissionLocks.idempotencyKey,
        );
        return session;
      }

      if (update.$set?.disconnectExpiresAt) {
        if (session.sessionStatus !== "active") return null;
        session.disconnectExpiresAt = update.$set.disconnectExpiresAt;
        return session;
      }

      if (update.$set?.sessionStatus === "completed") {
        if (session.sessionStatus === "completed") return null;
        session.sessionStatus = "completed";
        session.disconnectExpiresAt = null;
        return session;
      }

      if (update.$unset?.disconnectExpiresAt) {
        if (session.sessionStatus !== "active") return null;
        session.disconnectExpiresAt = null;
        return session;
      }

      return null;
    });
    evaluateReferenceAnswer.mockResolvedValue({
      overallScore: 80,
      feedback: "Clear answer",
      strengths: ["Communication"],
      improvements: ["Add examples"],
      categoryScores: { accuracy: 80, clarity: 80, completeness: 80, depth: 80 },
      isComplete: true,
      missingPoints: [],
      needsFollowUp: false,
      recommendedFollowUp: null,
    });
    executeQuestionCode.mockResolvedValue({
      executionStatus: "completed",
      stdout: "actual output",
      stderr: "",
      testsPassed: 1,
      totalTests: 1,
      results: [{ passed: true, status: "completed", stdout: "actual output" }],
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("speaks only the first question selected for the interview", async () => {
    const socketHandlers = new Map();
    const emittedMessages = [];
    const socket = {
      id: "socket-1",
      data: { userId: "user-1" },
      on: jest.fn((event, handler) => socketHandlers.set(event, handler)),
      emit: jest.fn((event, payload) => {
        if (event === "ai-message") emittedMessages.push(payload);
      }),
      join: jest.fn(),
    };
    const io = {
      use: jest.fn(),
      on: jest.fn((event, handler) => {
        if (event === "connection") handler(socket);
      }),
      to: jest.fn(),
    };

    attachInterviewSocket(io);
    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
    });
    await jest.advanceTimersByTimeAsync(3000);

    expect(emittedMessages.map(({ type }) => type)).toEqual(["question"]);
    expect(emittedMessages[0]).toMatchObject({
      message: "Explain closures.",
      questionType: "technical",
      questionIndex: 0,
      requiresCode: false,
      answerTimeLimitSeconds: 120,
    });
    expect(session.save).toHaveBeenCalled();
  });

  test("evaluates the transcript against the stored reference answer", async () => {
    evaluateReferenceAnswer.mockResolvedValue({
      overallScore: 80,
      feedback: "Clear answer",
      strengths: ["Communication"],
      improvements: ["Add examples"],
      categoryScores: { accuracy: 80, clarity: 80, completeness: 80, depth: 80 },
    });

    const socketHandlers = new Map();
    const emittedMessages = [];
    const socket = {
      id: "socket-1",
      data: { userId: "user-1" },
      on: jest.fn((event, handler) => socketHandlers.set(event, handler)),
      emit: jest.fn((event, payload) => {
        if (event === "ai-message") emittedMessages.push(payload);
      }),
      join: jest.fn(),
    };
    const io = {
      use: jest.fn(),
      on: jest.fn((event, handler) => {
        if (event === "connection") handler(socket);
      }),
      to: jest.fn(),
    };

    attachInterviewSocket(io);
    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
      paused: false,
    });
    await jest.advanceTimersByTimeAsync(3000);

    const firstQuestion = emittedMessages.find(
      ({ type }) => type === "question",
    );
    expect(firstQuestion).toBeDefined();

    await socketHandlers.get("candidate-answer")(
      {
        sessionId: session._id,
        interviewId: interview._id,
        answer: "I solved this by measuring the issue and improving the system.",
        questionIndex: firstQuestion.questionIndex,
      },
      jest.fn(),
    );

    const questions = emittedMessages.filter(({ type }) => type === "question");
    expect(questions).toHaveLength(2);
    expect(questions[1].questionIndex).toBe(1);
    expect(questions[1].message).toBe("Describe a project challenge.");
    expect(evaluateReferenceAnswer).toHaveBeenCalledTimes(1);
    expect(evaluateReferenceAnswer.mock.calls[0][0].expectedAnswer).toBe(
      "Closures retain access to lexical scope.",
    );
    expect(interview.rounds[0].answers[0].answer).toBe(
      "I solved this by measuring the issue and improving the system.",
    );
  });

  test("opens coding questions and returns real provider execution output", async () => {
    interview.rounds[0].questions = [
      {
        questionId: "coding-question",
        question: "Write a function that doubles a number.",
        type: "coding",
        difficulty: "easy",
        expectedAnswer: "Return the input multiplied by two.",
        codingChallenge: {
          supportedLanguages: ["javascript"],
          visibleTestCases: [{ input: "2", expectedOutput: "4" }],
        },
      },
    ];

    const socketHandlers = new Map();
    const emittedMessages = [];
    const socket = {
      id: "socket-1",
      data: { userId: "user-1" },
      on: jest.fn((event, handler) => socketHandlers.set(event, handler)),
      emit: jest.fn((event, payload) => {
        if (event === "ai-message") emittedMessages.push(payload);
      }),
      join: jest.fn(),
    };
    const io = {
      use: jest.fn(),
      on: jest.fn((event, handler) => {
        if (event === "connection") handler(socket);
      }),
      to: jest.fn(),
    };

    attachInterviewSocket(io);
    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
    });

    const codingQuestion = emittedMessages.find(({ type }) => type === "question");
    expect(codingQuestion).toMatchObject({
      questionType: "coding",
      requiresCode: true,
      codingChallenge: {
        supportedLanguages: ["javascript"],
      },
    });

    const acknowledge = jest.fn();
    await socketHandlers.get("run-code")(
      {
        sessionId: session._id,
        interviewId: interview._id,
        questionIndex: 0,
        code: "console.log(4)",
        language: "javascript",
      },
      acknowledge,
    );

    expect(executeQuestionCode).toHaveBeenCalledWith(
      expect.objectContaining({ language: "javascript" }),
    );
    expect(acknowledge).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({ stdout: "actual output" }),
      }),
    );
  });

  test("completes an expired interview instead of starting another question", async () => {
    interview.deadlineAt = new Date(Date.now() - 1000);
    const socketHandlers = new Map();
    const emittedEvents = [];
    const socket = {
      id: "socket-1",
      data: { userId: "user-1" },
      on: jest.fn((event, handler) => socketHandlers.set(event, handler)),
      emit: jest.fn((event) => emittedEvents.push(event)),
      join: jest.fn(),
    };
    const io = {
      use: jest.fn(),
      on: jest.fn((event, handler) => {
        if (event === "connection") handler(socket);
      }),
      to: jest.fn(),
    };

    attachInterviewSocket(io);
    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
    });
    await jest.advanceTimersByTimeAsync(4000);

    expect(interview.status).toBe("completed");
    expect(session.sessionStatus).toBe("completed");
    expect(emittedEvents).toContain("interview-state");
    expect(emittedEvents).toContain("interview-ended");
    expect(emittedEvents).not.toContain("ai-message");
  });

  test("ends an interview once when the candidate requests completion", async () => {
    sessionFindOne.mockImplementation((filter) =>
      filter.interviewId
        ? { populate: jest.fn().mockResolvedValue(session) }
        : session,
    );
    const socketHandlers = new Map();
    const socket = {
      id: "socket-1",
      data: { userId: "user-1" },
      on: jest.fn((event, handler) => socketHandlers.set(event, handler)),
      emit: jest.fn(),
      join: jest.fn(),
    };
    const io = {
      use: jest.fn(),
      on: jest.fn((event, handler) => {
        if (event === "connection") handler(socket);
      }),
      to: jest.fn(),
    };

    attachInterviewSocket(io);
    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
    });

    const firstAck = jest.fn();
    await socketHandlers.get("end-interview")(
      { sessionId: session._id, interviewId: interview._id },
      firstAck,
    );
    expect(firstAck).toHaveBeenCalledWith({ success: true, message: undefined });
    expect(session.sessionStatus).toBe("completed");

    const secondAck = jest.fn();
    await socketHandlers.get("end-interview")(
      { sessionId: session._id, interviewId: interview._id },
      secondAck,
    );
    expect(secondAck).toHaveBeenCalledWith({ success: true, message: undefined });
  });

  test("persists the disconnect deadline and clears it after reconnect", async () => {
    sessionFindOne.mockImplementation((filter) =>
      filter.interviewId
        ? { populate: jest.fn().mockResolvedValue(session) }
        : session,
    );
    const socketHandlers = new Map();
    const socket = {
      id: "socket-1",
      data: { userId: "user-1" },
      on: jest.fn((event, handler) => socketHandlers.set(event, handler)),
      emit: jest.fn(),
      join: jest.fn(),
    };
    const io = {
      use: jest.fn(),
      on: jest.fn((event, handler) => {
        if (event === "connection") handler(socket);
      }),
      to: jest.fn(),
    };

    attachInterviewSocket(io);
    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
    });
    await socketHandlers.get("disconnect")();

    expect(session.disconnectExpiresAt.getTime()).toBeGreaterThan(Date.now());

    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
    });
    expect(session.disconnectExpiresAt).toBeNull();
    expect(session.sessionStatus).toBe("active");
    expect(socket.emit).not.toHaveBeenCalledWith(
      "error",
      expect.any(Object),
    );
  });

  test("asks a validated, answer-specific follow-up when the rubric requests one", async () => {
    evaluateReferenceAnswer.mockResolvedValue({
      overallScore: 42,
      feedback: "Your answer needs clarification.",
      strengths: ["Identified closures"],
      improvements: ["Explain the lifetime of captured variables"],
      categoryScores: { accuracy: 42, clarity: 45, completeness: 35, depth: 40 },
      isComplete: false,
      missingPoints: ["Explain the retained lexical environment"],
      needsFollowUp: true,
      recommendedFollowUp:
        "What happens to the lexical environment after the outer function returns?",
    });

    const socketHandlers = new Map();
    const emittedMessages = [];
    const socket = {
      id: "socket-1",
      data: { userId: "user-1" },
      on: jest.fn((event, handler) => socketHandlers.set(event, handler)),
      emit: jest.fn((event, payload) => {
        if (event === "ai-message") emittedMessages.push(payload);
      }),
      join: jest.fn(),
    };
    const io = {
      use: jest.fn(),
      on: jest.fn((event, handler) => {
        if (event === "connection") handler(socket);
      }),
      to: jest.fn(),
    };

    attachInterviewSocket(io);
    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
    });
    await jest.advanceTimersByTimeAsync(3000);
    await socketHandlers.get("candidate-answer")(
      {
        sessionId: session._id,
        interviewId: interview._id,
        answer: "A closure remembers variables.",
        questionIndex: 0,
        idempotencyKey: "adaptive-answer",
      },
      jest.fn(),
    );
    await jest.advanceTimersByTimeAsync(3000);

    expect(session.interviewId.rounds[0].questions[1]).toMatchObject({
      question: "What happens to the lexical environment after the outer function returns?",
      type: "technical",
    });
    expect(emittedMessages[1]).toMatchObject({
      type: "question",
      questionIndex: 1,
      message:
        "What happens to the lexical environment after the outer function returns?",
    });
  });

  test("evaluates only one concurrent answer submission for a question", async () => {
    evaluateReferenceAnswer.mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                overallScore: 80,
                feedback: "Clear answer",
                strengths: ["Communication"],
                improvements: ["Add examples"],
                categoryScores: {
                  accuracy: 80,
                  clarity: 80,
                  completeness: 80,
                  depth: 80,
                },
                isComplete: true,
                missingPoints: [],
                needsFollowUp: false,
                recommendedFollowUp: null,
              }),
            20,
          ),
        ),
    );

    const socketHandlers = new Map();
    const socket = {
      id: "socket-1",
      data: { userId: "user-1" },
      on: jest.fn((event, handler) => socketHandlers.set(event, handler)),
      emit: jest.fn(),
      join: jest.fn(),
    };
    const io = {
      use: jest.fn(),
      on: jest.fn((event, handler) => {
        if (event === "connection") handler(socket);
      }),
      to: jest.fn(),
    };

    attachInterviewSocket(io);
    await socketHandlers.get("candidate-ready")({
      sessionId: session._id,
      interviewId: interview._id,
    });

    const makeSubmission = (idempotencyKey) =>
      new Promise((resolve) => {
        socketHandlers.get("candidate-answer")(
          {
            sessionId: session._id,
            interviewId: interview._id,
            answer: "A closure captures variables from its lexical scope.",
            questionIndex: 0,
            idempotencyKey,
          },
          resolve,
        );
      });

    const firstPromise = makeSubmission("submission-a");
    const secondPromise = makeSubmission("submission-b");
    await jest.advanceTimersByTimeAsync(25);
    const [first, second] = await Promise.all([firstPromise, secondPromise]);

    expect(evaluateReferenceAnswer).toHaveBeenCalledTimes(1);
    expect(session.questionEvaluations).toHaveLength(1);
    expect([first.success, second.success].filter(Boolean)).toHaveLength(1);
  });
});
