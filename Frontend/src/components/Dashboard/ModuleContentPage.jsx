import React, { useContext, useState, useEffect } from "react";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  MessageSquare,
  BarChart3,
  Bookmark,
  Share2,
  Download,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { useSelector } from "react-redux";
import { notify } from "../../utils/sileoNotifications";
import { IntervyoLoader } from "../Loader/Loader";
import { ThemeContext } from "../shared/ThemeContext";
import { NIKE_CSS } from "../../pages/Dashboard";

const API_BASE_URL = "https://intervyo.onrender.com/api";

function ModuleContent({ content }) {
  const renderContent = () => {
    if (!content) {
      return <p className="nk-caption nk-mute">No content available</p>;
    }

    const paragraphs = content.split("\n\n").filter((p) => p.trim());

    return paragraphs.map((para, idx) => {
      if (para.startsWith("# ")) {
        return (
          <h1 key={idx} className="nk-h-xl mb-4 mt-2">
            {para.slice(2)}
          </h1>
        );
      }
      if (para.startsWith("## ")) {
        return (
          <h2
            key={idx}
            className="nk-h-lg mb-3 mt-8 pt-4 border-t border-[var(--nk-hairline-soft)]"
          >
            {para.slice(3)}
          </h2>
        );
      }
      if (para.startsWith("### ")) {
        return (
          <h3 key={idx} className="nk-h-md mb-2 mt-6">
            {para.slice(4)}
          </h3>
        );
      }

      if (para.includes("\n- ") || para.startsWith("- ")) {
        const items = para
          .split("\n")
          .filter((item) => item.trim().startsWith("- "));
        return (
          <ul key={idx} className="space-y-2.5 mb-6 pl-1">
            {items.map((item, i) => (
              <li
                key={i}
                className="nk-body-strong font-normal flex items-start gap-3"
              >
                <span className="nk-mute select-none">—</span>
                <span>{item.slice(2)}</span>
              </li>
            ))}
          </ul>
        );
      }

      return (
        <p key={idx} className="nk-body-strong font-normal mb-5 leading-relaxed">
          {para}
        </p>
      );
    });
  };

  return <div>{renderContent()}</div>;
}

