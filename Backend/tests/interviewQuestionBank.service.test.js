import { jest } from "@jest/globals";

const questionFindMock = jest.fn();

jest.unstable_mockModule("../models/RealQuestion.model.js", () => ({
  default: { find: (...args) => questionFindMock(...args) },
}));

const { getInterviewQuestions } = await import(
  "../services/interviewQuestionBank.service.js"
);

describe("getInterviewQuestions", () => {
  beforeEach(() => {
    questionFindMock.mockReset();
    questionFindMock.mockReturnValue({
      lean: async () => [
        {
          _id: { toString: () => "question-1" },
          question: "Explain the event loop.",
          questionType: "technical",
          difficulty: "medium",
        },
      ],
    });
  });

  test.each([
    ["frontend", "Frontend Development"],
    ["backend", "Backend Development"],
    ["fullstack", "Full Stack"],
    ["mobile", "Mobile Development"],
    ["devops", "DevOps & Cloud"],
    ["data", "Data Science & AI"],
  ])("matches the %s setup domain to %s questions", async (domain, storedDomain) => {
    const questions = await getInterviewQuestions(
      {
        domain,
        subDomain: "Python",
        duration: 30,
        difficulty: "medium",
      },
      "technical",
    );

    const query = questionFindMock.mock.calls[0][0];
    expect(query.domain.test(domain)).toBe(true);
    expect(query.domain.test(storedDomain)).toBe(true);
    expect(query.subDomain.test("Python")).toBe(true);
    expect(query).toMatchObject({
      status: "active",
      difficulty: "medium",
      questionType: "technical",
    });
    expect(questions).toHaveLength(1);
    expect(questions[0].question).toBe("Explain the event loop.");
  });
});
