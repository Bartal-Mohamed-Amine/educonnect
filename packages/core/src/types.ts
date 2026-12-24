import type { Lang } from './i18n';
import type { ApplicationStatus, DealCategory, OpportunityKind, ReportReason, Topic } from './schemas';

export interface Me {
  id: string; email: string; name: string; role: 'student' | 'moderator' | 'admin';
  university: string | null; field: string | null; city: string | null; country: string | null; lang: Lang; studentVerified: boolean;
  notifyDeadlines: boolean; notifyCommunity: boolean; notifyMessages: boolean; createdAt: string;
}
export interface Session { user: Me; accessToken: string; refreshToken: string }
export interface Page<T> { items: T[]; total: number; nextOffset: number | null }

export interface Opportunity {
  id: string; kind: OpportunityKind; title: string; summary: string; body: string; provider: string; url: string;
  amountLabel: string | null; deadline: string | null; deadlineNote: string | null; steps: string[]; documents: string[];
  tags: string[]; aidKey: string | null; countries: string[]; verifiedOn: string; saved: boolean; applicationId: string | null;
}
export interface Deal {
  id: string; category: DealCategory; title: string; company: string; summary: string; url: string; offerLabel: string;
  priceCents: number | null; regularPriceCents: number | null; conditions: string[]; validUntil: string | null; countries: string[];
  verifiedOn: string; saved: boolean;
}
export interface Place { id: string; name: string; address: string; city: string; lat: number; lng: number; hours: string | null; distanceKm: number }
export interface Application {
  id: string; status: ApplicationStatus; notes: string; dueOn: string | null; documents: { label: string; done: boolean }[];
  updatedAt: string; opportunity: { id: string; title: string; provider: string; url: string; amountLabel: string | null; deadline: string | null };
}
export interface Author { id: string; name: string; university: string | null; country: string | null; studentVerified: boolean }
export interface Post { id: string; topic: Topic; body: string; createdAt: string; author: Author; likes: number; liked: boolean; comments: number; mine: boolean }
export interface Comment { id: string; body: string; createdAt: string; author: Author; mine: boolean }
export interface Conversation { id: string; with: Author; lastMessage: string | null; lastAt: string; unread: number }
export interface Message { id: string; body: string; createdAt: string; mine: boolean; readAt: string | null }
export interface Notification { id: string; type: 'deadline' | 'comment' | 'message' | 'system'; title: string; body: string; link: string | null; readAt: string | null; createdAt: string }
export interface Report {
  id: string; targetType: 'post' | 'comment' | 'user'; targetId: string; reason: ReportReason; details: string; createdAt: string;
  count: number; preview: string; authorName: string;
}
