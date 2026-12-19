export const LEGACY_BLOG_ARTICLES = [
  {
    title: "Coding Interview Questions: A Practical Guide",
    slug: "top-50-coding-interview-questions-2026",
    excerpt:
      "Practice representative coding interview questions with clear reasoning, edge-case checks, and follow-up prompts.",
    coverImage:
      "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1800&q=85",
    coverImageAlt: "Code displayed on a developer workstation",
    tags: ["Coding interviews", "Algorithms", "Practice"],
    featured: false,
    status: "published",
    publishedAt: "2026-12-19T10:00:00.000Z",
    content: [
      {
        type: "paragraph",
        text:
          "A useful coding interview answer is more than a passing function. Interviewers usually listen for problem definition, data structure choice, edge cases, complexity, and a clear explanation of trade-offs.",
      },
      {
        type: "heading",
        text: "Start by clarifying the question",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "Ask for the input range, value constraints, and expected output.",
          "Confirm whether duplicate values or an empty input are possible.",
          "Describe your planned approach before writing code.",
          "Choose a simple test case, an edge case, and a larger case.",
        ],
      },
      {
        type: "heading",
        text: "Work through representative problem types",
      },
      {
        type: "list",
        ordered: false,
        items: [
          "Arrays and strings: two pointers, hashing, sliding windows, and boundary checks.",
          "Linked lists: pointer movement, cycle detection, and safe handling of head or tail changes.",
          "Trees and graphs: traversal, recursion depth, visited tracking, and disconnected components.",
          "Dynamic programming: state definition, base cases, transitions, and time/space trade-offs.",
        ],
      },
      {
        type: "heading",
        text: "Explain what you would test",
      },
      {
        type: "paragraph",
        text:
          "After an implementation is complete, test the smallest valid input, a typical input, duplicates or collisions, and limits near the constraints. Then explain how the tests verify correctness and identify remaining limitations.",
      },
      {
        type: "callout",
        text:
          "A practical practice loop is: clarify, plan, implement, test, state complexity, and discuss one alternative.",
      },
    ],
  },
  {
    title: "How to Prepare for Coding Interviews",
    slug: "how-to-prepare-for-coding-interviews-2026",
    excerpt:
      "Use a focused practice plan to set a target, explain your decisions, review mistakes, and track progress over time.",
    coverImage:
      "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1800&q=85",
    coverImageAlt: "A preparation plan written in a notebook",
    tags: ["Coding interviews", "Preparation", "Study plan"],
    featured: false,
    status: "published",
    publishedAt: "2026-12-19T10:00:00.000Z",
    content: [
      {
        type: "paragraph",
        text:
          "Effective coding-interview preparation is deliberate rather than unlimited. Start with the role and interview format you expect, then build a repeatable cycle of practice, explanation, review, and retry.",
      },
      {
        type: "heading",
        text: "Choose a concrete preparation target",
      },
      {
        type: "paragraph",
        text:
          "Review realistic role descriptions and identify repeated topics. Choose one or two areas that need the most work instead of attempting to cover every algorithm at once.",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "Set a weekly target based on focused sessions, not a large question count.",
          "Practice explaining constraints and assumptions aloud.",
          "Review one mistake completely, including why the first approach failed.",
          "Retest the same skill in a new problem before moving on.",
        ],
      },
      {
        type: "heading",
        text: "Balance practice with recovery",
      },
      {
        type: "paragraph",
        text:
          "Short, consistent sessions are easier to sustain than irregular marathon sessions. Leave time for sleep and reviewing solutions; repeated exposure without reflection can reinforce the wrong pattern.",
      },
      {
        type: "callout",
        text:
          "Track the quality of your explanation and review process as well as whether a solution passed.",
      },
    ],
  },
  {
    title: "How to Compare Interview Practice Platforms",
    slug: "best-interview-prep-websites-2026",
    excerpt:
      "Use a transparent checklist to compare interview-preparation platforms by practice format, feedback, role coverage, privacy, and pricing.",
    coverImage:
      "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1800&q=85",
    coverImageAlt: "Team comparing options at a desk",
    tags: ["Interview preparation", "Platform comparison", "Practice"],
    featured: false,
    status: "published",
    publishedAt: "2026-12-19T10:00:00.000Z",
    content: [
      {
        type: "paragraph",
        text:
          "The best interview-practice platform depends on the interview type, the quality of feedback, and how much realistic practice fits your schedule. Avoid choosing solely from a marketing headline.",
      },
      {
        type: "heading",
        text: "Compare the experience, not only the feature list",
      },
      {
        type: "list",
        ordered: false,
        items: [
          "Practice format: written, live coding, voice, video, or a mix.",
          "Feedback: specificity, rubrics, examples, and whether you can act on the result.",
          "Coverage: relevant roles, question quality, and freshness.",
          "Privacy: how recordings and interview responses are stored and used.",
          "Pricing: billing terms, limits, cancellation rules, and refund conditions.",
        ],
      },
      {
        type: "heading",
        text: "Run a small trial",
      },
      {
        type: "paragraph",
        text:
          "Complete one realistic session, review the feedback, retry the same skill, and compare whether the process helped you identify a concrete improvement. The final check should be whether the platform makes practice repeatable.",
      },
      {
        type: "callout",
        text:
          "Keep feature and price comparisons dated because plans and product details can change.",
      },
    ],
  },
  {
    title: "How to Use AI Mock Interviews Effectively",
    slug: "how-to-use-ai-mock-interviews",
    excerpt:
      "Set up a realistic AI mock interview, interpret feedback critically, and turn each session into a focused next practice step.",
    coverImage:
      "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1800&q=85",
    coverImageAlt: "A person reviewing feedback during interview preparation",
    tags: ["AI interviews", "Mock interviews", "Feedback"],
    featured: false,
    status: "published",
    publishedAt: "2026-12-19T10:00:00.000Z",
    content: [
      {
        type: "paragraph",
        text:
          "An AI mock interview is most useful when it creates realistic practice and a reviewable record of your decisions. It is a practice aid, not a guaranteed prediction of hiring outcomes.",
      },
      {
        type: "heading",
        text: "Prepare the session",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "Choose the role and interview format you want to practice.",
          "Use a quiet environment and test microphone or camera permissions if needed.",
          "Start with one target such as concise explanation or structured problem-solving.",
          "Answer aloud and explain assumptions rather than optimizing for keywords.",
        ],
      },
      {
        type: "heading",
        text: "Review feedback with context",
      },
      {
        type: "paragraph",
        text:
          "Look for repeated, actionable patterns such as unclear structure or missing edge cases. Confirm technical claims from the interview prompt, rather than treating every automated suggestion as an authoritative hiring decision.",
      },
      {
        type: "heading",
        text: "Turn one session into a retry",
      },
      {
        type: "paragraph",
        text:
          "Select one improvement, practice it in another question, and compare both attempts. This makes the feedback useful while avoiding the false precision of a single score.",
      },
    ],
  },
];
