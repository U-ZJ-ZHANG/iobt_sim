const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const API_BASE = process.env.API_BASE || 'http://localhost:5000/api';
const NODE_COUNT = process.env.NODE_COUNT ? parseInt(process.env.NODE_COUNT) : 30;
const AREA_CENTER = { lat: 40.0000, lon: -74.0000 };
const SPREAD_METERS = 300;
const INTERVAL_MS = 2000;

function randomOffsetMeters(m) {
  const dLat = (Math.random()*2-1) * (m/111320);
  const dLon = (Math.random()*2-1) * (m/(111320 * Math.cos(AREA_CENTER.lat * Math.PI / 180)));
  return { dLat, dLon };
}

function generateNodes() {
  const nodes = [];
  for (let i=0;i<NODE_COUNT;i++){
    const id = `node-${('000'+i).slice(-3)}`;
    const off = randomOffsetMeters(SPREAD_METERS);
    nodes.push({
      _id: id,
      label: `Node ${i+1}`,
      lat: AREA_CENTER.lat + off.dLat,
      lon: AREA_CENTER.lon + off.dLon,
      trusted: Math.random() < 0.15
    });
  }
  return nodes;
}

async function postNode(node){
  try { await axios.post(`${API_BASE}/nodes`, node); } catch(e){ console.error('node post err', e.message); }
}

async function postEvent(ev){
  try { await axios.post(`${API_BASE}/events`, ev); } catch(e){ console.error('event post err', e.message); }
}

async function run(){
  const nodes = generateNodes();
  console.log(`[sim] generated ${nodes.length} nodes`);
  for (const n of nodes) await postNode(n);

  setInterval(async ()=>{
    const burstCenter = nodes[Math.floor(Math.random()*nodes.length)];
    const burstSize = 4 + Math.floor(Math.random()*6);
    for (let i=0;i<burstSize;i++){
      const off = randomOffsetMeters(30);
      const node = nodes[Math.floor(Math.random()*nodes.length)];
      const evt = {
        nodeId: node._id,
        type: 'motion',
        trusted: node.trusted,
        lat: node.lat + off.dLat,
        lon: node.lon + off.dLon,
        timestamp: new Date()
      };
      await postEvent(evt);
      console.log('[sim] sent event', evt.nodeId, 'trusted=', evt.trusted);
      await new Promise(r=>setTimeout(r, 200));
    }
  }, 8000);

  setInterval(async ()=>{
    const node = nodes[Math.floor(Math.random()*nodes.length)];
    const evt = { nodeId: node._id, type: 'motion', trusted: node.trusted, lat: node.lat, lon: node.lon, timestamp: new Date() };
    await postEvent(evt);
    console.log('[sim] random event', evt.nodeId);
  }, INTERVAL_MS);
}

run();