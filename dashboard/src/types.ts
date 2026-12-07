export type ContentStatus = 'draft' | 'published' | 'unpublished';

export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface Profile {
  full_name: string;
  headline: string;
  hero_badge: string;
  hero_heading: string;
  hero_highlight: string;
  hero_subtext: string;
  biography: string;
  introduction: string;
  profile_image: string;
  location: string;
  email: string;
  github_url: string;
  linkedin_url: string;
  twitter_url: string;
  website_url: string;
  resume_url: string;
  cv_url: string;
  cta_primary_label: string;
  cta_primary_href: string;
  cta_secondary_label: string;
  cta_secondary_href: string;
  contact_quote: string;
  contact_subtext: string;
  footer_left_title: string;
  footer_left_sub: string;
  footer_center_title: string;
  footer_right_title: string;
  footer_copyright: string;
  status: ContentStatus;
}

export interface Project {
  id: number;
  slug: string;
  title: string;
  short_description: string;
  detailed_description: string;
  thumbnail: string;
  images: string[];
  technologies: string[];
  category: string;
  badge_text: string;
  meta_label: string;
  stat_badge: string;
  github_url: string;
  live_url: string;
  start_date: string;
  completion_date: string;
  is_featured: boolean;
  status: ContentStatus;
  sort_order: number;
  modal_data: Record<string, any>;
  updated_at?: string;
}

export interface Certificate {
  id: number;
  title: string;
  issuer: string;
  issue_date: string;
  credential_id: string;
  verification_url: string;
  description: string;
  category: string;
  group_name: string;
  image_url: string;
  pdf_url: string;
  badge_label: string;
  logo_type: string;
  status: ContentStatus;
  sort_order: number;
  updated_at?: string;
}

export interface Achievement {
  id: number;
  title: string;
  issuer: string;
  date: string;
  description: string;
  media_url: string;
  link_url: string;
  status: ContentStatus;
  sort_order: number;
}

export interface Experience {
  id: number;
  title: string;
  organization: string;
  role_subtitle: string;
  employment_type: string;
  tag_label: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
  responsibilities: string[];
  technologies: string[];
  repo_url: string;
  live_url: string;
  project_modal_key: string;
  status: ContentStatus;
  sort_order: number;
}

export interface Education {
  id: number;
  institution: string;
  degree: string;
  field_of_study: string;
  start_date: string;
  graduation_date: string;
  grade: string;
  description: string;
  status: ContentStatus;
  sort_order: number;
}

export interface Skill {
  id: number;
  name: string;
  category: string;
  category_tag: string;
  proficiency: number;
  is_visible: boolean;
  sort_order: number;
}

export interface PortfolioSection {
  id: number;
  page_slug: string;
  section_key: string;
  section_type: string;
  title: string;
  badge: string;
  description: string;
  layout_variant: string;
  nav_label: string;
  show_in_nav: boolean;
  is_visible: boolean;
  is_system: boolean;
  sort_order: number;
  config: Record<string, any>;
  content: Record<string, any>;
  status: ContentStatus;
}

export interface ThemeConfig {
  mode: 'dark' | 'light';
  primaryColor: string;
  secondaryColor: string;
  deepAccentColor: string;
  darkBgColor: string;
  lightBgColor: string;
  cardColor: string;
  fontFamily: string;
  monoFontFamily: string;
  baseFontSize: number;
  headingScale: number;
  buttonStyle: 'pill' | 'rounded' | 'square';
  borderRadius: number;
  sectionSpacing: number;
  maxProjectsDisplayed: number;
}

export interface MediaItem {
  id: number;
  filename: string;
  original_name: string;
  relative_path: string;
  mime_type: string;
  size_bytes: number;
  folder: string;
  alt_text: string;
  created_at: string;
}

export interface VersionRecord {
  id: number;
  entity_type: string;
  entity_id: string;
  entity_label: string;
  action: string;
  change_summary: string;
  snapshot: Record<string, any>;
  created_by: string;
  created_at: string;
}

export type NavKey =
  | 'overview'
  | 'content'
  | 'projects'
  | 'certificates'
  | 'experience'
  | 'education'
  | 'skills'
  | 'resume'
  | 'sections'
  | 'media'
  | 'customization'
  | 'settings';
