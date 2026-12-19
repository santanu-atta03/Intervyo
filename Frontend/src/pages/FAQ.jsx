import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Search,
  X,
} from "lucide-react";
import SEO from "../components/shared/SEO";

const faqs = [
  {
    category: "ai",
    question: "How does AI feedback work?",
    answer:
      "Our AI analyzes your responses in real-time, evaluating clarity, technical accuracy, structure, and completeness. You'll receive instant, actionable feedback on how to improve your answers, just like a real interviewer would provide.",
  },
  {
    category: "features",
    question: "Can I practice for specific tech roles?",
    answer:
      "Yes! We have role-specific question banks for 50+ tech positions including Frontend, Backend, Full Stack, DevOps, Data Science, ML Engineer, Product Manager, and more. Each role has curated questions that match real interview scenarios.",
  },
  {
    category: "progress",
    question: "How fast will I see improvement?",
    answer:
      "Most users see significant improvement within 1-2 weeks of consistent practice. Our analytics dashboard tracks your progress over time, showing improvements in clarity, technical depth, and structure scores. Practice 3-5 interviews per week for best results.",
  },
  {
    category: "features",
    question: "Is voice practice really necessary?",
    answer:
      "Absolutely! Speaking your answers out loud helps you practice articulation, pacing, and confidence. Many candidates freeze during verbal interviews even when they know the answer. Our voice practice feature simulates real interview conditions so you're prepared.",
  },
  {
    category: "team",
    question: "Can I use this to prepare my team for interviews?",
    answer:
      "Yes! Our Enterprise plan includes team management features, custom branding, and dedicated support. Perfect for bootcamps, training programs, and companies preparing candidates for technical interviews. Contact our sales team for custom solutions.",
  },
  {
    category: "general",
    question: "What companies do your questions prepare me for?",
    answer:
      "Our question banks are designed to prepare you for interviews at top tech companies including FAANG, Microsoft, startups, and mid-size tech companies. The questions cover common patterns and topics asked across the industry.",
  },
  {
    category: "features",
    question: "Can I retake an interview session?",
    answer:
      "Yes, you can retake interviews as many times as you want. Repeating sessions allows you to refine your answers, improve delivery, and compare performance across attempts using the analytics dashboard.",
  },
  {
    category: "general",
    question: "Do I need a webcam and microphone to use Intervyo?",
    answer:
      "For the most realistic experience, we recommend using both a webcam and microphone. Voice input helps simulate real interview conditions. However, certain practice modes may still work without video input.",
  },
  {
    category: "ai",
    question: "How accurate is the AI scoring system?",
    answer:
      "The AI evaluates multiple parameters including structure, clarity, completeness, and technical depth. While it may not fully replace a human interviewer, it closely mirrors real-world technical interview evaluation patterns.",
  },
  {
    category: "progress",
    question: "Can I track my improvement over time?",
    answer:
      "Yes! The analytics dashboard provides detailed performance tracking, highlighting strengths, weaknesses, and trends across multiple sessions. This helps you focus on areas that need improvement.",
  },
  {
    category: "security",
    question: "Is my interview data secure?",
    answer:
      "Yes. We prioritize user privacy and secure data handling. Your interview responses and personal information are stored securely and used only to enhance your practice experience.",
  },
  {
    category: "general",
    question: "Is Intervyo free to use?",
    answer:
      "Intervyo offers both free and premium features. You can begin practicing with core functionality for free, while advanced analytics, extended question libraries, and enterprise tools may require a paid plan.",
  },
];

const categories = [
  { id: "all", label: "All questions" },
  { id: "general", label: "General" },
  { id: "ai", label: "AI & feedback" },
  { id: "features", label: "Practice features" },
  { id: "progress", label: "Progress" },
  { id: "team", label: "Teams" },
  { id: "security", label: "Privacy & security" },
];

function SectionLabel({ children, light = false }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`h-px w-8 ${light ? "bg-[#403F3C]" : "bg-[#878377]"}`}
      />
      <span
        className={`faq-caption uppercase ${
          light ? "text-[#A8A49B]" : "text-[#69665F]"
        }`}
      >
        {children}
      </span>
    </div>
  );
}

