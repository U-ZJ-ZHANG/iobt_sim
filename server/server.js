require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const socketio = require('socket.io');
const bodyParser = require('body-parser');
const clustering = require('./clustering');

const MONGO_URI = process.env.MONGO_URI;
const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);
const io = socketio(server);

app.use(bodyParser.json());

const EventSchema = new mongoose.Schema({
  nodeId: String,
  timestamp: { type: Date, default: Date.now },
  type: String,
  trusted: Boolean,
  lat: Number,
  lon: Number,
  meta: mongoose.Schema.Types.Mixed
});
const Event = mongoose.model('Event', EventSchema);

const NodeSchema = new mongoose.Schema({
  _id: String,
  label: String,
  lat: Number,
  lon: Number,
  trusted: Boolean
});
const Node = mongoose.model('Node', NodeSchema);

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=> console.log('[server] MongoDB connected'))
  .catch(err => { console.error(err); process.exit(1); });

app.post('/api/events', async (req, res) => {
  try {
    const ev = new Event(req.body);
    await ev.save();
    io.emit('event', ev);
    res.json({ ok: true, id: ev._id });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/events/recent', async (req, res) => {
  const since = new Date(Date.now() - (req.query.min || 10)*60*1000);
  const events = await Event.find({ timestamp: { $gte: since } }).sort({ timestamp: -1 }).limit(500);
  res.json(events);
});

app.post('/api/nodes', async (req, res) => {
  try {
    const node = await Node.findByIdAndUpdate(req.body._id, req.body, { upsert: true, new: true });
    res.json(node);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/nodes', async (req,res) => {
  const nodes = await Node.find({});
  res.json(nodes);
});

setInterval(async () => {
  const alerts = await clustering.checkClusters(Event, { windowMins: 10, radiusMeters: 50, minCount: 4 });
  if (alerts.length) {
    alerts.forEach(a => {
      io.emit('cluster', a);
      console.log('[server] Cluster detected:', a);
    });
  }
}, 5000);

io.on('connection', socket => {
  console.log('[server] viewer connected');
});

server.listen(PORT, () => console.log(`[server] listening on ${PORT}`));