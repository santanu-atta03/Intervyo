import React, { useContext } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle } from "lucide-react";
import { ThemeContext } from "../shared/ThemeContext";
import { NIKE_CSS } from "../../pages/Dashboard";

const QuestionCard = ({
  question,
  currentQuestionIndex,
  totalQuestions,
  selectedAnswer,
  onAnswerSelect,
  isAnswered,
}) => {
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";
  const progressPercent = Math.round(
    ((currentQuestionIndex + 1) / totalQuestions) * 100,
  );

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      <div className="w-full max-w-3xl mx-auto">
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex justify-between nk-caption nk-mute mb-2 font-mono tabular-nums">
            <span>
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </span>
            <span>{progressPercent}% Complete</span>
          </div>
          <div className="nk-track">
            <motion.div
              className="nk-fill"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>

        {/* Question Card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          key={question.id}
          className="nk-tile p-6 md:p-8 border border-[var(--nk-hairline)]"
        >
          <div className="flex items-center gap-3 mb-4">
            <span className="nk-chip font-mono tabular-nums">
              Q{String(currentQuestionIndex + 1).padStart(2, "0")}
            </span>
          </div>

          <h2 className="nk-h-lg md:text-2xl mb-6">{question.text}</h2>

          <div className="space-y-3">
            {question.options.map((option, index) => {
              const isSelected = selectedAnswer === option;
              const isCorrect = option === question.correctAnswer;

              let rowClasses =
                "bg-[var(--nk-canvas)] border-[var(--nk-hairline)] text-[var(--nk-ink)] hover:border-[var(--nk-ink)]";
              let badgeClasses =
                "bg-[var(--nk-cloud)] text-[var(--nk-ink)] border-[var(--nk-hairline)]";

              if (isAnswered) {
                if (isSelected && !isCorrect) {
                  rowClasses =
                    "bg-[var(--nk-canvas)] border-[var(--nk-sale)] text-[var(--nk-sale)]";
                  badgeClasses =
                    "bg-[var(--nk-sale)] text-white border-[var(--nk-sale)]";
                } else if (isCorrect) {
                  rowClasses =
                    "bg-[var(--nk-canvas)] border-[var(--nk-success)] text-[var(--nk-success)]";
                  badgeClasses =
                    "bg-[var(--nk-success)] text-white border-[var(--nk-success)]";
                } else {
                  rowClasses =
                    "bg-[var(--nk-canvas)] border-[var(--nk-hairline-soft)] text-[var(--nk-mute)] opacity-50";
                }
              } else if (isSelected) {
                rowClasses =
                  "bg-[var(--nk-ink)] border-[var(--nk-ink)] text-[var(--nk-on-ink)]";
                badgeClasses =
                  "bg-[var(--nk-on-ink)] text-[var(--nk-ink)] border-[var(--nk-on-ink)]";
              }

              return (
                <motion.button
                  key={index}
                  whileTap={!isAnswered ? { scale: 0.985 } : {}}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => !isAnswered && onAnswerSelect(option)}
                  className={`w-full text-left p-4 border transition-all duration-200 flex items-center justify-between gap-4 ${rowClasses} ${
                    isAnswered ? "cursor-default" : "cursor-pointer"
                  }`}
                  disabled={isAnswered}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-7 h-7 shrink-0 inline-flex items-center justify-center border nk-caption-sm font-mono ${badgeClasses}`}
                    >
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="nk-body-strong font-normal">
                      {option}
                    </span>
                  </div>

                  {isAnswered && isCorrect && (
                    <CheckCircle2
                      className="w-5 h-5 shrink-0"
                      style={{ color: "var(--nk-success)" }}
                      aria-hidden="true"
                    />
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <XCircle
                      className="w-5 h-5 shrink-0"
                      style={{ color: "var(--nk-sale)" }}
                      aria-hidden="true"
                    />
                  )}
                </motion.button>
              );
            })}
          </div>

          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 pt-5 border-t border-[var(--nk-hairline)] overflow-hidden"
            >
              <p className="nk-caption-sm uppercase tracking-wider nk-mute mb-1.5">
                Explanation
              </p>
              <p className="nk-caption font-normal leading-relaxed">
                {question.explanation}
              </p>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default QuestionCard;