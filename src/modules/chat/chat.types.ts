export type ChatMessage = {
  id: string;
  user_id: string;
  user_name: string;
  user_image: string | null;
  content: string;
  mentions: string[]; // project ids
  reply_to: string | null;
  is_pinned: boolean;
  created_at: string;
};

export const CHAT_MAX_LENGTH = 2000;
export const CHAT_PAGE_SIZE = 40;
export const CHAT_COOLDOWN_MS = 3000;
