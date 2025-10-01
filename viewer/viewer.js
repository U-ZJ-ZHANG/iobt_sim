const io = require('socket.io-client');
const socket = io(process.env.SOCKET_URL || 'http://localhost:5000');

socket.on('connect', ()=> console.log('[viewer] connected to server'));
socket.on('event', (ev) => {
  console.log(`[EVENT] ${new Date(ev.timestamp).toISOString()} | ${ev.nodeId} | trusted=${ev.trusted} | ${ev.lat.toFixed(5)},${ev.lon.toFixed(5)}`);
});
socket.on('cluster', (c) => {
  console.log('='.repeat(60));
  console.log(`[ALERT] Cluster detected at ${c.centroid.lat.toFixed(5)},${c.centroid.lon.toFixed(5)} | count=${c.count} | nodes=${c.sampleNodes.join(',')}`);
  console.log('='.repeat(60));
});