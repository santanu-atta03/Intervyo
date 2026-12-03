import React, { useContext } from "react";
import { motion } from "framer-motion";
import { Trophy, RefreshCcw, ArrowUpRight, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ThemeContext } from "../shared/ThemeContext";
import { NIKE_CSS } from "../../pages/Dashboard";

const QuizResults = ({ score, totalQuestions, onRetry, category }) => {
  const navigate = useNavigate();
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";
  const percentage = Math.round((score / totalQuestions) * 100);

  let message = "";
  let statusStyle = undefined;

  if (percentage >= 80) {
    message = "Outstanding! You're ready to ace it!";
    statusStyle = { color: "var(--nk-success)" };
  } else if (percentage >= 60) {
    message = "Good job! A little more polish and you're there.";
    statusStyle = { color: "var(--nk-ink)" };
  } else {
    message = "Keep practicing! You'll get better with every attempt.";
    statusStyle = { color: "var(--nk-mute)" };
  }

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      <div className="nk-container nk-section-last pt-6 md:pt-10 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Campaign Hero Summary */}
          <div className="nk-campaign p-8 md:p-12 text-center items-center">
            {category?.title && (
              <span className="nk-chip bg-white text-[#111111] border-white mb-6">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {category.title}
              </span>
            )}

            <div className="nk-circle w-16 h-16 bg-white text-[#111111] mb-6">
              <Trophy className="w-8 h-8" aria-hidden="true" />
            </div>

            <h2 className="nk-display text-5xl md:text-7xl mb-3">
              Quiz Completed
            </h2>
            <p className="nk-caption text-[#9e9ea0] max-w-md font-normal">
              Session summary and accuracy breakdown
            </p>
          </div>

          {/* Score Tile */}
          <div className="nk-tile p-8 md:p-10 mt-2 border border-[var(--nk-hairline)] text-center">
            <div className="nk-caption-sm uppercase tracking-wider nk-mute mb-3">
              Your Score
            </div>

            <div className="nk-display text-6xl md:text-8xl font-mono tabular-nums mb-3">
              {score}
              <span className="nk-h-xl nk-mute font-normal">
                /{totalQuestions}
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 mb-6">
              <span className="nk-chip font-mono tabular-nums">
                {percentage}% Accuracy
              </span>
            </div>

            <div className="nk-track nk-track-lg max-w-md mx-auto mb-6">
              <motion.div
                className={`nk-fill ${percentage >= 80 ? "nk-fill-success" : ""}`}
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>

            <p className="nk-body-strong" style={statusStyle}>
              {message}
            </p>
          </div>

          {/* Actions */}
          <div className="mt-8 pt-6 border-t border-[var(--nk-hairline)] flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={onRetry}
              className="nk-btn nk-btn-secondary border border-[var(--nk-hairline)]"
            >
              <RefreshCcw className="w-4 h-4" aria-hidden="true" />
              Retry Quiz
            </button>
            <button
              onClick={() => navigate("/interview")}
              className="nk-btn nk-btn-primary"
            >
              Proceed to Interview
              <ArrowUpRight className="nk-arrow w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default QuizResults;