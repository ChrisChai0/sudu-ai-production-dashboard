const { calculatePriority } = require('../src/services/priorityService');

describe('AI Priority Scoring Service', () => {
  const referenceDate = new Date('2026-12-16T10:00:00.000Z');

  test('assigns Critical priority for imminent/overdue high-volume orders', () => {
    const result = calculatePriority(1200, '2026-12-17', referenceDate);
    expect(result.priorityScore).toBe(97);
    expect(result.priorityLevel).toBe('Critical');
    expect(result.priorityReason).toBe('Due in 1 day · Peak batch size (1200 units)');

    const overdue = calculatePriority(600, '2026-12-14', referenceDate);
    expect(overdue.priorityScore).toBe(90);
    expect(overdue.priorityLevel).toBe('Critical');
    expect(overdue.priorityReason).toContain('Overdue by 2 days');
  });

  test('assigns High priority for near-term medium-to-large batches', () => {
    const result = calculatePriority(500, '2026-12-21', referenceDate); // 5 days out -> 43 + 30 = 73
    expect(result.priorityScore).toBe(73);
    expect(result.priorityLevel).toBe('High');
    expect(result.priorityReason).toBe('Due in 5 days · High batch size (500 units)');
  });

  test('assigns Medium priority for moderate urgency and standard volume', () => {
    const result = calculatePriority(200, '2026-12-26', referenceDate); // 10 days out -> 29 + 20 = 49
    expect(result.priorityScore).toBe(49);
    expect(result.priorityLevel).toBe('Medium');
    expect(result.priorityReason).toBe('Due in 10 days · Standard batch size (200 units)');
  });

  test('assigns Low priority for distant small-batch orders', () => {
    const result = calculatePriority(40, '2027-01-15', referenceDate); // 30 days out -> 12 + 10 = 22
    expect(result.priorityScore).toBe(22);
    expect(result.priorityLevel).toBe('Low');
    expect(result.priorityReason).toBe('Due in 30 days · Small batch size (40 units)');
  });
});
