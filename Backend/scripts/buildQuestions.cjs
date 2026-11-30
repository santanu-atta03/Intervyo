const fs = require("fs");
const path = require("path");

const TAXONOMY = {
  "Frontend Development": [
    "React",
    "Vue",
    "Angular",
    "JavaScript",
    "TypeScript",
    "Next.js",
    "CSS/HTML",
    "Redux",
  ],
  "Backend Development": [
    "Node.js",
    "Python",
    "Java",
    "Go",
    "C#",
    "Ruby",
    "PHP",
    "Spring Boot",
  ],
  "Full Stack": [
    "MERN",
    "MEAN",
    "Django",
    "Spring Boot",
    ".NET",
    "Ruby on Rails",
  ],
  "Mobile Development": [
    "React Native",
    "Flutter",
    "iOS (Swift)",
    "Android (Kotlin)",
    "Xamarin",
  ],
  "DevOps & Cloud": [
    "AWS",
    "Azure",
    "GCP",
    "Docker",
    "Kubernetes",
    "CI/CD",
    "Terraform",
  ],
  "Data Science & AI": [
    "Machine Learning",
    "Data Analysis",
    "Deep Learning",
    "NLP",
    "Computer Vision",
  ],
};

const QUESTION_TYPES = ["technical", "behavioral", "system-design"];
const DIFFICULTIES = ["easy", "medium", "hard", "expert"];
const PER_COMBO = 10;

const TOPICS_BY_TYPE = {
  technical: [
    "core fundamentals and internals",
    "memory management and performance tuning",
    "error handling and edge cases",
    "asynchronous execution and concurrency",
    "security best practices and input validation",
    "testing strategies and debugging workflows",
    "state/data lifecycle and immutability",
    "API design and serialization trade-offs",
    "caching and query/computation optimization",
    "version compatibility and refactoring pitfalls",
  ],
  behavioral: [
    "resolving a technical disagreement in a team",
    "shipping under a tight deadline without cutting critical quality",
    "debugging a high-severity production incident",
    "adapting when product requirements change mid-sprint",
    "mentoring peers or conducting thorough code reviews",
    "owning a mistake and driving post-mortem improvements",
    "prioritizing technical debt alongside new features",
    "communicating complex trade-offs to non-technical stakeholders",
    "learning a new tool or stack quickly for a project",
    "handling ambiguous specifications at the start of a task",
  ],
  "system-design": [
    "high-throughput architecture and horizontal scaling",
    "low-latency caching and invalidation strategies",
    "database partitioning, indexing, and consistency trade-offs",
    "fault tolerance, retries, and graceful degradation",
    "event-driven processing and backpressure handling",
    "observability, logging, metrics, and alerting",
    "zero-downtime deployments and rollback mechanisms",
    "multi-region availability and disaster recovery",
    "rate limiting, auth, and abuse protection",
    "cost vs. latency optimization at scale",
  ],
};

const questions = [];

for (const [domain, subDomains] of Object.entries(TAXONOMY)) {
  for (const subDomain of subDomains) {
    for (const questionType of QUESTION_TYPES) {
      for (const difficulty of DIFFICULTIES) {
        for (let i = 0; i < PER_COMBO; i++) {
          const topic = TOPICS_BY_TYPE[questionType][i % TOPICS_BY_TYPE[questionType].length];
          const slugSub = subDomain.toLowerCase().replace(/[^a-z0-9]+/g, "-");

          const prompt =
            questionType === "behavioral"
              ? `[${difficulty.toUpperCase()}] In ${subDomain} (${domain}), describe a specific situation involving ${topic}. What actions did you take and what was the measurable outcome?`
              : questionType === "system-design"
              ? `[${difficulty.toUpperCase()}] Design a production ${subDomain} solution for ${domain} focusing on ${topic}. What trade-offs would you make and why?`
              : `[${difficulty.toUpperCase()}] Explain how ${subDomain} handles ${topic} in ${domain}, including common pitfalls and how to mitigate them.`;

          questions.push({
            domain,
            subDomain,
            questionType,
            difficulty,
            question: prompt,
            sampleAnswer: `Provide a structured answer covering core ${subDomain} mechanics for ${topic}, concrete examples, edge cases, and trade-offs at a ${difficulty} level.`,
            hints: [
              `Focus on ${subDomain} conventions and ${topic}`,
              `Highlight trade-offs and failure modes`,
            ],
            tags: [
              slugSub,
              questionType,
              difficulty,
              domain.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            ],
            expectedDuration: difficulty === "easy" ? 2 : difficulty === "medium" ? 3 : 4,
          });
        }
      }
    }
  }
}

const outPath = path.resolve(process.cwd(), "interviewQuestions.json");
fs.writeFileSync(outPath, JSON.stringify(questions, null, 2), "utf8");
console.log(`Wrote ${questions.length} questions to ${outPath}`);