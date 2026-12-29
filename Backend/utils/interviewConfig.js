const DIFFICULTY_SETTINGS = {
  easy: {
    avgTimePerQuestion: 2.5,
    technicalRatio: 0.3,
    behavioralRatio: 0.25,
    codingRatio: 0.25,
    systemDesignRatio: 0.1,
    hrRatio: 0.1,
    minQuestionsPerCategory: 1,
  },
  medium: {
    avgTimePerQuestion: 3,
    technicalRatio: 0.3,
    behavioralRatio: 0.25,
    codingRatio: 0.25,
    systemDesignRatio: 0.1,
    hrRatio: 0.1,
    minQuestionsPerCategory: 1,
  },
  hard: {
    avgTimePerQuestion: 3.5,
    technicalRatio: 0.35,
    behavioralRatio: 0.2,
    codingRatio: 0.25,
    systemDesignRatio: 0.15,
    hrRatio: 0.05,
    minQuestionsPerCategory: 1,
  },
};

const NON_CODING_DOMAIN_KEYWORDS = [
  "hr",
  "human resources",
  "marketing",
  "sales",
  "product management",
  "business",
  "finance",
  "operations",
  "design",
  "ui/ux",
];

export function isEngineeringRole(config = {}) {
  const haystack = `${config.domain || ""} ${config.subDomain || ""}`.toLowerCase();
  if (!haystack.trim()) return true;
  return !NON_CODING_DOMAIN_KEYWORDS.some((keyword) =>
    haystack.includes(keyword),
  );
}

export function getInterviewDetails(interview) {
  const config = interview?.config || {};

  return {
    role:
      interview?.role ||
      config.subDomain ||
      config.domain ||
      "Software Engineer",
    difficulty: interview?.difficulty || config.difficulty || "medium",
    duration: Number(interview?.duration ?? config.duration) || 30,
    targetCompany:
      interview?.targetCompany || config.targetCompany || "",
    interviewType:
      config.interviewType || interview?.interviewType || "mixed",
  };
}

export function getInterviewPolicyDetails(interview) {
  const config = interview?.config || {};
  return {
    mode: config.mode || "practice",
    timerPolicy: config.timerPolicy || "standard",
  };
}

export function calculateInterviewPlan(interview) {
  const { difficulty, duration, interviewType } = getInterviewDetails(interview);
  const config = interview?.config || {};
  const settings =
    DIFFICULTY_SETTINGS[difficulty] || DIFFICULTY_SETTINGS.medium;
  const totalQuestions = Math.min(
    12,
    Math.max(1, Math.floor(duration / settings.avgTimePerQuestion)),
  );

  if (interviewType === "behavioral") {
    return { totalQuestions, technical: 0, behavioral: totalQuestions, coding: 0 };
  }
  if (interviewType === "coding") {
    return { totalQuestions, technical: 0, behavioral: 0, coding: totalQuestions };
  }
  if (interviewType === "technical") {
    return { totalQuestions, technical: totalQuestions, behavioral: 0, coding: 0 };
  }
  if (interviewType === "system-design") {
    return {
      totalQuestions,
      technical: 0,
      behavioral: 0,
      coding: 0,
      "system-design": totalQuestions,
      hr: 0,
    };
  }
  if (interviewType === "hr") {
    return {
      totalQuestions,
      technical: 0,
      behavioral: 0,
      coding: 0,
      "system-design": 0,
      hr: totalQuestions,
    };
  }

  // Genuine mixed interview distribution
  const engineering = isEngineeringRole(config);
  const customDist = config.mixedDistribution || {};

  const rawWeights = engineering
    ? {
        technical: Number(customDist.technical ?? settings.technicalRatio),
        behavioral: Number(customDist.behavioral ?? settings.behavioralRatio),
        coding: Number(customDist.coding ?? settings.codingRatio),
        "system-design": Number(
          customDist["system-design"] ??
            customDist.systemDesign ??
            settings.systemDesignRatio,
        ),
        hr: Number(customDist.hr ?? settings.hrRatio),
      }
    : {
        technical: Number(customDist.technical ?? 0.35),
        behavioral: Number(customDist.behavioral ?? 0.4),
        coding: 0,
        "system-design": 0,
        hr: Number(customDist.hr ?? 0.25),
      };

  const categories = Object.keys(rawWeights);
  const weightSum = categories.reduce((sum, key) => sum + Math.max(0, rawWeights[key]), 0) || 1;

  const plan = {
    totalQuestions,
    technical: 0,
    behavioral: 0,
    coding: 0,
    "system-design": 0,
    hr: 0,
  };

  // Allocate proportional counts using largest-remainder method
  const remainders = [];
  let allocated = 0;
  for (const cat of categories) {
    const exact = (Math.max(0, rawWeights[cat]) / weightSum) * totalQuestions;
    const floorVal = Math.floor(exact);
    plan[cat] = floorVal;
    allocated += floorVal;
    remainders.push({ cat, remainder: exact - floorVal, weight: rawWeights[cat] });
  }

  remainders.sort((a, b) => b.remainder - a.remainder || b.weight - a.weight);
  let remaining = totalQuestions - allocated;
  let idx = 0;
  while (remaining > 0 && remainders.length > 0) {
    const target = remainders[idx % remainders.length];
    if (target.weight > 0) {
      plan[target.cat] += 1;
      remaining -= 1;
    }
    idx += 1;
  }

  return plan;
}
