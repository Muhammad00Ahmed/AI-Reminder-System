import { useState, useEffect } from 'react';
import { Bell, Plus, Calendar, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase, Reminder } from '../lib/supabase';

type DashboardProps = {
  onCreateNew: () => void;
  onSelectReminder: (id: string) => void;
};

export function Dashboard({ onCreateNew, onSelectReminder }: DashboardProps) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('active');

  useEffect(() => {
    fetchReminders();

    const channel = supabase
      .channel('reminders-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reminders' },
        () => {
          fetchReminders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter]);

  const fetchReminders = async () => {
    setLoading(true);
    try {
      let query = supabase.from('reminders').select('*');

      if (filter === 'active') {
        query = query.eq('completed', false);
      } else if (filter === 'completed') {
        query = query.eq('completed', true);
      }

      const { data, error } = await query.order('reminder_datetime', { ascending: true });

      if (error) throw error;

      const sorted = (data || []).sort((a, b) => {
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }

        const priorityOrder = { High: 0, Medium: 1, Low: 2 };
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];

        if (priorityDiff !== 0) return priorityDiff;

        return new Date(a.reminder_datetime).getTime() - new Date(b.reminder_datetime).getTime();
      });

      setReminders(sorted);
    } catch (error) {
      console.error('Error fetching reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleComplete = async (id: string, completed: boolean) => {
    try {
      const { error } = await supabase
        .from('reminders')
        .update({ completed: !completed, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      fetchReminders();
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

  const formatDateTime = (datetime: string) => {
    const date = new Date(datetime);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const isTomorrow = date.toDateString() === new Date(now.getTime() + 86400000).toDateString();
    const isPast = date < now;

    const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

    if (isToday) return `Today at ${timeStr}`;
    if (isTomorrow) return `Tomorrow at ${timeStr}`;

    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${dateStr} at ${timeStr}${isPast ? ' (Past Due)' : ''}`;
  };

  const isOverdue = (datetime: string, completed: boolean) => {
    return !completed && new Date(datetime) < new Date();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <Bell className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">AI Reminder System</h1>
          </div>
          <button
            onClick={onCreateNew}
            className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-md"
          >
            <Plus className="w-5 h-5" />
            <span>New Reminder</span>
          </button>
        </div>

        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('active')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'active'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'completed'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            Completed
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : reminders.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No reminders yet</h3>
            <p className="text-gray-600 mb-6">Create your first reminder to get started</p>
            <button
              onClick={onCreateNew}
              className="inline-flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Create Reminder</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {reminders.map((reminder) => (
              <div
                key={reminder.id}
                className={`bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer border-l-4 ${
                  isOverdue(reminder.reminder_datetime, reminder.completed)
                    ? 'border-red-500'
                    : reminder.completed
                    ? 'border-green-500'
                    : 'border-blue-500'
                }`}
                onClick={() => onSelectReminder(reminder.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleComplete(reminder.id, reminder.completed);
                        }}
                        className="flex-shrink-0"
                      >
                        {reminder.completed ? (
                          <CheckCircle2 className="w-6 h-6 text-green-600" />
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-gray-300 hover:border-blue-600 transition-colors"></div>
                        )}
                      </button>
                      <h3
                        className={`text-xl font-semibold ${
                          reminder.completed ? 'line-through text-gray-500' : 'text-gray-900'
                        }`}
                      >
                        {reminder.title}
                      </h3>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${getPriorityColor(
                          reminder.priority
                        )}`}
                      >
                        {reminder.priority}
                      </span>
                    </div>

                    {reminder.notes && (
                      <p className="text-gray-600 mb-3 ml-9 line-clamp-2">{reminder.notes}</p>
                    )}

                    <div className="flex items-center space-x-4 ml-9">
                      <div className="flex items-center space-x-2 text-gray-700">
                        <Calendar className="w-4 h-4" />
                        <span className="text-sm font-medium">
                          {formatDateTime(reminder.reminder_datetime)}
                        </span>
                      </div>
                      {isOverdue(reminder.reminder_datetime, reminder.completed) && (
                        <div className="flex items-center space-x-1 text-red-600">
                          <AlertCircle className="w-4 h-4" />
                          <span className="text-sm font-medium">Overdue</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
