import assert from "node:assert/strict";
import test from "node:test";
import { buildContributionCalendar } from "../src/components/Dashboard/contributionCalendar.js";

test("aligns 365 local days with weekday rows and includes today's interviews", () => {
  const today = new Date(2026, 11, 2, 23);
  const yesterday = new Date(2026, 11, 1, 0, 15);
  const calendar = buildContributionCalendar([
    { completedAt: today.toISOString(), overallScore: 80 },
    { createdAt: yesterday.toISOString(), overallScore: 60 },
    { createdAt: "invalid" },
    { createdAt: new Date(2025, 11, 2).toISOString() },
    { createdAt: new Date(2026, 11, 3).toISOString() },
  ], today);
  const days = calendar.weeks.flat().filter(Boolean);
  assert.equal(days.length, 365);
  assert.equal(days.at(-1).date.toDateString(), today.toDateString());
  for (const week of calendar.weeks) {
    week.forEach((day, row) => {
      if (day) assert.equal((day.date.getDay() + 6) % 7, row);
    });
  }
  assert.deepEqual(days.slice(-2).map(day => day.count), [1, 1]);
  assert.equal(calendar.total, 2);
  assert.equal(calendar.avgScore, 70);
  assert.equal(calendar.currentStreak, 2);
  assert.equal(calendar.longestStreak, 2);
});

test("keeps yesterday's streak until today ends", () => {
  const interviews = [{ completedAt: new Date(2026, 4, 3, 23).toISOString() }];
  assert.equal(buildContributionCalendar(interviews, new Date(2026, 4, 4)).currentStreak, 1);
  assert.equal(buildContributionCalendar(interviews, new Date(2026, 4, 5)).currentStreak, 0);
});
