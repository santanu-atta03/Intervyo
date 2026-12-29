import RealQuestion from "../models/RealQuestion.model.js";
import { calculateInterviewPlan } from "../utils/interviewConfig.js";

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
  const normalizedDomain = String(domain || "").trim();
  const canonicalDomain =
    DOMAIN_ALIASES[normalizedDomain.toLowerCase()] || normalizedDomain;
  const values = [...new Set([normalizedDomain, canonicalDomain].filter(Boolean))];

  return new RegExp(`^(?:${values.map(escapeRegex).join("|")})$`, "i");
};

const shuffle = (items) => {
  const arr = [...items];
  for (let index = arr.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [arr[index], arr[swapIndex]] = [arr[swapIndex], arr[index]];
  }
  return arr;
};

const mapBankQuestion = (question, index) => ({
  questionId: question._id.toString(),
  question: question.question,
  type: question.questionType === "other" ? "technical" : question.questionType,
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
});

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
    `^${escapeRegex(String(config.subDomain || "").trim())}$`,
    "i",
  );
  const effectiveType = interviewType || config.interviewType || "mixed";
  const questionCount = getInterviewQuestionCount(
    config.duration,
    config.difficulty,
  );

  // Single-category interview
  if (effectiveType !== "mixed") {
    const questionBank = await RealQuestion.find({
      domain: domainPattern,
      subDomain: subDomainPattern,
      status: "active",
      difficulty: config.difficulty,
      questionType: effectiveType,
    }).lean();

    return shuffle(questionBank)
      .slice(0, questionCount)
      .map((question, index) => mapBankQuestion(question, index));
  }

  // Genuine mixed interview: fetch across categories according to plan
  const plan = calculateInterviewPlan({ config: { ...config, interviewType: "mixed" } });
  const targetCategories = [
    "technical",
    "behavioral",
    "coding",
    "system-design",
    "hr",
  ].filter((cat) => (plan[cat] || 0) > 0);

  const allCandidates = await RealQuestion.find({
    domain: domainPattern,
    subDomain: subDomainPattern,
    status: "active",
    difficulty: config.difficulty,
    questionType: { $in: targetCategories },
  }).lean();

  const selected = [];
  const seenIds = new Set();

  // First pass: pick up to planned count per category
  for (const cat of targetCategories) {
    const desired = plan[cat] || 0;
    const pool = shuffle(
      allCandidates.filter(
        (q) => q.questionType === cat && !seenIds.has(q._id.toString()),
      ),
    );
    for (const q of pool.slice(0, desired)) {
      seenIds.add(q._id.toString());
      selected.push(q);
    }
  }

  // Second pass: fill any shortfall from remaining categories in the pool
  if (selected.length < plan.totalQuestions) {
    const remainingPool = shuffle(
      allCandidates.filter((q) => !seenIds.has(q._id.toString())),
    );
    for (const q of remainingPool) {
      if (selected.length >= plan.totalQuestions) break;
      seenIds.add(q._id.toString());
      selected.push(q);
    }
  }

  // Interleave categories so coding/behavioral/technical feel like a real structured interview
  const ordered = shuffle(selected);
  return ordered.map((question, index) => mapBankQuestion(question, index));
};
