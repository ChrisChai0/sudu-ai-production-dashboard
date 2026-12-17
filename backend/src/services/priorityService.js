const { PRIORITY_LEVELS } = require('../config/env');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseCalendarDateUtc(dateStr) {
  const [year, month, day] = String(dateStr).split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function getTodayUtcMidnight(referenceDate = new Date()) {
  return Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
}

function computeUrgencyComponent(daysRemaining) {
  if (daysRemaining < 0) {
    return {
      score: 60,
      label: `Overdue by ${Math.abs(daysRemaining)} ${Math.abs(daysRemaining) === 1 ? 'day' : 'days'}`,
    };
  }
  if (daysRemaining === 0) {
    return { score: 59, label: 'Due today' };
  }
  if (daysRemaining === 1) {
    return { score: 57, label: 'Due in 1 day' };
  }
  if (daysRemaining === 2) {
    return { score: 55, label: 'Due in 2 days' };
  }
  if (daysRemaining <= 7) {
    // 3–7 days maps smoothly to 50 down to 35 pts
    const score = Math.round(50 - ((daysRemaining - 3) / 4) * 15);
    return { score, label: `Due in ${daysRemaining} days` };
  }
  if (daysRemaining <= 14) {
    // 8–14 days maps smoothly to 34 down to 20 pts
    const score = Math.round(34 - ((daysRemaining - 8) / 6) * 14);
    return { score, label: `Due in ${daysRemaining} days` };
  }

  // >14 days maps smoothly from 19 down to floor of 5 pts
  const score = Math.max(5, Math.round(19 - Math.min(daysRemaining - 15, 28) * 0.5));
  return { score, label: `Due in ${daysRemaining} days` };
}

function computeVolumeComponent(quantity) {
  if (quantity >= 1000) {
    return { score: 40, label: `Peak batch size (${quantity} units)` };
  }
  if (quantity >= 500) {
    return { score: 30, label: `High batch size (${quantity} units)` };
  }
  if (quantity >= 100) {
    return { score: 20, label: `Standard batch size (${quantity} units)` };
  }
  return { score: 10, label: `Small batch size (${quantity} units)` };
}

function resolvePriorityLevel(score) {
  if (score >= 80) {
    return PRIORITY_LEVELS.CRITICAL;
  }
  if (score >= 60) {
    return PRIORITY_LEVELS.HIGH;
  }
  if (score >= 35) {
    return PRIORITY_LEVELS.MEDIUM;
  }
  return PRIORITY_LEVELS.LOW;
}

/**
 * Deterministic, explainable AI Priority Scoring engine.
 * Combines calendar urgency (up to 60 pts) and batch volume (up to 40 pts).
 */
function calculatePriority(quantity, dueDate, referenceDate = new Date()) {
  const numericQty = Number(quantity);
  const dueUtc = parseCalendarDateUtc(dueDate);
  const todayUtc = getTodayUtcMidnight(referenceDate);
  const daysRemaining = Math.round((dueUtc - todayUtc) / MS_PER_DAY);

  const urgency = computeUrgencyComponent(daysRemaining);
  const volume = computeVolumeComponent(numericQty);

  const priorityScore = Math.min(100, Math.max(0, urgency.score + volume.score));
  const priorityLevel = resolvePriorityLevel(priorityScore);
  const priorityReason = `${urgency.label} · ${volume.label}`;

  return {
    priorityScore,
    priorityLevel,
    priorityReason,
  };
}

module.exports = {
  calculatePriority,
};
