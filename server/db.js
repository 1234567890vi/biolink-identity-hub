import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PKG_FILE = path.join(ROOT_DIR, 'package.json');

const getPackageVersion = () => {
  try {
    if (fs.existsSync(PKG_FILE)) {
      const pkg = JSON.parse(fs.readFileSync(PKG_FILE, 'utf-8'));
      return pkg.version || '1.0.0';
    }
  } catch (e) {}
  return '1.0.0';
};

const INITIAL_CONFIG = {
  app_version: getPackageVersion(),
  project_enabled: true,
  pause_links_when_project_stopped: false,
  all_links_enabled: true,
  maintenance_message_en: 'Project is temporarily paused for scheduled maintenance. Please check back shortly.',
  maintenance_message_ar: 'المنصة متوقفة مؤقتاً لأعمال الصيانة المجدولة. يرجى العودة لاحقاً.',
  enabled_themes: ['glassmorphism', 'bento', 'neon', 'minimalist', 'tactile', 'aurora'],
  default_theme: 'glassmorphism',
  announcement_text: '',
};

const DEFAULT_VIP_CODES = [
  {
    code: 'VIP-GOLD-7777',
    client_label: 'Executive Reviewer (Test Code)',
    usage_limit: 10,
    times_used: 0,
    status: 'active',
    expires_at: null,
    created_at: new Date().toISOString(),
    linked_profiles: [],
  },
  {
    code: 'VIP-8K4M-9X2P',
    client_label: 'Alpha VIP Partner',
    usage_limit: 1,
    times_used: 0,
    status: 'active',
    expires_at: null,
    created_at: new Date().toISOString(),
    linked_profiles: [],
  },
];

const INITIAL_PROFILES = [
  {
    username: 'demo',
    displayName: 'Alexander Vance',
    bio: 'Founding Partner & Architect @ NeuralStudio. Exploring generative algorithms, tactile interfaces & modern aesthetics.',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    avatarGlow: true,
    verified: true,
    verifiedStyle: 'gold',
    theme: 'glassmorphism',
    accentColor: '#3B82F6',
    layout: 'classic',
    darkMode: true,
    status: 'active', // 'active' | 'suspended'
    views: 1245,
    unique_visitors: 980,
    links: [
      {
        id: 'link_1',
        title: 'NeuralStudio Flagship Portfolio',
        subtitle: 'Selected works, spatial computing & high-end hardware',
        url: 'https://neuralstudio.design',
        icon: 'website',
        featured: true,
        active: true,
        clicks: 582,
      },
      {
        id: 'link_2',
        title: 'X / Twitter Updates',
        subtitle: 'Thoughts on digital identity & generative design',
        url: 'https://x.com/alexandervance',
        icon: 'x',
        featured: false,
        active: true,
        clicks: 341,
      },
      {
        id: 'link_3',
        title: 'GitHub Repositories',
        subtitle: 'Open-source design tokens & GPU-accelerated shaders',
        url: 'https://github.com/alexandervance',
        icon: 'github',
        featured: false,
        active: true,
        clicks: 220,
      },
      {
        id: 'link_4',
        title: 'LinkedIn Executive Network',
        subtitle: 'Advisory, investments & private partnerships',
        url: 'https://linkedin.com/in/alexandervance',
        icon: 'linkedin',
        featured: false,
        active: true,
        clicks: 97,
      },
    ],
    updatedAt: new Date().toISOString(),
  },
  {
    username: 'sami',
    displayName: 'سامي المنصوري',
    bio: 'مستشار هوية رقمية وتصميم منتجات تقنية فاخرة. شغوف بالواجهات التفاعلية ثلاثية الأبعاد والتجارب الحسية المعاصرة.',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    avatarGlow: true,
    verified: true,
    verifiedStyle: 'blue',
    theme: 'aurora',
    accentColor: '#10B981',
    layout: 'bento',
    darkMode: true,
    status: 'active',
    views: 894,
    unique_visitors: 672,
    links: [
      {
        id: 'link_s1',
        title: 'المنصة الشخصية والاستشارات',
        subtitle: 'حجز استشارة استراتيجية وتطوير الهوية الرقمية',
        url: 'https://sami-mansouri.me',
        icon: 'website',
        featured: true,
        active: true,
        clicks: 412,
      },
      {
        id: 'link_s2',
        title: 'واتساب المباشر للأعمال',
        subtitle: 'تواصل فوري للشراكات والمشاريع الكبرى',
        url: 'https://wa.me/966500000000',
        icon: 'whatsapp',
        featured: false,
        active: true,
        clicks: 285,
      },
      {
        id: 'link_s3',
        title: 'حساب إكس / تويتر',
        subtitle: 'مقالات ورؤى دورية في التقنية والتصميم الرقمي',
        url: 'https://x.com/sami_mansouri',
        icon: 'x',
        featured: false,
        active: true,
        clicks: 193,
      },
      {
        id: 'link_s4',
        title: 'قناة التلغرام الحصرية',
        subtitle: 'موارد وملفات تصميم مفتوحة المصدر',
        url: 'https://t.me/sami_design',
        icon: 'telegram',
        featured: false,
        active: true,
        clicks: 140,
      },
    ],
    updatedAt: new Date().toISOString(),
  },
];

