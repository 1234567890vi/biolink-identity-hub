export type ThemeType =
  | 'glassmorphism'
  | 'bento'
  | 'neon'
  | 'minimalist'
  | 'tactile'
  | 'aurora';

export type VerifiedStyle = 'blue' | 'gold' | 'purple' | 'emerald';

export type LayoutType = 'classic' | 'bento';

export type IconType =
  | 'website'
  | 'x'
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'snapchat'
  | 'facebook'
  | 'whatsapp'
  | 'telegram'
  | 'linkedin'
  | 'github'
  | 'email'
  | 'custom';

export interface ProfileLink {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  icon: IconType;
  featured?: boolean;
  active: boolean;
  clicks: number;
}

export interface Profile {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  avatarGlow?: boolean;
  verified: boolean;
  verifiedStyle: VerifiedStyle;
  theme: ThemeType;
  accentColor: string;
  layout: LayoutType;
  darkMode: boolean;
  views: number;
  links: ProfileLink[];
  updatedAt?: string;
}

export interface SystemConfig {
  app_version: string;
  maintenance_mode: boolean;
  enabled_themes: ThemeType[];
  default_theme: ThemeType;
  announcement_text?: string;
}

export type Language = 'en' | 'ar';
