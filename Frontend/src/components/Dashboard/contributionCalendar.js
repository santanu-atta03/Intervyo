function localDay(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}

export function buildContributionCalendar(interviews, today = new Date()) {
  const counts = new Map();
  for (const interview of interviews) {
    const timestamp = interview.completedAt || interview.createdAt;
    if (!timestamp) continue;
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) continue;

    const key = localDay(date);
    const day = counts.get(key) || { count: 0, score: 0 };
    day.count++;
    day.score += interview.overallScore || 0;
    counts.set(key, day);
  }

  const date = new Date(today);
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - 364);

  // Each column starts on Monday. Leave the first partial week's rows empty.
  const weeks = [Array((date.getDay() + 6) % 7).fill(null)];
  let total = 0;
  let score = 0;
  let streak = 0;
  let longestStreak = 0;
  let currentStreak = 0;

  for (let index = 0; index < 365; index++) {
    const day = counts.get(localDay(date));
    const count = day?.count || 0;
    total += count;
    score += day?.score || 0;
    streak = count ? streak + 1 : 0;
    longestStreak = Math.max(longestStreak, streak);
    // Yesterday's streak remains active until today ends.
    if (index === 363 || (index === 364 && count)) currentStreak = streak;

    if (weeks[weeks.length - 1].length === 7) weeks.push([]);
    weeks[weeks.length - 1].push({
      date: new Date(date),
      count,
      avgScore: count ? Math.round(day.score / count) : 0,
    });
    date.setDate(date.getDate() + 1);
  }

  return { weeks, total, avgScore: total ? Math.round(score / total) : 0, currentStreak, longestStreak };
}
