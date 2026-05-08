const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');

// Load environment variables FIRST
dotenv.config();

const app = express();
const PREFERRED_PORT = parseInt(process.env.PORT) || 5000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend running successfully' });
});

// ─── Prescription Route ───────────────────────────────────────────────────────
const prescriptionRouter = require('./routes/prescription');
app.use('/api/prescription', prescriptionRouter);

// ─── Default Route ────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.send('MediScan AI Backend is running.');
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.message);
  res.status(500).json({ error: err.message });
});

// ─── Smart Port Finder ───────────────────────────────────────────────────────
function isPortInUse(port) {
  return new Promise((resolve) => {
    const tester = http.createServer();
    tester.once('error', () => resolve(true));
    tester.once('listening', () => { tester.close(); resolve(false); });
    tester.listen(port, '0.0.0.0');
  });
}

async function findAvailablePort(startPort) {
  for (let port = startPort; port < startPort + 10; port++) {
    const inUse = await isPortInUse(port);
    if (!inUse) return port;
    console.log(`⚠️  Port ${port} is in use, trying ${port + 1}...`);
  }
  throw new Error('No available ports found in range');
}

// ─── Start Server ─────────────────────────────────────────────────────────────
(async () => {
  try {
    const PORT = await findAvailablePort(PREFERRED_PORT);

    const server = app.listen(PORT, () => {
      console.log('');
      console.log('╔══════════════════════════════════════╗');
      console.log('║      MediScan AI Backend Ready        ║');
      console.log('╠══════════════════════════════════════╣');
      console.log(`║  🚀 Port: ${PORT}${' '.repeat(27 - String(PORT).length)}║`);
      console.log('║  ✅ CORS enabled                      ║');
      console.log('║  ✅ OCR ready (OCR.space API)          ║');
      console.log(`║  ✅ OpenRouter key: ${process.env.OPENROUTER_API_KEY ? 'Found ✓' : 'MISSING ✗'}             ║`);
      console.log('╚══════════════════════════════════════╝');
      console.log('');

      if (PORT !== PREFERRED_PORT) {
        console.log(`⚠️  NOTE: Port ${PREFERRED_PORT} was busy. Running on port ${PORT}.`);
        console.log(`   Update your frontend to: http://localhost:${PORT}`);
        console.log('');
      }
    });

    server.on('error', (err) => {
      console.error('❌ Server error:', err.message);
    });

  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
})();