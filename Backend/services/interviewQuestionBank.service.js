import RealQuestion from "../models/RealQuestion.model.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const DOMAIN_ALIASES = {
  frontend: "Frontend Development",
  backend: "Backend Development",
  fullstack: "Full Stack",
  mobile: "Mobile Development",
  devops: "DevOps & Cloud",
  data: "Data Science & AI",
};

const domainPatternFor = (domain) => {
  const normalizedDomain = domain.trim();
  const canonicalDomain =
    DOMAIN_ALIASES[normalizedDomain.toLowerCase()] || normalizedDomain;
  const values = [...new Set([normalizedDomain, canonicalDomain])];

  return new RegExp(
    `^(?:${values.map(escapeRegex).join("|")})$`,
    "i",
  );
};

export const getInterviewQuestionCount = (duration, difficulty) => {
  const averageMinutesPerQuestion =
    difficulty === "easy" ? 2.5 : difficulty === "hard" ? 3.5 : 3;
  const parsedDuration = Number(duration);
  const interviewDuration =
    Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : 30;

  return Math.min(
    12,
    Math.max(1, Math.floor(interviewDuration / averageMinutesPerQuestion)),
  );
};

export const getInterviewQuestions = async (config, interviewType) => {
  const domainPattern = domainPatternFor(config.domain);
  const subDomainPattern = new RegExp(
    `^${escapeRegex(config.subDomain.trim())}$`,
    "i",
  );
  const questionCount = getInterviewQuestionCount(
    config.duration,
    config.difficulty,
  );
  const questionBank = await RealQuestion.find({
    domain: domainPattern,
    subDomain: subDomainPattern,
    status: "active",
    difficulty: config.difficulty,
    questionType: interviewType,
  }).lean();

  for (let index = questionBank.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [questionBank[index], questionBank[swapIndex]] = [
      questionBank[swapIndex],
      questionBank[index],
    ];
  }

  return questionBank.slice(0, questionCount).map((question, index) => ({
    questionId: question._id.toString(),
    question: question.question,
    type: question.questionType,
    difficulty: question.difficulty,
    expectedAnswer: question.sampleAnswer || "",
    hints: question.hints || [],
    tags: question.tags || [],
    evaluationCriteria: [
      "Accuracy against the reference answer",
      "Completeness",
      "Clarity",
    ],
    metadata: {
      timeLimit: (question.expectedDuration || 3) * 60,
      maxHints: question.hints?.length || 0,
      skippable: index > 0,
    },
    codingChallenge:
      question.questionType === "coding"
        ? {
            constraints: question.codingChallenge?.constraints || [],
            supportedLanguages:
              question.codingChallenge?.supportedLanguages || [],
            starterCode: question.codingChallenge?.starterCode || {},
            examples: question.codingChallenge?.examples || [],
            visibleTestCases: question.codingChallenge?.visibleTestCases || [],
          }
        : undefined,
  }));
};