// Module Content Page Component
function ModuleContentPage({ moduleId, onBack, onNextModule, onPrevModule }) {
  const { token } = useSelector((state) => state.auth);
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";

  const [module, setModule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showNotes, setShowNotes] = useState(false);
  const [note, setNote] = useState("");
  const [completing, setCompleting] = useState(false);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    fetchModuleData();
  }, [moduleId]);

  const fetchModuleData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/learning-hub/modules/${moduleId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch module");
      }

      const data = await response.json();
      console.log("Module data : ", data);
      setModule(data.data);
    } catch (err) {
      console.error("Error fetching module:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    setCompleting(true);
    const timeSpent = Math.floor((Date.now() - startTime) / 60000);

    try {
      const response = await fetch(
        `${API_BASE_URL}/learning-hub/modules/${moduleId}/complete`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ timeSpent: Math.max(timeSpent, 1) }),
        },
      );

      if (response.ok) {
        const data = await response.json();
        notify.success(data.message);
        notify.success(`You earned ${data.data.xpAwarded} XP!`);
        await fetchModuleData();
      } else {
        const error = await response.json();
        notify.error(error.message || "Failed to mark complete!");
      }
    } catch (err) {
      console.error("Error marking complete:", err);
      notify.error("Failed to mark complete. Please try again.");
    } finally {
      setCompleting(false);
    }
  };

  const handleSaveNote = async () => {
    if (!note.trim()) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/learning-hub/modules/${moduleId}/notes`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: note }),
        },
      );

      if (response.ok) {
        notify.success("Note saved sucessfully");
        setNote("");
        setShowNotes(false);
      }
    } catch (err) {
      notify.error("Error saving note");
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

  if (loading) {
    return (
      <div
        className="nk-root flex items-center justify-center"
        data-nk-theme={nkTheme}
      >
        <style>{NIKE_CSS}</style>
        <IntervyoLoader label="Loading module content" />
      </div>
    );
  }

  if (error || !module) {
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
          <h2 className="nk-h-xl mb-2">Oops!</h2>
          <p className="nk-caption nk-mute mb-6 font-normal">
            {error || "Module not found"}
          </p>
          <button onClick={onBack} className="nk-btn nk-btn-primary">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const content = module.content?.content || module.content || "";
  const isCompleted = module.isCompleted || false;

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      {/* Top Bar */}
      <header className="sticky top-0 z-50 bg-[var(--nk-canvas)] border-b border-[var(--nk-hairline)]">
        <div className="nk-container py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <button
                onClick={onBack}
                className="nk-icon-btn border border-[var(--nk-hairline)] shrink-0"
                aria-label="Back to course"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 nk-caption-sm nk-mute mb-0.5 truncate">
                  <span aria-hidden="true">{module.topicId?.icon || "📚"}</span>
                  <span className="truncate">
                    {module.topicId?.title || "Course"}
                  </span>
                </div>
                <h1 className="nk-h-lg truncate">{module.title}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => setShowNotes(!showNotes)}
                className="nk-btn nk-btn-secondary nk-btn-sm border border-[var(--nk-hairline)]"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                Notes
              </button>
              {!isCompleted && (
                <button
                  onClick={handleComplete}
                  disabled={completing}
                  className="nk-btn nk-btn-primary nk-btn-sm disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" aria-hidden="true" />
                  {completing ? "Saving..." : "Mark Complete"}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="nk-container nk-section-last pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Lesson Column */}
          <div className="lg:col-span-3 space-y-6">
            <article className="nk-tile p-6 md:p-10 border border-[var(--nk-hairline)] nk-rise">
              <div className="flex flex-wrap items-center gap-4 mb-6 pb-6 border-b border-[var(--nk-hairline)]">
                <span className="nk-chip font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {module.estimatedMinutes} min read
                </span>
                {isCompleted && (
                  <span
                    className="nk-chip"
                    style={{
                      borderColor: "var(--nk-success)",
                      color: "var(--nk-success)",
                    }}
                  >
                    <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Completed
                  </span>
                )}
              </div>

              <div className="max-w-none">
                <ModuleContent content={content} />
              </div>

              {/* Prev / Next Module Navigation */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mt-12 pt-6 border-t border-[var(--nk-hairline)]">
                {module.prevModule ? (
                  <button
                    onClick={() => onPrevModule(module.prevModule._id)}
                    className="nk-btn nk-btn-secondary justify-start px-5 py-3 h-auto border border-[var(--nk-hairline)]"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="text-left">
                      <span className="block nk-caption-sm nk-mute">
                        Previous
                      </span>
                      <span className="block nk-caption">
                        {module.prevModule.title}
                      </span>
                    </span>
                  </button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {module.nextModule && (
                  <button
                    onClick={() => onNextModule(module.nextModule._id)}
                    className="nk-btn nk-btn-primary justify-between sm:justify-end px-6 py-3 h-auto"
                  >
                    <span className="text-left sm:text-right">
                      <span className="block nk-caption-sm opacity-75">
                        Next
                      </span>
                      <span className="block nk-caption">
                        {module.nextModule.title}
                      </span>
                    </span>
                    <ChevronRight
                      className="nk-arrow w-4 h-4 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
            </article>

            {isCompleted && (
              <div
                className="nk-tile p-6 border nk-rise nk-d1"
                style={{ borderColor: "var(--nk-success)" }}
              >
                <div className="flex items-center gap-4">
                  <span
                    className="nk-circle"
                    style={{
                      background: "var(--nk-success)",
                      color: "#ffffff",
                    }}
                  >
                    <CheckCircle className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="nk-h-lg mb-1">Module Completed!</h3>
                    <p className="nk-caption nk-mute font-normal">
                      Great job! Keep up the momentum.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {showNotes && (
              <div className="nk-tile p-6 md:p-8 border border-[var(--nk-hairline)] nk-rise">
                <h3 className="nk-h-lg mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" aria-hidden="true" />
                  Your Notes
                </h3>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Write your notes here..."
                  className="w-full bg-[var(--nk-canvas)] text-[var(--nk-ink)] border border-[var(--nk-hairline)] p-4 min-h-[150px] nk-body-strong font-normal focus:outline-none focus:border-[var(--nk-ink)]"
                />
                <div className="flex flex-wrap gap-3 mt-4">
                  <button
                    onClick={handleSaveNote}
                    className="nk-btn nk-btn-primary nk-btn-sm"
                  >
                    Save Note
                  </button>
                  <button
                    onClick={() => setShowNotes(false)}
                    className="nk-btn nk-btn-secondary nk-btn-sm border border-[var(--nk-hairline)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-4">
            <div className="nk-tile nk-tile-ink bg-[#111111] text-white p-6 nk-rise">
              <h3 className="nk-h-lg text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5" aria-hidden="true" />
                Your Progress
              </h3>
              <div className="nk-h-xl text-white mb-1">
                {isCompleted ? "Completed" : "Learning"}
              </div>
              <div className="nk-caption-sm text-[#9e9ea0] mb-4">
                {isCompleted ? "Module logged" : "Keep going!"}
              </div>
              <div className="nk-track">
                <div
                  className={`nk-fill ${isCompleted ? "nk-fill-success" : ""}`}
                  style={{ width: isCompleted ? "100%" : "45%" }}
                />
              </div>
            </div>

            <div className="nk-tile p-6 border border-[var(--nk-hairline)] nk-rise nk-d1">
              <h3 className="nk-h-lg mb-4">Quick Actions</h3>
              <div className="space-y-2.5">
                <button className="nk-btn nk-btn-secondary nk-btn-sm w-full justify-center border border-[var(--nk-hairline)]">
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  Bookmark
                </button>
                <button
                  onClick={() => handleShareModule(module, module.topicId._id)}
                  className="nk-btn nk-btn-secondary nk-btn-sm w-full justify-center border border-[var(--nk-hairline)]"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  Share
                </button>
                <button
                  onClick={() => handleDownloadModule(module, content)}
                  className="nk-btn nk-btn-primary nk-btn-sm w-full justify-center"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default ModuleContentPage;