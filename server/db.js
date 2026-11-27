import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const PKG_FILE = path.join(__dirname, '../package.json');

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
  maintenance_mode: false,
  enabled_themes: ['glassmorphism', 'bento', 'neon', 'minimalist', 'tactile', 'aurora'],
  default_theme: 'glassmorphism',
  announcement_text: '',
};

const SAMPLE_PROFILES = [
  {
    username: 'demo',
    displayName: 'Alexander Vance',
    bio: 'Founding Partner & Architect @ NeuralStudio. Exploring generative algorithms, tactile interfaces & modern aesthetics.',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    avatarGlow: true,
    verified: true,
    verifiedStyle: 'gold', // 'blue' | 'gold' | 'purple' | 'emerald'
    theme: 'glassmorphism',
    accentColor: '#3B82F6',
    layout: 'classic', // 'classic' | 'bento'
    darkMode: true,
    views: 1240,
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
    views: 890,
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
          profiles: Array.isArray(parsed.profiles) && parsed.profiles.length > 0
            ? parsed.profiles
            : SAMPLE_PROFILES,
        };
      }
    } catch (err) {
      console.error('Error loading database file, reinitializing default:', err);
    }

    const defaultData = {
      config: INITIAL_CONFIG,
      profiles: SAMPLE_PROFILES,
    };
    this.saveData(defaultData);
    return defaultData;
  }

  saveData(data = this.data) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error writing to database file:', err);
    }
  }

  getConfig() {
    return {
      ...this.data.config,
      app_version: this.data.config.app_version || getPackageVersion(),
    };
  }

  updateConfig(newConfig) {
    this.data.config = {
      ...this.data.config,
      ...newConfig,
    };
    this.saveData();
    return this.data.config;
  }

  getAllProfiles() {
    return this.data.profiles.map(p => ({
      username: p.username,
      displayName: p.displayName,
      bio: p.bio,
      avatarUrl: p.avatarUrl,
      verified: p.verified,
      verifiedStyle: p.verifiedStyle,
      theme: p.theme,
      views: p.views || 0,
      linksCount: p.links ? p.links.filter(l => l.active).length : 0,
      updatedAt: p.updatedAt,
    }));
  }

  getProfile(username) {
    if (!username) return null;
    const cleanUsername = username.toLowerCase().trim();
    return this.data.profiles.find(p => p.username.toLowerCase() === cleanUsername) || null;
  }

  isUsernameAvailable(username, currentUsername = null) {
    if (!username) return false;
    const clean = username.toLowerCase().trim();
    if (currentUsername && clean === currentUsername.toLowerCase().trim()) {
      return true;
    }
    return !this.data.profiles.some(p => p.username.toLowerCase() === clean);
  }

  saveProfile(profileData) {
    const cleanUsername = profileData.username.toLowerCase().trim();
    const existingIndex = this.data.profiles.findIndex(
      p => p.username.toLowerCase() === cleanUsername
    );

    const now = new Date().toISOString();
    let updatedProfile;

    if (existingIndex >= 0) {
      const existing = this.data.profiles[existingIndex];
      // preserve link clicks if IDs match
      const mergedLinks = (profileData.links || []).map(link => {
        const foundExistingLink = (existing.links || []).find(el => el.id === link.id);
        return {
          ...link,
          clicks: foundExistingLink ? foundExistingLink.clicks || 0 : link.clicks || 0,
        };
      });

      updatedProfile = {
        ...existing,
        ...profileData,
        username: cleanUsername,
        views: existing.views || 0,
        links: mergedLinks,
        updatedAt: now,
      };
      this.data.profiles[existingIndex] = updatedProfile;
    } else {
      updatedProfile = {
        ...profileData,
        username: cleanUsername,
        views: 0,
        links: (profileData.links || []).map(l => ({ ...l, clicks: 0 })),
        updatedAt: now,
      };
      this.data.profiles.push(updatedProfile);
    }

    this.saveData();
    return updatedProfile;
  }

  incrementViews(username) {
    const profile = this.getProfile(username);
    if (profile) {
      profile.views = (profile.views || 0) + 1;
      this.saveData();
      return profile.views;
    }
    return 0;
  }

  incrementClicks(linkId) {
    for (const profile of this.data.profiles) {
      if (profile.links) {
        const link = profile.links.find(l => l.id === linkId);
        if (link) {
          link.clicks = (link.clicks || 0) + 1;
          this.saveData();
          return { linkId, clicks: link.clicks };
        }
      }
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
        const link = profile.links.find(l => l.id === linkId);
        if (link) {
          link.active = active;
          this.saveData();
          return link;
        }
      }
    }
    return null;
  }

  getStats() {
    let totalViews = 0;
    let totalClicks = 0;
    let totalLinks = 0;

    for (const p of this.data.profiles) {
      totalViews += p.views || 0;
      if (p.links) {
        totalLinks += p.links.length;
        for (const l of p.links) {
          totalClicks += l.clicks || 0;
        }
      }
    }

    return {
      totalProfiles: this.data.profiles.length,
      totalViews,
      totalClicks,
      totalLinks,
      profiles: this.data.profiles.map(p => ({
        username: p.username,
        displayName: p.displayName,
        views: p.views || 0,
        verified: p.verified,
        linksCount: (p.links || []).length,
        updatedAt: p.updatedAt,
      })),
    };
  }
}

export const db = new Database();
