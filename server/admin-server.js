import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ADMIN_DIST_DIR = path.join(__dirname, '../admin-dist');

const app = express();
const PORT = process.env.ADMIN_PORT || 3002;
const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:3001';

// Proxy /api requests to backend on port 3001
app.use('/api', async (req, res) => {
  try {
    const targetUrl = `${BACKEND_URL}${req.originalUrl}`;
    const headers = {};
    for (const [key, value] of Object.entries(req.headers)) {
      if (key.toLowerCase() !== 'host') {
        headers[key] = value;
      }
    }

    const options = {
      method: req.method,
      headers: headers,
    };

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      if (chunks.length > 0) {
        options.body = Buffer.concat(chunks);
      }
    }

    const response = await fetch(targetUrl, options);
    res.status(response.status);
    response.headers.forEach((value, name) => {
      if (!['content-encoding', 'transfer-encoding'].includes(name.toLowerCase())) {
        res.setHeader(name, value);
      }
    });
    const buffer = await response.arrayBuffer();
    res.send(Buffer.from(buffer));
  } catch (err) {
    console.error('Admin proxy error:', err.message);
    res.status(502).json({ error: 'Proxy error', message: err.message });
  }
});

// Serve admin-dist static files
app.use(express.static(ADMIN_DIST_DIR));

// Fallback to index.html for SPA client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.join(ADMIN_DIST_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Standalone Admin Web App listening on http://localhost:${PORT}`);
});
