import React, { useContext, useState, useEffect } from "react";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Target,
  CheckCircle,
  Lock,
  ChevronRight,
  TrendingUp,
  Lightbulb,
  Share2,
  Bookmark,
  Download,
  AlertCircle,
  FileText,
  Code,
  HelpCircle,
} from "lucide-react";
import { useSelector } from "react-redux";
import { notify } from "../../utils/sileoNotifications";
import { IntervyoLoader } from "../Loader/Loader";
import { ThemeContext } from "../shared/ThemeContext";
import { NIKE_CSS } from "../../pages/Dashboard";
import { BASE_URL } from "../../services/apis.js";

const API_BASE_URL = `${BASE_URL}/learning-hub`;

export function TopicDetailPage({ topicId, onBack, onModuleSelect }) {
  const { token } = useSelector((state) => state.auth);
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";

  const [topic, setTopic] = useState(null);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);

  useEffect(() => {
    fetchTopicData();
  }, [topicId]);

  const fetchTopicData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/topics/${topicId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch topic");
      }

      const data = await response.json();
      if (!data.success || !data.data) {
        throw new Error(data.message || "Failed to fetch topic");
      }

      setIsEnrolled(data.data.isEnrolled);
      setTopic(data.data.topic);
      setModules(data.data.modules || []);

      if (
        data.data.isEnrolled &&
        (!data.data.modules || data.data.modules.length === 0)
      ) {
        setError(
          "You are enrolled, but course content is not available yet. Please try again later.",
        );
      }
    } catch (err) {
      console.error("Error fetching topic:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
    setEnrolling(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/topics/${topicId}/enroll`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();
      if (response.ok && data.success) {
        notify.success(data.message);
        if (data.data?.xpAwarded) {
          notify.success(`You earned ${data.data.xpAwarded} XP!`);
        }
        if (data.data?.contentGenerationPending) {
          notify.error(
            "You are enrolled, but course content could not be generated yet. Please try again later.",
          );
        }
        setIsEnrolled(true);

        // Wait 2 seconds then refresh to show generated modules
        setTimeout(() => {
          fetchTopicData();
        }, 2000);
      } else {
        notify.error(data.message || "Failed to enroll");
      }
    } catch (err) {
      console.error("Error enrolling:", err);
      notify.error("Failed to enroll. Please try again.");
    } finally {
      setEnrolling(false);
    }
  };

  const handleShareCourse = async (topic) => {
    const shareData = {
      title: topic.title,
      text: `Check out this course: ${topic.title} - ${topic.description}`,
      url: `${window.location.origin}/learning-hub/topics/${topic._id}`,
    };

    try {
      // Check if Web Share API is supported
      if (navigator.share) {
        await navigator.share(shareData);
        notify.success("Course shared successfully!");
      } else {
        // Fallback: Copy to clipboard
        await navigator.clipboard.writeText(shareData.url);
        notify.success("Course link copied to clipboard!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Error sharing:", error);
        notify.error("Failed to share course");
      }
    }
  };

  const handleDownloadResources = async (topic, modules, token) => {
    try {
      notify.info("Preparing resources for download...");

      // Create markdown content with all modules
      let markdownContent = `# ${topic.title}\n\n`;
      markdownContent += `**Description:** ${topic.description}\n\n`;
      markdownContent += `**Domain:** ${topic.domain}\n`;
      markdownContent += `**Difficulty:** ${topic.difficulty}\n`;
      markdownContent += `**Estimated Hours:** ${topic.estimatedHours}h\n\n`;

      if (topic.prerequisites && topic.prerequisites.length > 0) {
        markdownContent += `## Prerequisites\n`;
        topic.prerequisites.forEach((prereq) => {
          markdownContent += `- ${prereq}\n`;
        });
        markdownContent += "\n";
      }

      markdownContent += `---\n\n`;
      markdownContent += `## Course Modules\n\n`;

      // Fetch and add each module's content
      for (const module of modules) {
        markdownContent += `### ${module.title}\n\n`;
        markdownContent += `**Duration:** ${module.estimatedMinutes} minutes\n`;
        markdownContent += `**Type:** ${module.contentType}\n\n`;

        try {
          // Fetch module content
          const response = await fetch(
            `https://intervyo.onrender.com/api/learning-hub/modules/${module._id}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            },
          );

          if (response.ok) {
            const data = await response.json();
            const content = data.data.content;

            if (typeof content === "object" && content.content) {
              markdownContent += content.content + "\n\n";
            } else if (typeof content === "string") {
              markdownContent += content + "\n\n";
            }
          }
        } catch (err) {
          console.error(`Error fetching module ${module.title}:`, err);
          markdownContent += `_Content not available_\n\n`;
        }

        markdownContent += `---\n\n`;
      }

      // Add footer
      markdownContent += `\n\n---\n`;
      markdownContent += `Generated on: ${new Date().toLocaleDateString()}\n`;
      markdownContent += `Course URL: ${window.location.origin}/learning-hub/topics/${topic._id}\n`;

      // Create blob and download
      const blob = new Blob([markdownContent], { type: "text/markdown" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${topic.title.replace(/[^a-z0-9]/gi, "_")}_course_notes.md`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      notify.success("Resources downloaded successfully!");
    } catch (error) {
      console.error("Error downloading resources:", error);
      notify.error("Failed to download resources");
    }
  };

  const handleDownloadModule = (module, content) => {
    try {
      let markdownContent = `# ${module.title}\n\n`;
      markdownContent += `**Duration:** ${module.estimatedMinutes} minutes\n`;
      markdownContent += `**Type:** ${module.contentType}\n\n`;
      markdownContent += `---\n\n`;

      if (typeof content === "object" && content.content) {
        markdownContent += content.content;
      } else if (typeof content === "string") {
        markdownContent += content;
      }

      markdownContent += `\n\n---\n`;
      markdownContent += `Downloaded on: ${new Date().toLocaleDateString()}\n`;

      const blob = new Blob([markdownContent], { type: "text/markdown" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${module.title.replace(/[^a-z0-9]/gi, "_")}.md`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      notify.success("Module downloaded successfully!");
    } catch (error) {
      console.error("Error downloading module:", error);
      notify.error("Failed to download module");
    }
  };

  const handleShareModule = async (module, topicId) => {
    const shareData = {
      title: module.title,
      text: `Check out this module: ${module.title}`,
      url: `${window.location.origin}/learning-hub/topics/${topicId}/modules/${module._id}`,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        notify.success("Module shared successfully!");
      } else {
        await navigator.clipboard.writeText(shareData.url);
        notify.success("Module link copied to clipboard!");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Error sharing:", error);
        notify.error("Failed to share module");
      }
    }
  };

  const getContentTypeIcon = (type) => {
    switch (type) {
      case "text":
        return <FileText className="w-5 h-5" aria-hidden="true" />;
      case "code":
        return <Code className="w-5 h-5" aria-hidden="true" />;
      case "quiz":
        return <HelpCircle className="w-5 h-5" aria-hidden="true" />;
      case "project":
        return <Target className="w-5 h-5" aria-hidden="true" />;
      default:
        return <BookOpen className="w-5 h-5" aria-hidden="true" />;
    }
  };

  if (loading) {
    return (
      <div
        className="nk-root flex items-center justify-center"
        data-nk-theme={nkTheme}
      >
        <style>{NIKE_CSS}</style>
        <IntervyoLoader label="Loading course content" />
      </div>
    );
  }

  if (!topic) {
    return (
      <div
        className="nk-root min-h-screen flex items-center justify-center p-6"
        data-nk-theme={nkTheme}
      >
        <style>{NIKE_CSS}</style>
        <div className="nk-tile p-10 max-w-md w-full text-center border border-[var(--nk-hairline)] nk-rise">
          <AlertCircle
            className="w-12 h-12 mx-auto mb-4"
            style={{ color: "var(--nk-sale)" }}
            aria-hidden="true"
          />
          <p className="nk-body-strong mb-6">Topic not found</p>
          <button onClick={onBack} className="nk-btn nk-btn-primary">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const userProgress = topic.userProgress;
  const completedCount = modules.filter((m) =>
    userProgress?.completedModules?.some((cm) => cm.moduleId === m._id),
  ).length;
  const progressPct = userProgress?.progressPercentage || 0;

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      <main className="nk-container nk-section-last pt-6 md:pt-10">
        <button
          onClick={onBack}
          className="nk-btn nk-btn-secondary nk-btn-sm mb-6 nk-rise"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Learning Hub</span>
        </button>

        {error && (
          <div
            className="nk-tile p-4 mb-6 border flex items-start gap-3 nk-rise"
            style={{ borderColor: "var(--nk-sale)" }}
          >
            <AlertCircle
              className="w-5 h-5 shrink-0 mt-0.5"
              style={{ color: "var(--nk-sale)" }}
              aria-hidden="true"
            />
            <p className="nk-caption font-normal">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left / Main Course Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="nk-tile p-6 md:p-8 border border-[var(--nk-hairline)] nk-rise">
              <div className="flex flex-col sm:flex-row items-start gap-6 mb-6">
                <div className="w-20 h-20 bg-[var(--nk-canvas)] border border-[var(--nk-hairline)] flex items-center justify-center text-4xl shrink-0">
                  {topic.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    {topic.domain && (
                      <span className="nk-chip">{topic.domain}</span>
                    )}
                    {topic.difficulty && (
                      <span className="nk-chip">{topic.difficulty}</span>
                    )}
                  </div>
                  <h1 className="nk-h-xl mb-3">{topic.title}</h1>
                  <p className="nk-body-strong font-normal nk-mute leading-relaxed">
                    {topic.description}
                  </p>
                </div>
              </div>

              {isEnrolled && userProgress && (
                <div className="mb-8 pt-6 border-t border-[var(--nk-hairline)]">
                  <div className="flex justify-between items-center mb-2">
                    <span className="nk-caption nk-mute">Course Progress</span>
                    <span className="nk-body-strong font-mono tabular-nums">
                      {progressPct}%
                    </span>
                  </div>
                  <div className="nk-track nk-track-lg">
                    <div
                      className={`nk-fill ${progressPct === 100 ? "nk-fill-success" : ""}`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-6 mt-4 nk-caption-sm nk-mute">
                    <div className="flex items-center gap-2">
                      <CheckCircle
                        className="w-4 h-4"
                        style={{ color: "var(--nk-success)" }}
                        aria-hidden="true"
                      />
                      <span>
                        {completedCount}/{modules.length} modules completed
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {Math.floor((userProgress.totalTimeSpent || 0) / 60)}h{" "}
                        {(userProgress.totalTimeSpent || 0) % 60}m invested
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div className="bg-[var(--nk-canvas)] border border-[var(--nk-hairline)] p-4 text-center">
                  <Clock
                    className="w-5 h-5 mx-auto mb-2 nk-mute"
                    aria-hidden="true"
                  />
                  <div className="nk-h-lg font-mono tabular-nums mb-0.5">
                    {topic.estimatedHours}h
                  </div>
                  <div className="nk-caption-sm nk-mute">Total Duration</div>
                </div>
                <div className="bg-[var(--nk-canvas)] border border-[var(--nk-hairline)] p-4 text-center">
                  <BookOpen
                    className="w-5 h-5 mx-auto mb-2 nk-mute"
                    aria-hidden="true"
                  />
                  <div className="nk-h-lg font-mono tabular-nums mb-0.5">
                    {modules.length}
                  </div>
                  <div className="nk-caption-sm nk-mute">Modules</div>
                </div>
                <div className="bg-[var(--nk-canvas)] border border-[var(--nk-hairline)] p-4 text-center">
                  <TrendingUp
                    className="w-5 h-5 mx-auto mb-2 nk-mute"
                    aria-hidden="true"
                  />
                  <div className="nk-h-lg mb-0.5">{topic.difficulty}</div>
                  <div className="nk-caption-sm nk-mute">Level</div>
                </div>
              </div>

              {!isEnrolled && (
                <div className="mt-6">
                  <button
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="nk-btn nk-btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {enrolling
                      ? "Enrolling & Generating Content..."
                      : "Enroll Now & Start Learning"}
                    <ChevronRight className="nk-arrow w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {modules.length > 0 && (
              <div className="nk-tile p-6 md:p-8 border border-[var(--nk-hairline)] nk-rise nk-d1">
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div className="flex items-center gap-3">
                    <BookOpen className="w-6 h-6" aria-hidden="true" />
                    <h2 className="nk-h-xl">Course Curriculum</h2>
                  </div>
                  <span className="nk-caption nk-mute font-mono tabular-nums">
                    {modules.length} modules
                  </span>
                </div>

                <div className="border-b border-[var(--nk-hairline)]">
                  {modules.map((module, index) => {
                    const isCompleted = userProgress?.completedModules?.some(
                      (cm) => cm.moduleId === module._id,
                    );
                    const isLocked = !isEnrolled;
                    const isCurrent = isEnrolled && !isCompleted && !isLocked;

                    return (
                      <div
                        key={module._id}
                        onClick={() => !isLocked && onModuleSelect(module._id)}
                        role={!isLocked ? "button" : undefined}
                        tabIndex={!isLocked ? 0 : undefined}
                        onKeyDown={(e) => {
                          if (
                            !isLocked &&
                            (e.key === "Enter" || e.key === " ")
                          ) {
                            e.preventDefault();
                            onModuleSelect(module._id);
                          }
                        }}
                        className={`nk-row justify-between ${
                          isLocked
                            ? "opacity-55 cursor-not-allowed hover:bg-transparent hover:px-0"
                            : ""
                        }`}
                      >
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div
                            className="nk-score w-12 h-12 text-base font-mono tabular-nums shrink-0"
                            style={
                              isCompleted
                                ? {
                                    border: "1px solid var(--nk-success)",
                                    color: "var(--nk-success)",
                                  }
                                : isCurrent
                                  ? {
                                      background: "var(--nk-ink)",
                                      color: "var(--nk-on-ink)",
                                    }
                                  : undefined
                            }
                          >
                            {isCompleted ? (
                              <CheckCircle className="w-5 h-5" aria-hidden="true" />
                            ) : isLocked ? (
                              <Lock className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              getContentTypeIcon(module.contentType)
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-0.5">
                              <span className="nk-caption-sm nk-mute font-mono tabular-nums">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <h3 className="nk-body-strong truncate">
                                {module.title}
                              </h3>
                              {isCurrent && (
                                <span className="nk-chip">Up next</span>
                              )}
                            </div>
                            <p className="nk-caption nk-mute font-normal line-clamp-1">
                              {module.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="nk-caption-sm nk-mute font-mono tabular-nums flex items-center gap-1">
                            <Clock className="w-4 h-4" aria-hidden="true" />
                            {module.estimatedMinutes} min
                          </div>

                          {!isLocked && (
                            <span
                              className={`nk-btn nk-btn-sm ${
                                isCurrent
                                  ? "nk-btn-primary"
                                  : "nk-btn-secondary border border-[var(--nk-hairline)]"
                              }`}
                            >
                              {isCompleted
                                ? "Review"
                                : isCurrent
                                  ? "Continue"
                                  : "Start"}
                              <ChevronRight
                                className="nk-arrow w-4 h-4"
                                aria-hidden="true"
                              />
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-4">
            {topic.prerequisites && topic.prerequisites.length > 0 && (
              <div className="nk-tile p-6 border border-[var(--nk-hairline)] nk-rise">
                <h3 className="nk-h-lg mb-4 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5" aria-hidden="true" />
                  Prerequisites
                </h3>
                <ul className="space-y-2.5">
                  {topic.prerequisites.map((prereq, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 nk-caption font-normal"
                    >
                      <span className="nk-mute select-none">—</span>
                      <span>{prereq}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {topic.tags && topic.tags.length > 0 && (
              <div className="nk-tile p-6 border border-[var(--nk-hairline)] nk-rise nk-d1">
                <h3 className="nk-h-lg mb-4">Topics Covered</h3>
                <div className="flex flex-wrap gap-2">
                  {topic.tags.map((tag, idx) => (
                    <span key={idx} className="nk-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="nk-tile nk-tile-ink bg-[#111111] text-white p-6 space-y-2.5 nk-rise nk-d2">
              <h3 className="nk-h-lg text-white mb-2">Course Actions</h3>
              <button className="nk-btn nk-btn-secondary nk-btn-sm w-full justify-center bg-white/10 text-white hover:bg-white/20">
                <Bookmark className="w-4 h-4" aria-hidden="true" />
                Save for Later
              </button>
              <button
                onClick={() => handleShareModule(module, module.topicId._id)}
                className="nk-btn nk-btn-secondary nk-btn-sm w-full justify-center bg-white/10 text-white hover:bg-white/20"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                Share Course
              </button>
              <button
                onClick={() => handleDownloadModule(module, content)}
                className="nk-btn nk-btn-onimage nk-btn-sm w-full justify-center"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Download Resources
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}