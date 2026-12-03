import React, { useContext, useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Trophy,
  Award,
  Crown,
  Sparkles,
  Lock,
  TrendingUp,
  Flame,
  Target,
  Brain,
  ChevronLeft,
  Filter,
  Search,
  CheckCircle,
} from "lucide-react";
import { LightningLoader } from "../Loader/Loader";
import AchievementModal from "../Dashboard/AchievementModal";
import { ThemeContext } from "../shared/ThemeContext";
import { NIKE_CSS } from "../../pages/Dashboard";

export default function Achievements() {
  const navigate = useNavigate();
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.profile);
  const { theme } = useContext(ThemeContext);
  const nkTheme = theme === "dark" ? "dark" : "light";

  const [loading, setLoading] = useState(true);
  const [achievements, setAchievements] = useState([]);
  const [groupedAchievements, setGroupedAchievements] = useState({});
  const [stats, setStats] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedRarity, setSelectedRarity] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAchievement, setSelectedAchievement] = useState(null);

  useEffect(() => {
    fetchAchievements();
    fetchStats();
  }, [token]);

  const fetchAchievements = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${import.meta.env.VITE_BASE_URL}/api/achievements/all`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (data.success) {
        setAchievements(data.data.all);
        setGroupedAchievements(data.data.grouped);
      }
    } catch (error) {
      console.error("Error fetching achievements:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BASE_URL}/api/achievements/stats`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error("Error fetching achievement stats:", error);
    }
  };

  const getRarityStyle = (rarity, earned) => {
    if (!earned) {
      return {
        borderColor: "var(--nk-hairline-soft)",
        color: "var(--nk-mute)",
      };
    }
    if (rarity === "legendary") {
      return {
        borderColor: "#c08b35",
        color: "#c08b35",
      };
    }
    if (rarity === "epic") {
      return {
        borderColor: "var(--nk-ink)",
        color: "var(--nk-ink)",
      };
    }
    if (rarity === "rare") {
      return {
        borderColor: "var(--nk-success)",
        color: "var(--nk-success)",
      };
    }
    return {
      borderColor: "var(--nk-hairline)",
      color: "var(--nk-mute)",
    };
  };

  const getCategoryIcon = (category) => {
    const icons = {
      milestone: Target,
      streak: Flame,
      performance: TrendingUp,
      mastery: Brain,
      special: Sparkles,
    };
    return icons[category] || Trophy;
  };

  const filteredAchievements = achievements.filter((achievement) => {
    const matchesCategory =
      selectedCategory === "all" || achievement.category === selectedCategory;
    const matchesRarity =
      selectedRarity === "all" || achievement.rarity === selectedRarity;
    const matchesSearch =
      achievement.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      achievement.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesRarity && matchesSearch;
  });

  const categories = [
    "all",
    "milestone",
    "streak",
    "performance",
    "mastery",
    "special",
  ];
  const rarities = ["all", "common", "rare", "epic", "legendary"];

  if (loading) {
    return (
      <div
        className="nk-root flex items-center justify-center"
        data-nk-theme={nkTheme}
      >
        <style>{NIKE_CSS}</style>
        <LightningLoader />
      </div>
    );
  }

  return (
    <div className="nk-root" data-nk-theme={nkTheme}>
      <style>{NIKE_CSS}</style>

      {/* Navigation Bar */}
      <nav className="sticky top-0 z-40 h-20 bg-[var(--nk-canvas)] border-b border-[var(--nk-hairline)]">
        <div className="nk-container h-full">
          <div className="flex items-center justify-between h-full">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate("/dashboard")}
                className="nk-icon-btn border border-[var(--nk-hairline)]"
                aria-label="Back to dashboard"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-3">
                <span className="nk-circle border border-[var(--nk-hairline)]">
                  <Trophy className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="nk-h-lg">Achievements</h1>
                  <p className="nk-caption-sm nk-mute">Track your progress</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="nk-container nk-section-last pt-8">
        {/* Campaign Hero Block */}
        <section className="mb-8" aria-label="Achievements Overview">
          <div className="nk-campaign p-6 md:p-12 min-h-[260px] md:min-h-[320px]">
            <div className="flex items-center justify-between gap-4 mb-6 nk-rise">
              <span className="nk-chip bg-white text-[#111111] border-white">
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                Hall of Fame
              </span>
              {stats && (
                <span className="nk-caption text-[#9e9ea0] font-mono tabular-nums">
                  {stats.earnedCount}/{stats.totalAchievements} Unlocked
                </span>
              )}
            </div>

            <h2 className="nk-display nk-rise nk-d1 max-w-[16ch]">
              Achievements
            </h2>
            <p className="nk-campaign-sub nk-rise nk-d2 mt-3 text-white/85">
              Milestones, streaks, and mastery badges earned across your
              interviews.
            </p>
          </div>
        </section>

        {/* Stats Overview */}
        {stats && (
          <section className="mb-8" aria-label="Achievement Statistics">
            <div className="nk-grid-4">
              <div className="nk-tile nk-stat nk-rise">
                <div className="flex items-start justify-between">
                  <span className="nk-circle">
                    <Trophy className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="nk-chip font-mono tabular-nums">Total</span>
                </div>
                <div className="mt-8">
                  <div className="nk-h-xl font-mono tabular-nums">
                    {stats.earnedCount}/{stats.totalAchievements}
                  </div>
                  <div className="nk-caption nk-mute">Unlocked Badges</div>
                </div>
              </div>

              <div className="nk-tile nk-stat nk-rise nk-d1">
                <div className="flex items-start justify-between">
                  <span className="nk-circle">
                    <Target className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="nk-chip font-mono tabular-nums">
                    {stats.completionPercentage}%
                  </span>
                </div>
                <div className="mt-8">
                  <div className="nk-h-xl font-mono tabular-nums">
                    {stats.completionPercentage}%
                  </div>
                  <div className="nk-caption nk-mute">Completion</div>
                  <div className="nk-track mt-3">
                    <div
                      className="nk-fill"
                      style={{ width: `${stats.completionPercentage || 0}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="nk-tile nk-stat nk-rise nk-d2">
                <div className="flex items-start justify-between">
                  <span className="nk-circle">
                    <Crown className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="nk-chip">Legendary</span>
                </div>
                <div className="mt-8">
                  <div className="nk-h-xl font-mono tabular-nums">
                    {stats.rarityCount.legendary}
                  </div>
                  <div className="nk-caption nk-mute">Legendary Badges</div>
                </div>
              </div>

              <div className="nk-tile nk-stat nk-rise nk-d3">
                <div className="flex items-start justify-between">
                  <span className="nk-circle">
                    <Award className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="nk-chip">Epic</span>
                </div>
                <div className="mt-8">
                  <div className="nk-h-xl font-mono tabular-nums">
                    {stats.rarityCount.epic}
                  </div>
                  <div className="nk-caption nk-mute">Epic Badges</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Filters */}
        <section className="nk-tile p-6 border border-[var(--nk-hairline)] mb-8 nk-rise">
          <div className="flex flex-col gap-4">
            {/* Search */}
            <div className="relative">
              <Search
                className="w-4 h-4 nk-mute absolute left-4 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search achievements..."
                className="w-full pl-11 pr-4 py-3 bg-[var(--nk-canvas)] border border-[var(--nk-hairline)] nk-body-strong font-normal focus:outline-none focus:border-[var(--nk-ink)] transition-colors"
              />
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 border-t border-[var(--nk-hairline-soft)]">
              {/* Category Filter */}
              <div className="flex gap-2 flex-wrap">
                {categories.map((category) => {
                  const Icon =
                    category === "all" ? Filter : getCategoryIcon(category);
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`nk-btn nk-btn-sm ${
                        active
                          ? "nk-btn-primary"
                          : "nk-btn-secondary border border-[var(--nk-hairline)]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="capitalize">{category}</span>
                    </button>
                  );
                })}
              </div>

              {/* Rarity Filter */}
              <div className="flex gap-2 flex-wrap">
                {rarities.map((rarity) => {
                  const active = selectedRarity === rarity;
                  return (
                    <button
                      key={rarity}
                      onClick={() => setSelectedRarity(rarity)}
                      className={`nk-btn nk-btn-sm capitalize ${
                        active
                          ? "nk-btn-primary"
                          : "nk-btn-secondary border border-[var(--nk-hairline)]"
                      }`}
                    >
                      {rarity}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Achievements Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {filteredAchievements.map((achievement) => {
            const CategoryIcon = getCategoryIcon(achievement.category);
            const rarityStyle = getRarityStyle(
              achievement.rarity,
              achievement.earned,
            );

            return (
              <div
                key={achievement._id}
                role={achievement.earned ? "button" : undefined}
                tabIndex={achievement.earned ? 0 : undefined}
                onClick={() =>
                  achievement.earned && setSelectedAchievement(achievement)
                }
                onKeyDown={(e) => {
                  if (
                    achievement.earned &&
                    (e.key === "Enter" || e.key === " ")
                  ) {
                    e.preventDefault();
                    setSelectedAchievement(achievement);
                  }
                }}
                className={`nk-tile p-6 justify-between border transition-colors ${
                  achievement.earned
                    ? "cursor-pointer border-[var(--nk-hairline)] hover:border-[var(--nk-ink)]"
                    : "border-[var(--nk-hairline-soft)] opacity-60 cursor-default"
                }`}
              >
                <div>
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div
                      className={`nk-circle w-14 h-14 text-2xl border border-[var(--nk-hairline)] ${
                        achievement.earned ? "" : "grayscale opacity-50"
                      }`}
                    >
                      {achievement.earned ? (
                        <span>{achievement.icon}</span>
                      ) : (
                        <Lock className="w-5 h-5 nk-mute" aria-hidden="true" />
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span
                        className="nk-chip uppercase font-mono text-[11px]"
                        style={rarityStyle}
                      >
                        {achievement.rarity}
                      </span>
                      {achievement.earned && (
                        <span
                          className="inline-flex items-center gap-1 nk-caption-sm"
                          style={{ color: "var(--nk-success)" }}
                        >
                          <CheckCircle className="w-4 h-4" aria-hidden="true" />
                          Earned
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <h3
                    className={`nk-h-lg mb-2 ${
                      achievement.earned ? "" : "nk-mute"
                    }`}
                  >
                    {achievement.name}
                  </h3>
                  <p className="nk-caption nk-mute font-normal mb-6 leading-relaxed">
                    {achievement.earned ? achievement.description : "???"}
                  </p>
                </div>

                <div>
                  {/* Footer */}
                  <div className="flex items-center justify-between pt-4 border-t border-[var(--nk-hairline)]">
                    <div className="flex items-center gap-2 nk-caption-sm nk-mute">
                      <CategoryIcon className="w-4 h-4" aria-hidden="true" />
                      <span className="capitalize">{achievement.category}</span>
                    </div>
                    <span className="nk-chip font-mono tabular-nums">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />+
                      {achievement.xpReward}
                    </span>
                  </div>

                  {achievement.earned && achievement.earnedAt && (
                    <div className="mt-3 nk-caption-sm nk-mute text-center">
                      Earned{" "}
                      {new Date(achievement.earnedAt).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {filteredAchievements.length === 0 && (
          <div className="nk-tile p-16 items-center text-center border border-[var(--nk-hairline)] nk-rise">
            <Trophy className="w-10 h-10 nk-mute mb-3" aria-hidden="true" />
            <p className="nk-body-strong nk-mute">No achievements found</p>
          </div>
        )}
      </main>

      {/* Achievement Modal */}
      {selectedAchievement && (
        <AchievementModal
          achievement={selectedAchievement}
          onClose={() => setSelectedAchievement(null)}
        />
      )}
    </div>
  );
}