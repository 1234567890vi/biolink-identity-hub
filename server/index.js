import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { db } from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, '../dist');

const app = express();
const PORT = process.env.PORT || 3001;
const ADMIN_PIN = process.env.ADMIN_PIN || '8888';

app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Request logger for debugging
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    console.log(`[API] ${req.method} ${req.path}`);
  }
  next();
});

// Admin Authentication Middleware
const requireAdmin = (req, res, next) => {
  const pin = req.headers['x-admin-pin'] || req.query.pin;
  if (!pin || pin !== ADMIN_PIN) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or missing Admin PIN',
    });
  }
  next();
};

// ----------------------------------------------------
// Public API Endpoints
// ----------------------------------------------------

// System Configuration & Version Tracking
app.get('/api/config', (req, res) => {
  res.json(db.getConfig());
});

// Real-time Username Availability Check
app.get('/api/check-username/:username', (req, res) => {
  const { username } = req.params;
  const current = req.query.current || null;
  const clean = (username || '').toLowerCase().trim();

  // Basic validation: 3-30 chars, alphanumeric + underscore + hyphen
  const isValid = /^[a-z0-9_-]{3,30}$/.test(clean);
  if (!isValid) {
    return res.json({
      available: false,
      username: clean,
      reason: 'Username must be 3-30 characters with letters, numbers, hyphens, or underscores only.',
    });
  }

  const available = db.isUsernameAvailable(clean, current);
  res.json({
    available,
    username: clean,
  });
});

// Discover / Showcase Public Profiles
app.get('/api/profiles', (req, res) => {
  res.json(db.getAllProfiles());
});

// Get Public Profile by Username (Increments Views)
app.get('/api/profiles/:username', (req, res) => {
  const { username } = req.params;
  const profile = db.getProfile(username);

  if (!profile) {
    return res.status(404).json({
      error: 'Profile not found',
      username,
    });
  }

  // Increment view count unless requested not to (e.g. preview)
  if (req.query.preview !== 'true') {
    db.incrementViews(username);
  }

  res.json(profile);
});

// Publish / Save Profile (Instant Global Availability)
app.post('/api/profiles', (req, res) => {
  const profileData = req.body;

  if (!profileData || !profileData.username || !profileData.displayName) {
    return res.status(400).json({
      error: 'Invalid profile data. Username and Display Name are required.',
    });
  }

  const cleanUsername = profileData.username.toLowerCase().trim();
  const isValid = /^[a-z0-9_-]{3,30}$/.test(cleanUsername);
  if (!isValid) {
    return res.status(400).json({
      error: 'Invalid username format.',
    });
  }

  const currentUsername = req.query.current || null;
  if (!db.isUsernameAvailable(cleanUsername, currentUsername)) {
    return res.status(409).json({
      error: 'Username is already taken. Please choose another.',
    });
  }

  try {
    const saved = db.saveProfile({
      ...profileData,
      username: cleanUsername,
    });

    const host = req.get('host');
    const protocol = req.protocol;
    const publicUrl = `${protocol}://${host}/u/${saved.username}`;

    res.status(200).json({
      success: true,
      profile: saved,
      publicUrl,
      message: 'Profile published live successfully!',
    });
  } catch (err) {
    console.error('Error saving profile:', err);
    res.status(500).json({
      error: 'Internal server error while saving profile.',
    });
  }
});

// Increment Link Click Count
app.post('/api/links/:linkId/click', (req, res) => {
  const { linkId } = req.params;
  const result = db.incrementClicks(linkId);
  if (!result) {
    return res.status(404).json({ error: 'Link not found' });
  }
  res.json({ success: true, ...result });
});

// ----------------------------------------------------
// Phase 2 Ready: Admin API Endpoints (PIN Protected)
// ----------------------------------------------------

// Verify Admin PIN
app.post('/api/admin/verify-pin', (req, res) => {
  const { pin } = req.body;
  if (pin === ADMIN_PIN) {
    return res.json({ success: true, valid: true });
  }
  return res.status(401).json({ success: false, valid: false, error: 'Incorrect PIN' });
});

// Get Admin Analytics & Profiles Overview
app.get('/api/admin/stats', requireAdmin, (req, res) => {
  res.json(db.getStats());
});

// Update Remote Configuration
app.post('/api/config', requireAdmin, (req, res) => {
  const updated = db.updateConfig(req.body);
  res.json({ success: true, config: updated });
});

// Toggle Profile Verified Status
app.post('/api/admin/toggle-verified', requireAdmin, (req, res) => {
  const { username, verified, verifiedStyle } = req.body;
  const profile = db.toggleVerified(username, verified, verifiedStyle);
  if (!profile) {
    return res.status(404).json({ error: 'Profile not found' });
  }
  res.json({ success: true, profile });
});

// Suspend or Activate a Link
app.post('/api/admin/toggle-link', requireAdmin, (req, res) => {
  const { linkId, active } = req.body;
  const link = db.toggleLink(linkId, active);
  if (!link) {
    return res.status(404).json({ error: 'Link not found' });
  }
  res.json({ success: true, link });
});

// ----------------------------------------------------
// Production Static Serving & SPA Fallback
// ----------------------------------------------------
app.use(express.static(DIST_DIR));

// Universal SPA fallback for direct navigation (/u/:username, /admin, etc.)
app.get('*', (req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

// Start Server
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[BioLink Server] Running on http://localhost:${PORT}`);
  });
}

export default app;
