const STOP = new Set(['the','and','with','for','near','this','that','has','was','lost','found','my','its','from','inside']);
const words = (s) => new Set((s.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(w => !STOP.has(w)));

// Score out of 100: description words 60, category 25, location 15
function score(a, b) {
  const x = words(`${a.title} ${a.description}`), y = words(`${b.title} ${b.description}`);
  const common = [...x].filter(w => y.has(w)).length;
  const textScore = common / (Math.min(x.size, y.size) || 1);
  const place = [...words(a.location)].some(w => words(b.location).has(w));
  return Math.round(textScore * 60 + (a.category === b.category ? 25 : 0) + (place ? 15 : 0));
}

module.exports = (item, others) => others
  .map(other => ({ item: other, score: score(item, other) }))
  .filter(m => m.score >= 35)
  .sort((a, b) => b.score - a.score)
  .slice(0, 5);
module.exports.score = score;
