import { useState, useEffect } from 'react';
import { ArrowLeft, Edit2, Trash2, Calendar, Bell, Mail, MessageSquare, CheckCircle2, Sparkles } from 'lucide-react';
import { supabase, Reminder, Notification } from '../lib/supabase';

type ReminderDetailProps = {
  reminderId: string;
  onBack: () => void;
  onEdit: (id: string) => void;
};

export function ReminderDetail({ reminderId, onBack, onEdit }: ReminderDetailProps) {
  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReminder();
    fetchNotifications();
  }, [reminderId]);

  const fetchReminder = async () => {
    try {
      const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('id', reminderId)
        .maybeSingle();

      if (error) throw error;
      setReminder(data);
    } catch (error) {
      console.error('Error fetching reminder:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('reminder_id', reminderId)
        .order('sent_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this reminder?')) return;

    try {
      const { error } = await supabase.from('reminders').delete().eq('id', reminderId);

      if (error) throw error;
      onBack();
    } catch (error) {
      console.error('Error deleting reminder:', error);
      alert('Failed to delete reminder');
    }
  };

  const toggleComplete = async () => {
    if (!reminder) return;

    try {
      const { error } = await supabase
        .from('reminders')
        .update({ completed: !reminder.completed, updated_at: new Date().toISOString() })
        .eq('id', reminderId);

      if (error) throw error;
      fetchReminder();
    } catch (error) {
      console.error('Error updating reminder:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Low':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'email':
        return <Mail className="w-5 h-5" />;
      case 'sms':
        return <MessageSquare className="w-5 h-5" />;
      case 'in-app':
        return <Bell className="w-5 h-5" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!reminder) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 transition-colors mb-8"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <p className="text-gray-600">Reminder not found</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
          <div className="flex space-x-3">
            <button
              onClick={() => onEdit(reminderId)}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Edit2 className="w-4 h-4" />
              <span>Edit</span>
            </button>
            <button
              onClick={handleDelete}
              className="flex items-center space-x-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-4">
                <button onClick={toggleComplete} className="flex-shrink-0">
                  {reminder.completed ? (
                    <CheckCircle2 className="w-8 h-8 text-green-600" />
                  ) : (
                    <div className="w-8 h-8 rounded-full border-2 border-gray-300 hover:border-blue-600 transition-colors"></div>
                  )}
                </button>
                <h1
                  className={`text-3xl font-bold ${
                    reminder.completed ? 'line-through text-gray-500' : 'text-gray-900'
                  }`}
                >
                  {reminder.title}
                </h1>
              </div>
              <span
                className={`inline-block px-4 py-2 rounded-full text-sm font-semibold border ${getPriorityColor(
                  reminder.priority
                )}`}
              >
                {reminder.priority} Priority
              </span>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex items-center space-x-2 text-gray-700 mb-2">
                <Calendar className="w-5 h-5" />
                <h3 className="font-semibold">Scheduled For</h3>
              </div>
              <p className="text-lg text-gray-900 ml-7">
                {new Date(reminder.reminder_datetime).toLocaleString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </p>
            </div>

            {reminder.notes && (
              <div>
                <h3 className="font-semibold text-gray-700 mb-2">Notes</h3>
                <p className="text-gray-900 whitespace-pre-wrap bg-gray-50 p-4 rounded-lg">
                  {reminder.notes}
                </p>
              </div>
            )}

            {(reminder.ai_suggested_title || reminder.ai_detected_priority || reminder.ai_follow_up_suggestion) && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <div className="flex items-center space-x-2 mb-4">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-blue-900">AI Insights</h3>
                </div>
                <div className="space-y-3 text-sm">
                  {reminder.ai_suggested_title && (
                    <div>
                      <span className="font-medium text-blue-900">Suggested Title: </span>
                      <span className="text-blue-800">{reminder.ai_suggested_title}</span>
                    </div>
                  )}
                  {reminder.ai_detected_priority && (
                    <div>
                      <span className="font-medium text-blue-900">Detected Priority: </span>
                      <span className="text-blue-800">{reminder.ai_detected_priority}</span>
                    </div>
                  )}
                  {reminder.ai_follow_up_suggestion && (
                    <div>
                      <span className="font-medium text-blue-900">Follow-up Suggestion: </span>
                      <span className="text-blue-800">{reminder.ai_follow_up_suggestion}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex items-center space-x-2 mb-6">
            <Bell className="w-5 h-5 text-gray-700" />
            <h2 className="text-xl font-bold text-gray-900">Notifications</h2>
          </div>

          {notifications.length === 0 ? (
            <p className="text-gray-600 text-center py-8">
              No notifications sent yet. Notifications will be sent when the reminder time arrives.
            </p>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`p-2 rounded-lg ${
                        notification.status === 'sent'
                          ? 'bg-green-100 text-green-700'
                          : notification.status === 'failed'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {getNotificationIcon(notification.notification_type)}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 capitalize">
                        {notification.notification_type.replace('-', ' ')}
                      </p>
                      <p className="text-sm text-gray-600">{notification.recipient}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        notification.status === 'sent'
                          ? 'bg-green-100 text-green-800'
                          : notification.status === 'failed'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {notification.status}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(notification.sent_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
