import React, { useContext, useEffect } from "react";
import { Clock } from "lucide-react";
import { ThemeContext } from "../shared/ThemeContext";
import { NIKE_CSS } from "../../pages/Dashboard";

const QuizTimer = ({ timeRemaining, setTimeRemaining, onTimeUp, isPaused }) => {
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";

  useEffect(() => {
    if (isPaused || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, isPaused, onTimeUp, setTimeRemaining]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const isLowTime = timeRemaining <= 10;

  return (
    <div className="nk-root inline-block" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      <div
        role="timer"
        aria-live="polite"
        className={`nk-chip font-mono tabular-nums text-base px-3.5 py-1.5 transition-colors ${
          isLowTime ? "animate-pulse" : ""
        }`}
        style={
          isLowTime
            ? {
                borderColor: "var(--nk-sale)",
                color: "var(--nk-sale)",
              }
            : undefined
        }
      >
        <Clock className="w-4 h-4" aria-hidden="true" />
        <span>{formatTime(timeRemaining)}</span>
      </div>
    </div>
  );
};

export default QuizTimer;