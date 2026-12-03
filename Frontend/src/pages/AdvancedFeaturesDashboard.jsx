import React, { useContext, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { IntervyoLoader } from "../components/Loader/Loader";
import { getCompanyRecommendations } from "../services/operations/recommendationAPI";
import { getUserCalendars } from "../services/operations/calendarAPI";
import { getTrendingQuestions } from "../services/operations/questionAPI";
import { findBuddies } from "../services/operations/buddyAPI";
import { ThemeContext } from "../components/shared/ThemeContext";
import { NIKE_CSS } from "./Dashboard";
import {
  Target,
  Calendar,
  MessageSquare,
  TrendingUp,
  Clock,
  ArrowUpRight,
  ChevronRight,
  Sparkles,
} from "lucide-react";

export default function AdvancedFeaturesDashboard() {
  const { token } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";

  const [recommendations, setRecommendations] = useState(null);
  const [calendars, setCalendars] = useState([]);
  const [trendingQuestions, setTrendingQuestions] = useState([]);
  const [buddies, setBuddies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetchDashboardData();
    }
  }, [token]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch all data in parallel
      const [recsData, calsData, questionsData, buddiesData] =
        await Promise.allSettled([
          getCompanyRecommendations(token),
          getUserCalendars("active", token),
          getTrendingQuestions(5),
          findBuddies({}, token),
        ]);

      if (recsData.status === "fulfilled") {
        setRecommendations(recsData.value.data);
      }
      if (calsData.status === "fulfilled") {
        setCalendars(calsData.value.data || []);
      }
      if (questionsData.status === "fulfilled") {
        setTrendingQuestions(questionsData.value.data || []);
      }
      if (buddiesData.status === "fulfilled") {
        setBuddies(buddiesData.value.data?.buddies || []);
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div
        className="nk-root flex items-center justify-center"
        data-nk-theme={nkTheme}
      >
        <style>{NIKE_CSS}</style>
        <IntervyoLoader label="Loading advanced features" />
      </div>
    );
  }

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      <main className="nk-container nk-section-last pt-8 md:pt-12">
        {/* Campaign Hero Block */}
        <section aria-label="Advanced Features">
          <div className="nk-campaign p-6 md:p-12 min-h-[300px] md:min-h-[360px]">
            <div className="flex items-center justify-between gap-4 mb-6 nk-rise">
              <span className="nk-chip bg-white text-[#111111] border-white">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                AI Preparation Suite
              </span>
            </div>

            <h1 className="nk-display nk-rise nk-d1 max-w-[16ch]">
              Advanced Features
            </h1>
            <p className="nk-campaign-sub nk-rise nk-d2 mt-3 text-white/85">
              AI-powered preparation tools for targeted practice, company
              readiness, and interview scheduling.
            </p>
          </div>
        </section>

        {/* Speech Practice Lab CTA */}
        <section className="nk-section" aria-labelledby="practice-lab-h">
          <div className="nk-tile nk-tile-ink bg-[#111111] text-white p-6 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 nk-rise">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 mb-3">
                <span className="nk-circle bg-white text-[#111111]">
                  <MessageSquare className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 id="practice-lab-h" className="nk-h-xl text-white">
                  Speech Practice Lab
                </h2>
              </div>
              <p className="nk-caption text-[#9e9ea0] font-normal">
                Practice interview answers with live transcript, WPM, and
                filler-word coaching — right in your browser.
              </p>
            </div>
            <button
              onClick={() => navigate("/practice-lab")}
              className="nk-btn nk-btn-onimage shrink-0"
            >
              Try It Now
              <ArrowUpRight className="nk-arrow w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Company Recommendations */}
        <section className="nk-section" aria-labelledby="recommendations-h">
          <div className="nk-head">
            <h2
              id="recommendations-h"
              className="nk-h-xl flex items-center gap-2.5"
            >
              <Target className="w-6 h-6" aria-hidden="true" />
              Recommended Companies
            </h2>
            <button
              onClick={() => navigate("/recommendations")}
              className="nk-link"
            >
              View All
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {recommendations?.bestFit && recommendations.bestFit.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {recommendations.bestFit.map((company, idx) => (
                <div
                  key={idx}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    navigate(`/recommendations/${company.company}`)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/recommendations/${company.company}`);
                    }
                  }}
                  className="nk-tile nk-stat cursor-pointer group nk-rise"
                  style={{ animationDelay: `${idx * 90}ms` }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className="nk-circle text-2xl"
                      aria-hidden="true"
                    >
                      {company.companyInfo?.logo || "🏢"}
                    </span>
                    <div className="text-right">
                      <div className="nk-h-xl font-mono tabular-nums">
                        {company.fitScore}%
                      </div>
                      <div className="nk-caption-sm nk-mute">Fit Score</div>
                    </div>
                  </div>

                  <div className="mt-8">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="nk-h-lg truncate">{company.company}</h3>
                      <ChevronRight
                        className="w-5 h-5 nk-mute transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                    <span
                      className="nk-chip"
                      style={
                        company.readinessLevel === "Excellent"
                          ? {
                              borderColor: "var(--nk-success)",
                              color: "var(--nk-success)",
                            }
                          : company.readinessLevel === "Needs Work" ||
                              company.readinessLevel === "Low"
                            ? {
                                borderColor: "var(--nk-sale)",
                                color: "var(--nk-sale)",
                              }
                            : undefined
                      }
                    >
                      {company.readinessLevel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="nk-tile p-12 items-center text-center nk-rise">
              <p className="nk-body-strong">No company matches yet.</p>
              <p className="nk-caption nk-mute mt-1 max-w-md">
                Complete some interviews to get personalized company
                recommendations!
              </p>
            </div>
          )}
        </section>

        {/* Interview Calendars */}
        <section className="nk-section" aria-labelledby="calendars-h">
          <div className="nk-head">
            <h2
              id="calendars-h"
              className="nk-h-xl flex items-center gap-2.5"
            >
              <Calendar className="w-6 h-6" aria-hidden="true" />
              Upcoming Interviews
            </h2>
            <button onClick={() => navigate("/calendar")} className="nk-link">
              Manage
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {calendars.length > 0 ? (
            <div className="border-b border-[var(--nk-hairline)]">
              {calendars.slice(0, 3).map((cal, idx) => {
                const daysRemaining = Math.ceil(
                  (new Date(cal.interviewDate) - new Date()) /
                    (1000 * 60 * 60 * 24),
                );
                return (
                  <div
                    key={cal._id}
                    onClick={() => navigate("/calendar")}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        navigate("/calendar");
                      }
                    }}
                    className="nk-row justify-between nk-rise"
                    style={{ animationDelay: `${idx * 90}ms` }}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="nk-score font-mono tabular-nums">
                        {daysRemaining}
                      </div>
                      <div className="min-w-0">
                        <h3 className="nk-body-strong truncate">
                          {cal.targetCompany}
                        </h3>
                        <p className="nk-caption nk-mute truncate">
                          {cal.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="nk-chip font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {daysRemaining} days remaining
                      </span>
                      <ChevronRight
                        className="w-5 h-5 hidden sm:block"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="nk-tile p-12 items-center text-center nk-rise">
              <p className="nk-body-strong">
                No upcoming interviews scheduled.
              </p>
              <p className="nk-caption nk-mute mt-1 mb-6">
                Add one to start preparing!
              </p>
              <button
                onClick={() => navigate("/calendar/new")}
                className="nk-btn nk-btn-primary nk-btn-sm"
              >
                Schedule Interview
                <ChevronRight className="nk-arrow w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Trending Questions */}
        <section className="nk-section" aria-labelledby="trending-h">
          <div className="nk-head">
            <h2
              id="trending-h"
              className="nk-h-xl flex items-center gap-2.5"
            >
              <TrendingUp className="w-6 h-6" aria-hidden="true" />
              Trending Questions
            </h2>
            <button onClick={() => navigate("/questions")} className="nk-link">
              Browse
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {trendingQuestions.length > 0 ? (
            <div className="border-b border-[var(--nk-hairline)]">
              {trendingQuestions.map((q, idx) => (
                <div
                  key={q._id}
                  onClick={() => navigate("/questions")}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate("/questions");
                    }
                  }}
                  className="nk-row nk-rise"
                  style={{ animationDelay: `${idx * 70}ms` }}
                >
                  <div className="nk-score font-mono tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="nk-body-strong line-clamp-2">{q.question}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {q.company && <span className="nk-chip">{q.company}</span>}
                      <span className="nk-caption-sm nk-mute font-mono">
                        {q.upvotes?.length || 0} upvotes
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className="w-5 h-5 hidden sm:block shrink-0"
                    aria-hidden="true"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="nk-tile p-12 items-center text-center nk-rise">
              <p className="nk-caption nk-mute">
                Complete interviews to find compatible study buddies!
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}