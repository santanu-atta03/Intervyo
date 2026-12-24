import React from "react";
import { motion as Motion } from "framer-motion";
import {
  Brain,
  CheckCircle,
  Code2,
  MessageSquare,
  XCircle,
  Zap,
} from "lucide-react";

import "../../styles/resultsComponents.css";

const clamp = (value) =>
  Math.max(0, Math.min(100, Number(value) || 0));

const CircularProgress = ({ percentage }) => {
  const safePercentage = clamp(percentage);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset =
    circumference - (circumference * safePercentage) / 100;

  return (
    <div
      style={{
        position: "relative",
        width: 100,
        height: 100,
        flexShrink: 0,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width="100"
        height="100"
        style={{ transform: "rotate(-90deg)" }}
        aria-label={`${Math.round(safePercentage)}%`}
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="var(--rc-hairline-soft)"
          strokeWidth="8"
        />

        <Motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="var(--rc-ink)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.1, ease: "easeOut" }}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          color: "var(--rc-ink)",
          fontSize: 17,
          fontWeight: 500,
        }}
      >
        {Math.round(safePercentage)}%
      </div>
    </div>
  );
};

const StrengthList = ({ title, items = [], type = "strength" }) => {
  if (!items.length) return null;

  const isStrength = type === "strength";

  return (
    <div className="results-strength-section">
      <div className="results-strength-heading">
        {isStrength ? (
          <CheckCircle size={15} color="var(--rc-success)" />
        ) : (
          <XCircle size={15} color="var(--rc-danger)" />
        )}
        <span>{title}</span>
      </div>

      <ul className="results-strength-list">
        {items.map((item, index) => (
          <li key={`${item}-${index}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
};

const CategoryBreakdown = ({
  categories = {},
  detailed = false,
}) => {
  const categoryData = [
    {
      key: "technical",
      title: "Technical skills",
      icon: Code2,
      data: categories.technical || {},
    },
    {
      key: "communication",
      title: "Communication",
      icon: MessageSquare,
      data: categories.communication || {},
    },
    {
      key: "problemSolving",
      title: "Problem solving",
      icon: Brain,
      data: categories.problemSolving || {},
    },
    {
      key: "coding",
      title: "Coding",
      icon: Code2,
      data: categories.coding || {},
    },
  ];

  return (
    <Motion.section
      className="results-component"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      aria-labelledby="category-breakdown-heading"
    >
      <div className="results-component-header">
        <span className="results-component-header-icon">
          <Zap size={18} />
        </span>

        <div>
          <h3 id="category-breakdown-heading">
            Category breakdown
          </h3>
          <p className="results-component-subtitle">
            See how your interview performance was distributed across key skills.
          </p>
        </div>
      </div>

      <div className="results-categories">
        {categoryData
          .filter(
            (category) =>
              category.key !== "coding" ||
              Number(category.data.questionsAnswered) > 0,
          )
          .map((category, index) => {
            const Icon = category.icon;
            const data = category.data;
            const score = clamp(data.score);

            return (
              <Motion.article
                key={category.key}
                className="results-category"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -4 }}
              >
                <div className="results-category-header">
                  <Icon size={18} />
                  <h4>{category.title}</h4>
                </div>

                <div className="results-category-body">
                  <div className="results-category-score">
                    <CircularProgress percentage={score} />

                    <div>
                      <strong>{Math.round(score)}%</strong>
                      <span style={{ display: "block", marginTop: 5 }}>
                        Overall score
                      </span>
                    </div>
                  </div>

                  <div className="results-category-progress">
                    <Motion.div
                      className="results-category-progress-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${score}%` }}
                      transition={{
                        duration: 1,
                        delay: index * 0.1,
                      }}
                    />
                  </div>

                  {category.key === "technical" && (
                    <>
                      <div className="results-category-meta">
                        <span>Questions answered</span>
                        <strong>{data.questionsAnswered ?? 0}</strong>
                      </div>

                      {detailed && (
                        <div className="results-category-details">
                          <StrengthList
                            title="Strengths"
                            items={data.strengths || []}
                            type="strength"
                          />

                          <StrengthList
                            title="Areas to improve"
                            items={data.weaknesses || []}
                            type="weakness"
                          />
                        </div>
                      )}
                    </>
                  )}

                  {category.key === "coding" && (
                    <div className="results-category-meta">
                      <span>Questions answered</span>
                      <strong>{data.questionsAnswered ?? 0}</strong>
                    </div>
                  )}
                </div>
              </Motion.article>
            );
          })}
      </div>
    </Motion.section>
  );
};

export default CategoryBreakdown;