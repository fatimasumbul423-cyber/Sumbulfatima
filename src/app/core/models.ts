/** JSON shapes of the API (see CONTRACT.md). */

export interface CardItem { id: number; title: string; body: string }
export interface SkillGroupPublic { id: number; title: string; description: string; skills: string[] }
export interface ProjectPublic { id: number; title: string; tech: string; description: string; meta: string; url: string }
export interface ExperiencePublic { id: number; title: string; period: string; points: string[] }
export interface ContactLinkPublic { id: number; label: string; value: string }

export interface SiteData {
  settings: Record<string, string>;
  cards: { about: CardItem[]; projects: CardItem[]; experience: CardItem[] };
  skillGroups: SkillGroupPublic[];
  marquee: { line1: string[]; line2: string[] };
  projects: ProjectPublic[];
  experiences: ExperiencePublic[];
  contactLinks: ContactLinkPublic[];
  stats: { projects: number; skills: number; experiences: number };
}

export interface ContactResult { ok: boolean; message: string }

export interface AdminUser { username: string }
export type CardSection = 'about' | 'projects' | 'experience';
export interface Card { id: number; section: CardSection; title: string; body: string; sortOrder: number }
export interface Skill { id: number; name: string; sortOrder: number }
export interface SkillGroup { id: number; title: string; description: string; sortOrder: number; skills: Skill[] }
export interface MarqueeWord { id: number; word: string; sortOrder: number }
export interface Marquee { line1: MarqueeWord[]; line2: MarqueeWord[] }
export interface Project {
  id: number; title: string; tech: string; description: string; meta: string; url: string;
  isVisible: boolean; sortOrder: number;
}
export interface ExperiencePoint { id: number; point: string; sortOrder: number }
export interface Experience { id: number; title: string; period: string; sortOrder: number; points: ExperiencePoint[] }
export interface ContactLink { id: number; label: string; value: string; sortOrder: number; isVisible: boolean }
export interface Message {
  id: number; name: string; email: string; message: string; ipAddress: string; userAgent: string;
  isRead: boolean; createdAt: string;
}
export interface Dashboard {
  projects: number; skills: number; experiences: number; messages: number; unread: number;
  latestMessages: Message[];
}
