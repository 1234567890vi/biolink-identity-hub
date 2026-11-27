import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { db } from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, '../dist');
const ADMIN_DIST_DIR = path.join(__dirname, '../admin-dist');

const app = express();
const PORT = process.env.PORT || 3001;
const ADMIN_PIN = process.env.ADMIN_PIN || '8888';

app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Helper to extract visitor fingerprint for deduplicated analytics
const getVisitorHash = (req) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
  const ua = req.headers['user-agent'] || 'unknown';
  const customId = req.headers['x-visitor-id'] || '';
  return crypto.createHash('sha256').update(`${ip}-${ua}-${customId}`).digest('hex').slice(0, 16);
};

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
// Public Analytics & Master Config
// ----------------------------------------------------

// System Configuration & Version Tracking
app.get('/api/config', (req, res) => {
  res.json(db.getConfig());
});

// Accurate Deduplicated Project Visitor Count
app.post('/api/analytics/project-visit', (req, res) => {
  const visitorHash = getVisitorHash(req);
  const result = db.recordProjectVisit(visitorHash);
  res.json({ success: true, ...result });
});

// Accurate Deduplicated Profile Visitor Count
app.post('/api/analytics/profile-visit/:username', (req, res) => {
  const { username } = req.params;
  const visitorHash = getVisitorHash(req);
  const result = db.recordProfileVisit(username, visitorHash);
  if (!result) {
    return res.status(404).json({ error: 'Profile not found' });
  }
  res.json({ success: true, ...result });
});

// ----------------------------------------------------
// VIP Access Code Gate Endpoints
// ----------------------------------------------------

// Verify VIP Access Code and issue signed session token
app.post('/api/vip/verify', (req, res) => {
  const { code } = req.body;
  const result = db.verifyVipCode(code);

  if (!result.valid) {
    const messages = {
      missing_code: 'Please enter a VIP Access Code.',
      invalid_code: 'Invalid VIP Access Code. Please verify your code and try again.',
      code_revoked: 'This VIP Access Code has been revoked by the administrator.',
      code_expired: 'This VIP Access Code has expired.',
      code_exhausted: 'This single-use VIP Access Code has already been consumed.',
    };
    return res.status(403).json({
      success: false,
      error: result.reason,
      message: messages[result.reason] || 'Invalid or unusable VIP code.',
    });
  }

  res.json({
    success: true,
    token: result.token,
    code: result.code,
    client_label: result.client_label,
    usage_limit: result.usage_limit,
    times_used: result.times_used,
  });
});

// Real-time Username Availability Check
app.get('/api/check-username/:username', (req, res) => {
  const { username } = req.params;
  const current = req.query.current || null;
  const clean = (username || '').toLowerCase().trim();

  const isValid = /^[a-z0-9_-]{3,30}$/.test(clean);
  if (!isValid) {
    return res.json({
      available: false,
      username: clean,
      reason: 'Username must be 3-30 characters with letters, numbers, hyphens, or underscores only.',
    });
  }

  const available = db.isUsernameAvailable(clean, current);
  res.json({ available, username: clean });
});

// Get Public Profile by Username (Enforces Master Switches & Individual Suspension)
app.get('/api/profiles/:username', (req, res) => {
  const { username } = req.params;
  const config = db.getConfig();

  // 1. Global Master Switch: Stop / Start All Links
  if (!config.all_links_enabled) {
    return res.status(503).json({
      error: 'links_disabled_globally',
      message_en: 'All bio links are temporarily paused by the platform administrator.',
      message_ar: 'تم إيقاف جميع الروابط مؤقتاً بواسطة إدارة المنصة.',
    });
  }

  // 2. Project Master Switch: If project is paused AND sub-toggle says pause all links too
  if (!config.project_enabled && config.pause_links_when_project_stopped) {
    return res.status(503).json({
      error: 'project_paused',
      message_en: config.maintenance_message_en || 'The platform is temporarily paused.',
      message_ar: config.maintenance_message_ar || 'المنصة متوقفة مؤقتاً.',
    });
  }

  const profile = db.getProfile(username);
  if (!profile) {
    return res.status(404).json({
      error: 'profile_not_found',
      message: 'Profile not found.',
      username,
    });
  }

  // 3. Individual Profile Switch: If suspended
  if (profile.status === 'suspended') {
    return res.status(403).json({
      error: 'profile_suspended',
      message_en: 'This bio link has been deactivated or suspended by the administrator.',
      message_ar: 'هذا الرابط التعريفي معطل أو موقوف حالياً من قبل الإدارة.',
      username,
    });
  }

  // Record visit if not preview
  if (req.query.preview !== 'true') {
    const visitorHash = getVisitorHash(req);
    db.recordProfileVisit(username, visitorHash);
  }

  res.json(profile);
});

