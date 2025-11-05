import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Reminder = {
  id: string;
  title: string;
  notes: string;
  reminder_datetime: string;
  priority: 'Low' | 'Medium' | 'High';
  completed: boolean;
  ai_suggested_title: string | null;
  ai_detected_priority: string | null;
  ai_follow_up_suggestion: string | null;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  reminder_id: string;
  notification_type: 'email' | 'sms' | 'in-app';
  recipient: string;
  sent_at: string;
  status: 'sent' | 'failed' | 'pending';
  error_message: string | null;
};
