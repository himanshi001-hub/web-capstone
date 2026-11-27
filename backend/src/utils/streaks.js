const { diffDays, startOfWeek } = require('./dates');

/**
 * Daily habits: a streak is a run of consecutive days with a check-in.
 * The current streak stays alive if the last check-in was today OR yesterday
 * (you still have until the end of today to keep it going).
 */
function dailyStreaks(dates, today) {
  const days = [...new Set(dates)].sort();
  if (!days.length) return { current: 0, longest: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    run = diffDays(days[i - 1], days[i]) === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  let current = 0;
  const gap = diffDays(days[days.length - 1], today);
  if (gap === 0 || gap === 1) {
    current = 1;
    for (let i = days.length - 1; i > 0; i--) {
      if (diffDays(days[i - 1], days[i]) === 1) current++;
      else break;
    }
  }
  return { current, longest };
}

/**
 * Weekly habits (target = N check-ins per week): a streak is a run of
 * consecutive weeks (Mon–Sun) in which the target was met. The week in
 * progress doesn't break a streak – it just hasn't been earned yet.
 */
function weeklyStreaks(dates, target, today) {
  const counts = new Map();
  for (const d of new Set(dates)) {
    const w = startOfWeek(d);
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  const met = [...counts]
    .filter(([, c]) => c >= target)
    .map(([w]) => w)
    .sort();
  if (!met.length) return { current: 0, longest: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < met.length; i++) {
    run = diffDays(met[i - 1], met[i]) === 7 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  let current = 0;
  const gap = diffDays(met[met.length - 1], startOfWeek(today));
  if (gap === 0 || gap === 7) {
    current = 1;
    for (let i = met.length - 1; i > 0; i--) {
      if (diffDays(met[i - 1], met[i]) === 7) current++;
      else break;
    }
  }
  return { current, longest };
}

function calcStreaks(habit, dates, today) {
  if (habit.frequency === 'weekly') {
    return { ...weeklyStreaks(dates, habit.target || 1, today), unit: 'week' };
  }
  return { ...dailyStreaks(dates, today), unit: 'day' };
}

module.exports = { dailyStreaks, weeklyStreaks, calcStreaks };
