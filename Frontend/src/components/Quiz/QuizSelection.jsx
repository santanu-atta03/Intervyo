import React, { useContext } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Code,
  BrainCircuit,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { ThemeContext } from "../shared/ThemeContext";
import { NIKE_CSS } from "../../pages/Dashboard";

const iconMap = {
  Users: Users,
  Code: Code,
  BrainCircuit: BrainCircuit,
};

const QuizSelection = ({ categories, onSelectCategory }) => {
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      <main className="nk-container nk-section-last pt-8 md:pt-12 max-w-6xl">
        {/* Campaign Hero Block */}
        <section aria-label="Interview Warm-up Checkpoints">
          <div className="nk-campaign p-6 md:p-12 min-h-[300px] md:min-h-[360px]">
            <div className="flex items-center justify-between gap-4 mb-6 nk-rise">
              <span className="nk-chip bg-white text-[#111111] border-white">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Quick Revision
              </span>
              <span className="nk-caption text-[#9e9ea0] font-mono tabular-nums">
                {categories.length} Tracks
              </span>
            </div>

            <h1 className="nk-display nk-rise nk-d1 max-w-[18ch]">
              Interview Warm-up Checkpoints
            </h1>
            <p className="nk-campaign-sub nk-rise nk-d2 mt-3 text-white/85">
              Choose a category to start a quick revision session. Sharpen your
              skills before the real deal!
            </p>
          </div>
        </section>

        {/* Category Grid */}
        <section className="nk-section" aria-labelledby="quiz-categories-h">
          <div className="nk-head">
            <h2 id="quiz-categories-h" className="nk-h-xl">
              Select a Category
            </h2>
            <span className="nk-caption nk-mute">30s per question</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {categories.length === 0 ? (
              <p className="nk-caption nk-mute">
                No quiz questions are available yet. Please check back soon.
              </p>
            ) : categories.map((category, index) => {
              const Icon = iconMap[category.icon] || Code;
              const isPrimary = index === 0;

              return (
                <motion.button
                  key={category.id}
                  type="button"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: index * 0.09,
                    duration: 0.6,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => onSelectCategory(category.id)}
                  className={`nk-tile nk-action ${
                    isPrimary ? "nk-action-primary" : ""
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-3">
                    <span className="nk-circle nk-action-icon">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span
                      className="nk-caption-sm font-mono tabular-nums"
                      style={{
                        color: isPrimary ? "#9e9ea0" : "var(--nk-mute)",
                      }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <span className="mt-8 block">
                    <span className="nk-h-lg block mb-2">{category.title}</span>
                    <span
                      className="nk-caption block mb-6 font-normal"
                      style={{
                        color: isPrimary ? "#9e9ea0" : "var(--nk-mute)",
                      }}
                    >
                      {category.description}
                    </span>
                    <span
                      className={`nk-btn nk-btn-sm ${
                        isPrimary ? "nk-btn-onimage" : "nk-btn-primary"
                      }`}
                      style={{ pointerEvents: "none" }}
                    >
                      Start Quiz
                      <ChevronRight
                        className="nk-arrow w-4 h-4"
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};

export default QuizSelection;