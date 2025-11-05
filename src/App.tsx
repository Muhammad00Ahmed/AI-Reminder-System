import { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { ReminderForm } from './components/ReminderForm';
import { ReminderDetail } from './components/ReminderDetail';
import { supabase } from './lib/supabase';

type View = 'dashboard' | 'create' | 'edit' | 'detail';

function App() {
  const [view, setView] = useState<View>('dashboard');
  const [selectedReminderId, setSelectedReminderId] = useState<string | undefined>();

  useEffect(() => {
    requestNotificationPermission();
    subscribeToReminders();
  }, []);

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const subscribeToReminders = () => {
    const checkReminders = async () => {
      const now = new Date();
      const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60000);

      const { data: reminders } = await supabase
        .from('reminders')
        .select('*')
        .eq('completed', false)
        .gte('reminder_datetime', now.toISOString())
        .lte('reminder_datetime', fiveMinutesFromNow.toISOString());

      if (reminders && reminders.length > 0) {
        reminders.forEach((reminder) => {
          const reminderTime = new Date(reminder.reminder_datetime);
          const timeUntilReminder = reminderTime.getTime() - now.getTime();

          if (timeUntilReminder > 0 && timeUntilReminder <= 5 * 60000) {
            setTimeout(() => {
              showBrowserNotification(reminder);
            }, timeUntilReminder);
          }
        });
      }
    };

    checkReminders();
    const interval = setInterval(checkReminders, 60000);

    return () => clearInterval(interval);
  };

  const showBrowserNotification = (reminder: any) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(reminder.title, {
        body: reminder.notes || 'Reminder due now',
        icon: '/vite.svg',
        tag: reminder.id,
        requireInteraction: true,
      });

      notification.onclick = () => {
        window.focus();
        setSelectedReminderId(reminder.id);
        setView('detail');
        notification.close();
      };

      supabase.from('notifications').insert({
        reminder_id: reminder.id,
        notification_type: 'in-app',
        recipient: 'browser',
        status: 'sent',
      });
    }
  };

  const handleCreateNew = () => {
    setSelectedReminderId(undefined);
    setView('create');
  };

  const handleEdit = (id: string) => {
    setSelectedReminderId(id);
    setView('edit');
  };

  const handleSelectReminder = (id: string) => {
    setSelectedReminderId(id);
    setView('detail');
  };

  const handleBack = () => {
    setView('dashboard');
    setSelectedReminderId(undefined);
  };

  const handleSave = () => {
    setView('dashboard');
    setSelectedReminderId(undefined);
  };

  return (
    <>
      {view === 'dashboard' && (
        <Dashboard onCreateNew={handleCreateNew} onSelectReminder={handleSelectReminder} />
      )}
      {(view === 'create' || view === 'edit') && (
        <ReminderForm
          reminderId={selectedReminderId}
          onBack={handleBack}
          onSave={handleSave}
        />
      )}
      {view === 'detail' && selectedReminderId && (
        <ReminderDetail
          reminderId={selectedReminderId}
          onBack={handleBack}
          onEdit={handleEdit}
        />
      )}
    </>
  );
}

export default App;
