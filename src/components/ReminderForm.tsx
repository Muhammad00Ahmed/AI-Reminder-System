import { useState, useEffect } from 'react';
import { ArrowLeft, Save, Sparkles, Loader2 } from 'lucide-react';
import { supabase, Reminder } from '../lib/supabase';

type ReminderFormProps = {
  reminderId?: string;
  onBack: () => void;
  onSave: () => void;
};

export function ReminderForm({ reminderId, onBack, onSave }: ReminderFormProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [datetime, setDatetime] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState({
    title: '',
    priority: '',
    followUp: '',
  });

  useEffect(() => {
    if (reminderId) {
      fetchReminder();
    }
  }, [reminderId]);

  const fetchReminder = async () => {
    try {
      const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('id', reminderId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setTitle(data.title);
        setNotes(data.notes || '');
        setDatetime(data.reminder_datetime.slice(0, 16));
        setPriority(data.priority);
        setAiSuggestions({
          title: data.ai_suggested_title || '',
          priority: data.ai_detected_priority || '',
          followUp: data.ai_follow_up_suggestion || '',
        });
      }
    } catch (error) {
      console.error('Error fetching reminder:', error);
    }
  };

  const getAISuggestions = async () => {
    if (!notes.trim()) {
      alert('Please enter notes to get AI suggestions');
      return;
    }

    setAiLoading(true);
    try {
      const titleResponse = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/suggest-title`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ notes, datetime }),
        }
      );

      const titleData = await titleResponse.json();

      const priorityResponse = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/detect-priority`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ notes, datetime }),
        }
      );

      const priorityData = await priorityResponse.json();

      setAiSuggestions({
        title: titleData.suggestedTitle || '',
        priority: priorityData.detectedPriority || '',
        followUp: '',
      });

      if (titleData.suggestedTitle && !title) {
        setTitle(titleData.suggestedTitle);
      }

      if (priorityData.detectedPriority) {
        setPriority(priorityData.detectedPriority);
      }
    } catch (error) {
      console.error('Error getting AI suggestions:', error);
    } finally {
      setAiLoading(false);
    }
  };

  const getFollowUpSuggestion = async () => {
    if (!title || !notes || priority !== 'High') {
      return;
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/suggest-follow-up`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ title, notes, datetime, priority }),
        }
      );

      const data = await response.json();
      setAiSuggestions((prev) => ({ ...prev, followUp: data.followUpSuggestion || '' }));
    } catch (error) {
      console.error('Error getting follow-up suggestion:', error);
    }
  };

  useEffect(() => {
    if (priority === 'High' && title && notes && datetime) {
      getFollowUpSuggestion();
    }
  }, [priority, title, notes, datetime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !datetime) {
      alert('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const reminderData = {
        title: title.trim(),
        notes: notes.trim(),
        reminder_datetime: new Date(datetime).toISOString(),
        priority,
        ai_suggested_title: aiSuggestions.title || null,
        ai_detected_priority: aiSuggestions.priority || null,
        ai_follow_up_suggestion: aiSuggestions.followUp || null,
        updated_at: new Date().toISOString(),
      };

      if (reminderId) {
        const { error } = await supabase
          .from('reminders')
          .update(reminderData)
          .eq('id', reminderId);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('reminders').insert([reminderData]);

        if (error) throw error;
      }

      onSave();
    } catch (error) {
      console.error('Error saving reminder:', error);
      alert('Failed to save reminder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-8">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            {reminderId ? 'Edit Reminder' : 'Create New Reminder'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-semibold text-gray-700">
                  Title <span className="text-red-500">*</span>
                </label>
                {aiSuggestions.title && title !== aiSuggestions.title && (
                  <button
                    type="button"
                    onClick={() => setTitle(aiSuggestions.title)}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Use AI suggestion: "{aiSuggestions.title}"
                  </button>
                )}
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Court Hearing"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-semibold text-gray-700">Notes / Description</label>
                <button
                  type="button"
                  onClick={getAISuggestions}
                  disabled={aiLoading || !notes.trim()}
                  className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {aiLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{aiLoading ? 'Getting AI suggestions...' : 'Get AI suggestions'}</span>
                </button>
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Bring legal documents, arrive 15 minutes early"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Date & Time <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={datetime}
                onChange={(e) => setDatetime(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-semibold text-gray-700">
                  Priority <span className="text-red-500">*</span>
                </label>
                {aiSuggestions.priority && priority !== aiSuggestions.priority && (
                  <span className="text-xs text-gray-600">
                    AI suggests: <strong>{aiSuggestions.priority}</strong>
                  </span>
                )}
              </div>
              <div className="flex space-x-4">
                {(['Low', 'Medium', 'High'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                      priority === p
                        ? p === 'High'
                          ? 'bg-red-600 text-white shadow-md'
                          : p === 'Medium'
                          ? 'bg-yellow-500 text-white shadow-md'
                          : 'bg-green-600 text-white shadow-md'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {aiSuggestions.followUp && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start space-x-2">
                  <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-blue-900 mb-1">AI Follow-up Suggestion</h4>
                    <p className="text-sm text-blue-800">{aiSuggestions.followUp}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex space-x-4 pt-4">
              <button
                type="button"
                onClick={onBack}
                className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 flex items-center justify-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    <span>Save Reminder</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
