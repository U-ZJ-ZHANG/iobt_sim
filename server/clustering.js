const haversine = require('haversine-distance');

async function checkClusters(EventModel, opts = {}) {
  const { windowMins = 10, radiusMeters = 50, minCount = 4 } = opts;
  const since = new Date(Date.now() - windowMins*60*1000);
  const events = await EventModel.find({ timestamp: { $gte: since } }).lean();
  if (!events.length) return [];

  const used = new Array(events.length).fill(false);
  const clusters = [];

  for (let i=0;i<events.length;i++){
    if (used[i]) continue;
    const base = events[i];
    const cluster = [base];
    used[i] = true;
    for (let j=i+1;j<events.length;j++){
      if (used[j]) continue;
      const d = haversine({ lat: base.lat, lon: base.lon }, { lat: events[j].lat, lon: events[j].lon });
      if (d <= radiusMeters) {
        cluster.push(events[j]);
        used[j] = true;
      }
    }
    if (cluster.length >= minCount) {
      const avgLat = cluster.reduce((s,e)=>s+e.lat,0)/cluster.length;
      const avgLon = cluster.reduce((s,e)=>s+e.lon,0)/cluster.length;
      clusters.push({
        timestamp: new Date(),
        count: cluster.length,
        centroid: { lat: avgLat, lon: avgLon },
        sampleNodes: [...new Set(cluster.map(e=>e.nodeId))],
      });
    }
  }
  return clusters;
}

module.exports = { checkClusters };