// Publish / Save Profile (Strict Server-Side VIP Code Enforcement)
app.post('/api/profiles', (req, res) => {
  const config = db.getConfig();

  // Check Master Switch: Entire project enabled
  if (!config.project_enabled) {
    return res.status(503).json({
      error: 'project_paused',
      message: 'Bio link creation is currently paused by the platform administrator.',
    });
  }

  // STRICT VIP SECURITY GATE: Token Verification
  const vipToken = req.headers['x-vip-token'] || req.body.vip_token;
  const session = db.validateSessionToken(vipToken);

  if (!session) {
    return res.status(403).json({
      error: 'vip_required',
      message: 'A valid, unexpired VIP Access Code is required to publish a profile.',
    });
  }

  const profileData = req.body;
  if (!profileData || !profileData.username || !profileData.displayName) {
    return res.status(400).json({
      error: 'Invalid profile data. Username and Display Name are required.',
    });
  }

  const cleanUsername = profileData.username.toLowerCase().trim();
  const isValid = /^[a-z0-9_-]{3,30}$/.test(cleanUsername);
  if (!isValid) {
    return res.status(400).json({ error: 'Invalid username format.' });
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

    // Atomically consume code usage and link profile
    db.consumeCodeForProfile(session.code, saved.username);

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
// Standalone Admin Panel Endpoints (PIN Protected)
// ----------------------------------------------------

// Verify Admin PIN
app.post('/api/admin/verify-pin', (req, res) => {
  const { pin } = req.body;
  if (pin === ADMIN_PIN) {
    return res.json({ success: true, valid: true });
  }
  return res.status(401).json({ success: false, valid: false, error: 'Incorrect PIN' });
});

// Get Unified Analytics (Live Synchronized Stats)
app.get('/api/admin/analytics', requireAdmin, (req, res) => {
  res.json(db.getAdminAnalytics());
});

// List All Profiles with Full Stats & Status
app.get('/api/admin/profiles', requireAdmin, (req, res) => {
  res.json(db.getAllProfiles());
});

// Master Switch: Stop / Start Specific Profile
app.post('/api/admin/toggle-profile-status', requireAdmin, (req, res) => {
  const { username, status } = req.body;
  if (!username || !['active', 'suspended'].includes(status)) {
    return res.status(400).json({ error: 'Invalid parameters' });
  }
  const updated = db.toggleProfileStatus(username, status);
  if (!updated) {
    return res.status(404).json({ error: 'Profile not found' });
  }
  res.json({ success: true, profile: updated });
});

// Toggle Social Media Link ON/OFF
app.post('/api/admin/toggle-link', requireAdmin, (req, res) => {
  const { linkId, active } = req.body;
  const link = db.toggleLink(linkId, active);
  if (!link) {
    return res.status(404).json({ error: 'Link not found' });
  }
  res.json({ success: true, link });
});

// Toggle Verified Status
app.post('/api/admin/toggle-verified', requireAdmin, (req, res) => {
  const { username, verified, verifiedStyle } = req.body;
  const profile = db.toggleVerified(username, verified, verifiedStyle);
  if (!profile) {
    return res.status(404).json({ error: 'Profile not found' });
  }
  res.json({ success: true, profile });
});

// List VIP Codes
app.get('/api/admin/vip-codes', requireAdmin, (req, res) => {
  res.json(db.getVipCodes());
});

// Generate VIP Code
app.post('/api/admin/vip-codes/generate', requireAdmin, (req, res) => {
  const { client_label, usage_limit, expiration_hours } = req.body;
  const newVip = db.generateVipCode({
    client_label,
    usage_limit: usage_limit === 'unlimited' ? -1 : Number(usage_limit) || 1,
    expiration_hours: expiration_hours ? Number(expiration_hours) : null,
  });
  res.json({ success: true, vipCode: newVip });
});

// Toggle VIP Code Status (Active / Revoked)
app.post('/api/admin/vip-codes/toggle-status', requireAdmin, (req, res) => {
  const { code, status } = req.body;
  const updated = db.toggleVipCodeStatus(code, status);
  if (!updated) {
    return res.status(404).json({ error: 'VIP code not found' });
  }
  res.json({ success: true, vipCode: updated });
});

// Delete VIP Code
app.delete('/api/admin/vip-codes/:code', requireAdmin, (req, res) => {
  const { code } = req.params;
  const deleted = db.deleteVipCode(code);
  res.json({ success: deleted });
});

// Master Power Switches Configuration Update
app.post('/api/admin/master-switches', requireAdmin, (req, res) => {
  const {
    project_enabled,
    pause_links_when_project_stopped,
    all_links_enabled,
    maintenance_message_en,
    maintenance_message_ar,
  } = req.body;

  const updatedConfig = db.updateConfig({
    ...(typeof project_enabled === 'boolean' && { project_enabled }),
    ...(typeof pause_links_when_project_stopped === 'boolean' && {
      pause_links_when_project_stopped,
    }),
    ...(typeof all_links_enabled === 'boolean' && { all_links_enabled }),
    ...(maintenance_message_en && { maintenance_message_en }),
    ...(maintenance_message_ar && { maintenance_message_ar }),
  });

  res.json({ success: true, config: updatedConfig });
});

// Update System Config
app.post('/api/config', requireAdmin, (req, res) => {
  const updated = db.updateConfig(req.body);
  res.json({ success: true, config: updated });
});

// ----------------------------------------------------
// Standalone Admin Web App Static Serving (Path: /admin-app)
// ----------------------------------------------------
if (fs.existsSync(ADMIN_DIST_DIR)) {
  app.use('/admin-app', express.static(ADMIN_DIST_DIR));
  app.get('/admin-app/*', (req, res) => {
    res.sendFile(path.join(ADMIN_DIST_DIR, 'index.html'));
  });
}

// ----------------------------------------------------
// Public Web App Static Serving & Strict 404 for /admin
// ----------------------------------------------------

// Explicitly ensure /admin returns 404 on the public site (Completely Detached)
app.get('/admin', (req, res) => {
  res.status(404).send('<!DOCTYPE html><html><head><title>404 Not Found</title></head><body style="background:#09090b;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><div style="text-align:center;"><h1>404</h1><p>Not Found</p></div></body></html>');
});
app.get('/admin/*', (req, res) => {
  res.status(404).send('<!DOCTYPE html><html><head><title>404 Not Found</title></head><body style="background:#09090b;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><div style="text-align:center;"><h1>404</h1><p>Not Found</p></div></body></html>');
});

// Serve public app static assets
app.use(express.static(DIST_DIR));

// Universal SPA fallback for public app routes (/u/:username, etc.)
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
