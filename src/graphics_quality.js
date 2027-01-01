// Hysteresis prevents quality from bouncing between render tiers near an FPS
// threshold. Low devices shed expensive passes quickly, then recover gradually.
export function chooseAutoQualityTier(fps, currentTier = 'high') {
  if (fps < 20) return 'low';
  if (currentTier === 'low') return fps >= 28 ? 'med' : 'low';
  if (currentTier === 'med') return fps >= 40 ? 'high' : 'med';
  return fps < 30 ? 'med' : 'high';
}
