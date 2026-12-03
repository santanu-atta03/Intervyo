import React, { useContext, useState, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import QuestionCard from "./QuestionCard";
import QuizTimer from "./QuizTimer";
import QuizResults from "./QuizResults";
import { IntervyoLoader } from "../Loader/Loader";
import { ThemeContext } from "../shared/ThemeContext";
import { NIKE_CSS } from "../../pages/Dashboard";

const QUESTION_TIMER_SECONDS = 30;

const QuizGame = ({ categoryId, categories, onBack }) => {
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(QUESTION_TIMER_SECONDS);
  const category = categories.find((item) => item.id === categoryId);

  useEffect(() => {
    // Reset timer when question changes
    setTimeRemaining(QUESTION_TIMER_SECONDS);
  }, [currentQuestionIndex]);

  const handleAnswerSelect = (answer) => {
    setSelectedAnswer(answer);
    setIsAnswered(true);

    if (answer === category.questions[currentQuestionIndex].correctAnswer) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex + 1 < category.questions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setIsAnswered(false);
    } else {
      setShowResults(true);
    }
  };

  const handleTimeUp = () => {
    if (!isAnswered) {
      setIsAnswered(true); // Reveal answer
      // Optionally auto-move to next or just show "Time's up" state
    }
  };

  if (!category || category.questions.length === 0) {
    return (
      <div
        className="nk-root flex items-center justify-center"
        data-nk-theme={nkTheme}
      >
        <style>{NIKE_CSS}</style>
        <IntervyoLoader label="Loading quiz" />
      </div>
    );
  }

  if (showResults) {
    return (
      <div className="nk-root" data-nk-theme={nkTheme}>
        <style>{NIKE_CSS}</style>
        <QuizResults
          score={score}
          totalQuestions={category.questions.length}
          onRetry={() => {
            setScore(0);
            setCurrentQuestionIndex(0);
            setShowResults(false);
            setIsAnswered(false);
            setSelectedAnswer(null);
          }}
          category={category}
          onBack={onBack}
        />
      </div>
    );
  }

  const currentQuestion = category.questions[currentQuestionIndex];
  const progressPercent = Math.round(
    ((currentQuestionIndex + 1) / category.questions.length) * 100,
  );

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      <main className="nk-container nk-section-last pt-6 md:pt-10 max-w-4xl">
        {/* Top Navigation & Timer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-[var(--nk-hairline)] nk-rise">
          <button
            onClick={onBack}
            className="nk-btn nk-btn-secondary nk-btn-sm"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </button>

          <div className="flex items-center gap-3">
            {category.title && (
              <span className="nk-chip hidden sm:inline-flex">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {category.title}
              </span>
            )}
            <span className="nk-chip font-mono tabular-nums">
              {String(currentQuestionIndex + 1).padStart(2, "0")} /{" "}
              {String(category.questions.length).padStart(2, "0")}
            </span>
            <QuizTimer
              timeRemaining={timeRemaining}
              setTimeRemaining={setTimeRemaining}
              onTimeUp={handleTimeUp}
              isPaused={isAnswered}
            />
          </div>
        </div>

        {/* Question Progress Track */}
        <div className="mb-8 nk-rise nk-d1">
          <div className="flex items-center justify-between mb-2">
            <span className="nk-caption-sm nk-mute uppercase tracking-wider">
              Question {currentQuestionIndex + 1} of{" "}
              {category.questions.length}
            </span>
            <span className="nk-caption-sm font-mono tabular-nums">
              Score: {score}
            </span>
          </div>
          <div
            className="nk-track nk-track-lg"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            aria-label="Quiz progress"
          >
            <div
              className="nk-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Question Card Stage */}
        <div className="nk-rise nk-d2">
          <AnimatePresence mode="wait">
            <QuestionCard
              key={currentQuestionIndex}
              question={currentQuestion}
              currentQuestionIndex={currentQuestionIndex}
              totalQuestions={category.questions.length}
              selectedAnswer={selectedAnswer}
              onAnswerSelect={handleAnswerSelect}
              isAnswered={isAnswered}
            />
          </AnimatePresence>
        </div>

        {/* Next / Finish Action */}
        <div className="mt-8 pt-6 border-t border-[var(--nk-hairline)] flex items-center justify-between gap-4 nk-rise nk-d3">
          <span className="nk-caption-sm nk-mute">
            {isAnswered
              ? "Answer locked in — continue when ready."
              : "Select an option to unlock the next question."}
          </span>

          <button
            onClick={handleNextQuestion}
            disabled={!isAnswered}
            className={`nk-btn ${
              isAnswered
                ? "nk-btn-primary"
                : "nk-btn-secondary opacity-40 cursor-not-allowed pointer-events-none"
            }`}
          >
            {currentQuestionIndex + 1 === category.questions.length
              ? "Finish Quiz"
              : "Next Question"}
            <ChevronRight className="nk-arrow w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </main>
    </div>
  );
};

export default QuizGame;