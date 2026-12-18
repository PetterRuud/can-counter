/** How full the caffeine meter is (0–1) and what it says, from cans a week (both of us together). */
export function energyLevel(perWeek: number): { level: number; label: string } {
  const level = Math.min(1, Math.max(0, perWeek / 28));
  const label =
    perWeek <= 0
      ? 'Running on empty'
      : perWeek < 7
        ? 'Chilled'
        : perWeek < 14
          ? 'Buzzing'
          : perWeek < 21
            ? 'Wired'
            : 'Maximum overdrive';
  return { level, label };
}