class Database {
  constructor() {
    this.ensureDataDir();
    this.vipSessions = new Map(); // token -> { code, expires_at, created_at }
    this.data = this.loadData();
  }

  ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  loadData() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          config: { ...INITIAL_CONFIG, ...(parsed.config || {}) },
          vip_codes: Array.isArray(parsed.vip_codes) && parsed.vip_codes.length > 0
            ? parsed.vip_codes
            : DEFAULT_VIP_CODES,
          profiles: Array.isArray(parsed.profiles) && parsed.profiles.length > 0
            ? parsed.profiles.map(p => ({
                ...p,
                status: p.status || 'active',
                unique_visitors: p.unique_visitors || Math.round((p.views || 0) * 0.78),
              }))
            : INITIAL_PROFILES,
          analytics: parsed.analytics || {
            project_views: 3120,
            project_unique_visitors: 2450,
            visitor_hashes: {}, // date_key -> [hash1, hash2]
            daily_history: this.generateSampleDailyHistory(),
          },
        };
      }
    } catch (err) {
      console.error('Error loading database file, reinitializing default:', err);
    }

    const defaultData = {
      config: INITIAL_CONFIG,
      vip_codes: DEFAULT_VIP_CODES,
      profiles: INITIAL_PROFILES,
      analytics: {
        project_views: 3120,
        project_unique_visitors: 2450,
        visitor_hashes: {},
        daily_history: this.generateSampleDailyHistory(),
      },
    };
    this.saveData(defaultData);
    return defaultData;
  }

  generateSampleDailyHistory() {
    const history = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      history.push({
        date: dateStr,
        views: 280 + Math.floor(Math.sin(i * 1.5) * 80) + (7 - i) * 20,
        uniques: 210 + Math.floor(Math.sin(i * 1.5) * 60) + (7 - i) * 15,
        clicks: 140 + (7 - i) * 18,
      });
    }
    return history;
  }

  saveData(data = this.data) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error writing to database file:', err);
    }
  }

  // --------------------------------------------------------------------------
  // System Config & Master Power Switches
  // --------------------------------------------------------------------------
  getConfig() {
    return {
      ...this.data.config,
      app_version: getPackageVersion(),
    };
  }

  updateConfig(updates) {
    this.data.config = {
      ...this.data.config,
      ...updates,
    };
    this.saveData();
    return this.getConfig();
  }

  // --------------------------------------------------------------------------
  // VIP Access Code System
  // --------------------------------------------------------------------------
  generateVipCode({ client_label = '', usage_limit = 1, expiration_hours = null }) {
    // Generate clean formatted code like VIP-8K4M-9X2P
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const randPart = (len) => {
      let res = '';
      const bytes = crypto.randomBytes(len);
      for (let i = 0; i < len; i++) {
        res += chars[bytes[i] % chars.length];
      }
      return res;
    };

    const code = `VIP-${randPart(4)}-${randPart(4)}`;
    let expires_at = null;
    if (expiration_hours && expiration_hours > 0) {
      const expDate = new Date();
      expDate.setHours(expDate.getHours() + expiration_hours);
      expires_at = expDate.toISOString();
    }

    const newVip = {
      code,
      client_label: client_label.trim() || 'General VIP Pass',
      usage_limit: Number(usage_limit) || 1, // -1 for unlimited
      times_used: 0,
      status: 'active',
      expires_at,
      created_at: new Date().toISOString(),
      linked_profiles: [],
    };

    this.data.vip_codes.unshift(newVip);
    this.saveData();
    return newVip;
  }

  getVipCodes() {
    // Re-evaluate expiration status on read
    const now = new Date();
    this.data.vip_codes.forEach((item) => {
      if (item.status === 'active' && item.expires_at) {
        if (new Date(item.expires_at) < now) {
          item.status = 'expired';
        }
      }
      if (item.status === 'active' && item.usage_limit > 0 && item.times_used >= item.usage_limit) {
        item.status = 'used';
      }
    });
    return this.data.vip_codes;
  }

  verifyVipCode(codeRaw) {
    if (!codeRaw) return { valid: false, reason: 'missing_code' };
    const cleanCode = codeRaw.trim().toUpperCase();

    const vip = this.data.vip_codes.find((v) => v.code.toUpperCase() === cleanCode);
    if (!vip) {
      return { valid: false, reason: 'invalid_code' };
    }

    if (vip.status === 'revoked') {
      return { valid: false, reason: 'code_revoked' };
    }

    if (vip.expires_at && new Date(vip.expires_at) < new Date()) {
      vip.status = 'expired';
      this.saveData();
      return { valid: false, reason: 'code_expired' };
    }

    if (vip.usage_limit > 0 && vip.times_used >= vip.usage_limit) {
      vip.status = 'used';
      this.saveData();
      return { valid: false, reason: 'code_exhausted' };
    }

    // Generate signed session token valid for 4 hours
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 4 * 60 * 60 * 1000;
    this.vipSessions.set(sessionToken, {
      code: vip.code,
      expires_at: expiresAt,
      created_at: Date.now(),
    });

    return {
      valid: true,
      token: sessionToken,
      code: vip.code,
      client_label: vip.client_label,
      usage_limit: vip.usage_limit,
      times_used: vip.times_used,
    };
  }

  validateSessionToken(token) {
    if (!token) return null;
    const session = this.vipSessions.get(token);
    if (!session) return null;
    if (session.expires_at < Date.now()) {
      this.vipSessions.delete(token);
      return null;
    }
    return session;
  }

  consumeCodeForProfile(codeRaw, username) {
    if (!codeRaw) return false;
    const cleanCode = codeRaw.trim().toUpperCase();
    const vip = this.data.vip_codes.find((v) => v.code.toUpperCase() === cleanCode);
    if (!vip) return false;

    vip.times_used += 1;
    if (username && !vip.linked_profiles.includes(username)) {
      vip.linked_profiles.push(username);
    }

    if (vip.usage_limit > 0 && vip.times_used >= vip.usage_limit) {
      vip.status = 'used';
    }

    this.saveData();
    return true;
  }

  toggleVipCodeStatus(code, newStatus) {
    const vip = this.data.vip_codes.find((v) => v.code.toUpperCase() === code.toUpperCase());
    if (vip) {
      vip.status = newStatus;
      this.saveData();
      return vip;
    }
    return null;
  }

  deleteVipCode(code) {
    const prevLen = this.data.vip_codes.length;
    this.data.vip_codes = this.data.vip_codes.filter(
      (v) => v.code.toUpperCase() !== code.toUpperCase()
    );
    this.saveData();
    return this.data.vip_codes.length < prevLen;
  }

  // --------------------------------------------------------------------------
  // Accurate Deduplicated Visitor Analytics
  // --------------------------------------------------------------------------
  recordProjectVisit(visitorIdentifier) {
    const today = new Date().toISOString().split('T')[0];
    if (!this.data.analytics) {
      this.data.analytics = {
        project_views: 0,
        project_unique_visitors: 0,
        visitor_hashes: {},
        daily_history: [],
      };
    }

    this.data.analytics.project_views += 1;

    // Daily deduplication
    if (!this.data.analytics.visitor_hashes[today]) {
      this.data.analytics.visitor_hashes[today] = [];
    }

    const todayList = this.data.analytics.visitor_hashes[today];
    let isUnique = false;
    if (visitorIdentifier && !todayList.includes(visitorIdentifier)) {
      todayList.push(visitorIdentifier);
      this.data.analytics.project_unique_visitors += 1;
      isUnique = true;
    }

    // Keep only last 14 days of hashes to prevent unbounded memory
    const keys = Object.keys(this.data.analytics.visitor_hashes);
    if (keys.length > 14) {
      const oldest = keys.sort()[0];
      delete this.data.analytics.visitor_hashes[oldest];
    }

    // Update daily history entry
    let dayEntry = this.data.analytics.daily_history.find((d) => d.date === today);
    if (!dayEntry) {
      dayEntry = { date: today, views: 0, uniques: 0, clicks: 0 };
      this.data.analytics.daily_history.push(dayEntry);
    }
    dayEntry.views += 1;
    if (isUnique) dayEntry.uniques += 1;

    this.saveData();
    return {
      views: this.data.analytics.project_views,
      uniques: this.data.analytics.project_unique_visitors,
      isUnique,
    };
  }

  recordProfileVisit(username, visitorIdentifier) {
    const profile = this.getProfile(username);
    if (!profile) return null;

    profile.views = (profile.views || 0) + 1;

    const today = new Date().toISOString().split('T')[0];
    const key = `profile_${username.toLowerCase()}_${today}`;
    if (!this.data.analytics.visitor_hashes[key]) {
      this.data.analytics.visitor_hashes[key] = [];
    }

    const list = this.data.analytics.visitor_hashes[key];
    let isUnique = false;
    if (visitorIdentifier && !list.includes(visitorIdentifier)) {
      list.push(visitorIdentifier);
      profile.unique_visitors = (profile.unique_visitors || 0) + 1;
      isUnique = true;
    }

    this.saveData();
    return {
      views: profile.views,
      unique_visitors: profile.unique_visitors,
      isUnique,
    };
  }

  incrementClicks(linkId) {
    const today = new Date().toISOString().split('T')[0];
    for (const profile of this.data.profiles) {
      if (profile.links) {
        const link = profile.links.find((l) => l.id === linkId);
        if (link) {
          link.clicks = (link.clicks || 0) + 1;

          // update today's daily history clicks
          if (this.data.analytics && this.data.analytics.daily_history) {
            let dayEntry = this.data.analytics.daily_history.find((d) => d.date === today);
            if (dayEntry) {
              dayEntry.clicks = (dayEntry.clicks || 0) + 1;
            }
          }

          this.saveData();
          return { linkId, clicks: link.clicks };
        }
      }
    }
    return null;
  }

  // --------------------------------------------------------------------------
  // Profiles Management & Power Switches
  // --------------------------------------------------------------------------
  getAllProfiles() {
    return this.data.profiles.map((p) => ({
      username: p.username,
      displayName: p.displayName,
      bio: p.bio,
      avatarUrl: p.avatarUrl,
      verified: p.verified,
      verifiedStyle: p.verifiedStyle,
      theme: p.theme,
      status: p.status || 'active',
      views: p.views || 0,
      unique_visitors: p.unique_visitors || Math.round((p.views || 0) * 0.75),
      linksCount: p.links ? p.links.filter((l) => l.active).length : 0,
      totalClicks: (p.links || []).reduce((acc, l) => acc + (l.clicks || 0), 0),
      links: p.links || [],
      updatedAt: p.updatedAt,
    }));
  }

  getProfile(username) {
    if (!username) return null;
    const cleanUsername = username.toLowerCase().trim();
    return (
      this.data.profiles.find((p) => p.username.toLowerCase() === cleanUsername) || null
    );
  }

  isUsernameAvailable(username, currentUsername = null) {
    if (!username) return false;
    const clean = username.toLowerCase().trim();
    if (currentUsername && clean === currentUsername.toLowerCase().trim()) {
      return true;
    }
    return !this.data.profiles.some((p) => p.username.toLowerCase() === clean);
  }

  saveProfile(profileData) {
    const cleanUsername = profileData.username.toLowerCase().trim();
    const existingIndex = this.data.profiles.findIndex(
      (p) => p.username.toLowerCase() === cleanUsername
    );

    const now = new Date().toISOString();
    let updatedProfile;

    if (existingIndex >= 0) {
      const existing = this.data.profiles[existingIndex];
      const mergedLinks = (profileData.links || []).map((link) => {
        const found = (existing.links || []).find((el) => el.id === link.id);
        return {
          ...link,
          clicks: found ? found.clicks || 0 : link.clicks || 0,
        };
      });

      updatedProfile = {
        ...existing,
        ...profileData,
        username: cleanUsername,
        views: existing.views || 0,
        unique_visitors: existing.unique_visitors || 0,
        status: existing.status || 'active',
        links: mergedLinks,
        updatedAt: now,
      };
      this.data.profiles[existingIndex] = updatedProfile;
    } else {
      updatedProfile = {
        ...profileData,
        username: cleanUsername,
        views: 0,
        unique_visitors: 0,
        status: 'active',
        links: (profileData.links || []).map((l) => ({ ...l, clicks: 0 })),
        updatedAt: now,
      };
      this.data.profiles.push(updatedProfile);
    }

    this.saveData();
    return updatedProfile;
  }

  // Master Switch: Toggle Specific Profile Status ('active' | 'suspended')
  toggleProfileStatus(username, status) {
    const profile = this.getProfile(username);
    if (profile) {
      profile.status = status;
      this.saveData();
      return profile;
    }
    return null;
  }

  toggleVerified(username, verified, verifiedStyle = 'blue') {
    const profile = this.getProfile(username);
    if (profile) {
      profile.verified = verified;
      if (verifiedStyle) profile.verifiedStyle = verifiedStyle;
      this.saveData();
      return profile;
    }
    return null;
  }

  toggleLink(linkId, active) {
    for (const profile of this.data.profiles) {
      if (profile.links) {
        const link = profile.links.find((l) => l.id === linkId);
        if (link) {
          link.active = active;
          this.saveData();
          return link;
        }
      }
    }
    return null;
  }

  // --------------------------------------------------------------------------
  // Admin Unified Analytics
  // --------------------------------------------------------------------------
  getAdminAnalytics() {
    let totalBioViews = 0;
    let totalBioUniques = 0;
    let totalClicks = 0;
    let totalLinks = 0;
    let activeProfiles = 0;
    let suspendedProfiles = 0;

    for (const p of this.data.profiles) {
      totalBioViews += p.views || 0;
      totalBioUniques += p.unique_visitors || 0;
      if (p.status === 'suspended') {
        suspendedProfiles += 1;
      } else {
        activeProfiles += 1;
      }
      if (p.links) {
        totalLinks += p.links.length;
        for (const l of p.links) {
          totalClicks += l.clicks || 0;
        }
      }
    }

    const vipCodes = this.getVipCodes();
    const activeVipCodes = vipCodes.filter((v) => v.status === 'active').length;

    return {
      projectViews: this.data.analytics?.project_views || 0,
      projectUniqueVisitors: this.data.analytics?.project_unique_visitors || 0,
      totalBioViews,
      totalBioUniques,
      totalClicks,
      totalProfiles: this.data.profiles.length,
      activeProfiles,
      suspendedProfiles,
      totalVipCodes: vipCodes.length,
      activeVipCodes,
      config: this.getConfig(),
      dailyHistory: this.data.analytics?.daily_history || [],
      topProfiles: [...this.data.profiles]
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 5)
        .map((p) => ({
          username: p.username,
          displayName: p.displayName,
          views: p.views || 0,
          clicks: (p.links || []).reduce((acc, l) => acc + (l.clicks || 0), 0),
          status: p.status,
        })),
    };
  }
}

export const db = new Database();
