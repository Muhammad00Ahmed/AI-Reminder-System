/*
  # AI-Powered Reminder System Schema

  ## Overview
  Complete database schema for an AI-powered reminder application with notification tracking.

  ## New Tables

  ### reminders
  Stores all user reminders with AI-enhanced fields:
  - `id` (uuid, primary key) - Unique reminder identifier
  - `title` (text) - Reminder title/headline
  - `notes` (text) - Detailed description/notes
  - `reminder_datetime` (timestamptz) - When to trigger the reminder
  - `priority` (text) - Low, Medium, or High
  - `completed` (boolean) - Whether reminder has been completed
  - `ai_suggested_title` (text) - AI-generated title suggestion
  - `ai_detected_priority` (text) - AI-detected priority level
  - `ai_follow_up_suggestion` (text) - AI-suggested follow-up reminder
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### notifications
  Tracks all notifications sent for reminders:
  - `id` (uuid, primary key) - Unique notification identifier
  - `reminder_id` (uuid, foreign key) - Reference to reminder
  - `notification_type` (text) - email, sms, or in-app
  - `recipient` (text) - Email address or phone number
  - `sent_at` (timestamptz) - When notification was sent
  - `status` (text) - sent, failed, or pending
  - `error_message` (text) - Error details if failed

  ## Security
  - Row Level Security (RLS) enabled on both tables
  - Public access policies for demo purposes (should be restricted to authenticated users in production)

  ## Indexes
  - Index on reminder_datetime for efficient scheduling queries
  - Index on completed status for dashboard filtering
  - Index on priority for sorting
*/

CREATE TABLE IF NOT EXISTS reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  notes text DEFAULT '',
  reminder_datetime timestamptz NOT NULL,
  priority text NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
  completed boolean DEFAULT false,
  ai_suggested_title text,
  ai_detected_priority text,
  ai_follow_up_suggestion text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reminder_id uuid NOT NULL REFERENCES reminders(id) ON DELETE CASCADE,
  notification_type text NOT NULL CHECK (notification_type IN ('email', 'sms', 'in-app')),
  recipient text NOT NULL,
  sent_at timestamptz DEFAULT now(),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('sent', 'failed', 'pending')),
  error_message text
);

CREATE INDEX IF NOT EXISTS idx_reminders_datetime ON reminders(reminder_datetime);
CREATE INDEX IF NOT EXISTS idx_reminders_completed ON reminders(completed);
CREATE INDEX IF NOT EXISTS idx_reminders_priority ON reminders(priority);
CREATE INDEX IF NOT EXISTS idx_notifications_reminder ON notifications(reminder_id);

ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to reminders"
  ON reminders FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert access to reminders"
  ON reminders FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update access to reminders"
  ON reminders FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to reminders"
  ON reminders FOR DELETE
  USING (true);

CREATE POLICY "Allow public read access to notifications"
  ON notifications FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert access to notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update access to notifications"
  ON notifications FOR UPDATE
  USING (true)
  WITH CHECK (true);