export default function FAQ() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [openQuestion, setOpenQuestion] = useState(null);

  const filteredFaqs = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return faqs.filter((faq) => {
      const matchesCategory =
        activeCategory === "all" || faq.category === activeCategory;
      const matchesSearch =
        !normalizedQuery ||
        faq.question.toLowerCase().includes(normalizedQuery) ||
        faq.answer.toLowerCase().includes(normalizedQuery);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  const categoryCount = (categoryId) =>
    categoryId === "all"
      ? faqs.length
      : faqs.filter((faq) => faq.category === categoryId).length;

  const resetFilters = () => {
    setSearchQuery("");
    setActiveCategory("all");
    setOpenQuestion(null);
  };

  const toggleQuestion = (question) => {
    setOpenQuestion((current) =>
      current === question ? null : question,
    );
  };

  const selectCategory = (categoryId) => {
    setActiveCategory(categoryId);
    setOpenQuestion(null);
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#191A1C] text-[#E8E3D8] faq-page">
      <SEO
        title="AI Interview Practice FAQs"
        description="Find answers about AI mock interviews, practice sessions, feedback, privacy, plans, and using Intervyo to prepare for interviews."
        canonical="/faq"
      />

      <style>{`
        .faq-page {
          font-family: "Helvetica Now Text", "Helvetica Neue", "Inter", Helvetica, Arial, sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        .faq-display {
          font-family: "Nike Futura ND", "Bebas Neue", Anton, Impact, "Helvetica Neue", sans-serif;
          letter-spacing: -0.01em;
          text-transform: uppercase;
        }

        .faq-heading {
          font-family: "Helvetica Now Display", "Helvetica Neue", "Inter", sans-serif;
          font-weight: 500;
          letter-spacing: -0.025em;
        }

        .faq-caption {
          font-family: "Inter", -apple-system, sans-serif;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.18em;
        }

        .faq-reveal {
          animation: faqReveal 700ms cubic-bezier(.2,.7,.2,1) both;
        }

        .faq-answer-grid {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 260ms ease;
        }

        .faq-answer-grid.is-open {
          grid-template-rows: 1fr;
        }

        .faq-answer-grid > div {
          overflow: hidden;
        }

        @keyframes faqReveal {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .faq-reveal,
          .faq-answer-grid {
            animation: none;
            transition: none;
          }
        }
      `}</style>

      <section className="border-b border-[#3B3B39] bg-[#242526]">
        <div className="mx-auto max-w-[1500px] px-5 pb-16 pt-20 sm:px-8 sm:pb-20 sm:pt-24 lg:px-12 lg:pb-24 lg:pt-28">
          <div className="faq-reveal max-w-5xl">
            <SectionLabel light>Answers & support</SectionLabel>
            <h1 className="faq-display mt-7 max-w-4xl text-5xl leading-[0.92] text-[#F1EEE6] sm:text-6xl lg:text-7xl">
              Frequently asked questions.
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-7 text-[#B5B3AC] sm:text-lg">
              Find clear answers about interview practice, AI feedback, plans,
              accounts, and privacy.
            </p>
          </div>

          <form
            role="search"
            className="faq-reveal mt-10 max-w-3xl"
            onSubmit={(event) => event.preventDefault()}
          >
            <label
              htmlFor="faq-search"
              className="faq-caption mb-3 block text-[#A8A49B]"
            >
              Search questions
            </label>
            <div className="flex items-center border border-[#A9A49A] bg-[#E8E3D8] px-4 focus-within:border-[#D1F48C] focus-within:ring-2 focus-within:ring-[#D1F48C]/25 sm:px-5">
              <Search
                aria-hidden="true"
                className="h-5 w-5 flex-shrink-0 text-[#69665F]"
              />
              <input
                id="faq-search"
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setOpenQuestion(null);
                }}
                placeholder="Search for a question or topic"
                className="h-14 min-w-0 flex-1 bg-transparent px-3 text-base text-[#1D1E20] outline-none placeholder:text-[#77736A] sm:h-16"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear FAQ search"
                  className="flex h-10 w-10 items-center justify-center text-[#69665F] transition hover:text-[#1D1E20] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D1F48C]"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      <section className="border-b border-[#D7D1C5]/20 bg-[#E8E3D8] text-[#1D1E20]">
        <div className="mx-auto max-w-[1500px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-14">
            <aside className="lg:border-r lg:border-[#CDC7BA] lg:pr-8">
              <SectionLabel>Browse by topic</SectionLabel>
              <nav
                aria-label="FAQ categories"
                className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
              >
                {categories.map((category) => {
                  const isActive = activeCategory === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => selectCategory(category.id)}
                      aria-pressed={isActive}
                      className={`flex min-h-11 flex-shrink-0 items-center justify-between gap-5 border px-4 py-3 text-left text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1E20] lg:w-full ${
                        isActive
                          ? "border-[#1D1E20] bg-[#1D1E20] text-[#F1EEE6]"
                          : "border-[#CCC6B8] bg-transparent text-[#69665F] hover:border-[#77736A] hover:text-[#1D1E20] lg:border-0 lg:border-b lg:border-[#CEC8BA]"
                      }`}
                    >
                      <span>{category.label}</span>
                      <span
                        className={`text-xs ${
                          isActive ? "text-[#D1F48C]" : "text-[#8A867C]"
                        }`}
                        aria-label={`${categoryCount(category.id)} questions`}
                      >
                        {categoryCount(category.id)}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            <div className="min-w-0">
              <div className="mb-8 flex flex-col gap-3 border-b border-[#CBC5B7] pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="faq-caption text-[#69665F]">Results</p>
                  <h2 className="faq-heading mt-2 text-2xl text-[#1D1E20] sm:text-3xl">
                    {categories.find(
                      (category) => category.id === activeCategory,
                    )?.label || "All questions"}
                  </h2>
                </div>
                <p
                  className="text-sm text-[#69665F]"
                  role="status"
                  aria-live="polite"
                >
                  {filteredFaqs.length}{" "}
                  {filteredFaqs.length === 1 ? "answer" : "answers"}
                </p>
              </div>

              {filteredFaqs.length > 0 ? (
                <div className="divide-y divide-[#CBC5B7] border-t border-[#CBC5B7]">
                  {filteredFaqs.map((faq) => {
                    const isOpen = openQuestion === faq.question;
                    const answerId = `faq-answer-${faqs.indexOf(faq)}`;

                    return (
                      <article key={faq.question} className="group">
                        <h3>
                          <button
                            type="button"
                            id={`faq-question-${faqs.indexOf(faq)}`}
                            aria-expanded={isOpen}
                            aria-controls={answerId}
                            onClick={() => toggleQuestion(faq.question)}
                            className="flex min-h-[78px] w-full items-center justify-between gap-6 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D1E20]"
                          >
                            <span
                              className={`faq-heading text-lg leading-7 transition sm:text-xl ${
                                isOpen
                                  ? "text-[#1D1E20]"
                                  : "text-[#3F403F] group-hover:text-[#1D1E20]"
                              }`}
                            >
                              {faq.question}
                            </span>
                            <ChevronDown
                              aria-hidden="true"
                              className={`h-5 w-5 flex-shrink-0 text-[#69665F] transition-transform duration-200 ${
                                isOpen ? "rotate-180 text-[#1D1E20]" : ""
                              }`}
                            />
                          </button>
                        </h3>
                        <div
                          id={answerId}
                          role="region"
                          aria-labelledby={`faq-question-${faqs.indexOf(faq)}`}
                          className={`faq-answer-grid ${
                            isOpen ? "is-open" : ""
                          }`}
                        >
                          <div>
                            <p className="max-w-3xl pb-7 pr-10 text-[15px] leading-7 text-[#5F5D56] sm:text-base sm:leading-8">
                              {faq.answer}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="border border-[#CBC5B7] px-6 py-12 text-center">
                  <h3 className="faq-heading text-2xl text-[#1D1E20]">
                    No matching questions
                  </h3>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#69665F]">
                    Try a different search term or reset the category filters.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-7 inline-flex min-h-11 items-center justify-center border-b border-[#77736A] px-1 pb-1 text-sm font-semibold text-[#1D1E20] transition hover:border-[#1D1E20]"
                  >
                    Reset search and filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[#3B3B39] bg-[#191A1C]">
        <div className="mx-auto grid max-w-[1500px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_0.7fr] lg:items-end lg:px-12 lg:py-24">
          <div>
            <SectionLabel light>Need more help</SectionLabel>
            <h2 className="faq-display mt-7 max-w-3xl text-4xl leading-[0.95] text-[#F1EEE6] sm:text-5xl">
              Still have questions?
            </h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#B5B3AC]">
              Send a message through the contact page and include details about
              the interview practice or account question you need help with.
            </p>
          </div>
          <div className="lg:text-right">
            <Link
              to="/contact"
              className="inline-flex min-h-12 items-center gap-4 border-b border-[#8E8B83]/50 pb-2 faq-caption text-[#D8D3C8] transition hover:border-[#E8E3D8] hover:text-[#E8E3D8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D1F48C]"
            >
              Contact support
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
