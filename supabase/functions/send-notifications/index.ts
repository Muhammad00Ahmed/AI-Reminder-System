import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const now = new Date();
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60000);

    const { data: reminders, error: fetchError } = await supabaseClient
      .from('reminders')
      .select('*')
      .eq('completed', false)
      .gte('reminder_datetime', now.toISOString())
      .lte('reminder_datetime', fiveMinutesFromNow.toISOString());

    if (fetchError) {
      throw fetchError;
    }

    const results = [];

    for (const reminder of reminders || []) {
      const { data: existingNotifications } = await supabaseClient
        .from('notifications')
        .select('id')
        .eq('reminder_id', reminder.id)
        .eq('status', 'sent');

      if (existingNotifications && existingNotifications.length > 0) {
        continue;
      }

      const emailResult = await sendEmailNotification(reminder, supabaseClient);
      const smsResult = await sendSMSNotification(reminder, supabaseClient);
      
      results.push({
        reminderId: reminder.id,
        title: reminder.title,
        email: emailResult,
        sms: smsResult,
      });
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        processedReminders: results.length,
        results 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error processing notifications:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

async function sendEmailNotification(reminder: any, supabaseClient: any) {
  try {
    const emailRecipient = 'user@example.com';
    
    console.log('Email would be sent:');
    console.log('To:', emailRecipient);
    console.log('Subject:', `Reminder: ${reminder.title}`);
    console.log('Body:', `Your reminder "${reminder.title}" is due at ${new Date(reminder.reminder_datetime).toLocaleString()}`);
    console.log('Notes:', reminder.notes || 'No additional notes');

    await supabaseClient.from('notifications').insert({
      reminder_id: reminder.id,
      notification_type: 'email',
      recipient: emailRecipient,
      status: 'sent',
      sent_at: new Date().toISOString(),
    });

    return { status: 'sent', recipient: emailRecipient };
  } catch (error) {
    console.error('Email notification error:', error);
    
    await supabaseClient.from('notifications').insert({
      reminder_id: reminder.id,
      notification_type: 'email',
      recipient: 'user@example.com',
      status: 'failed',
      error_message: error.message,
      sent_at: new Date().toISOString(),
    });

    return { status: 'failed', error: error.message };
  }
}

async function sendSMSNotification(reminder: any, supabaseClient: any) {
  try {
    const phoneNumber = '+1234567890';
    
    console.log('SMS would be sent:');
    console.log('To:', phoneNumber);
    console.log('Message:', `Reminder: ${reminder.title} - Due at ${new Date(reminder.reminder_datetime).toLocaleTimeString()}`);

    await supabaseClient.from('notifications').insert({
      reminder_id: reminder.id,
      notification_type: 'sms',
      recipient: phoneNumber,
      status: 'sent',
      sent_at: new Date().toISOString(),
    });

    return { status: 'sent', recipient: phoneNumber };
  } catch (error) {
    console.error('SMS notification error:', error);
    
    await supabaseClient.from('notifications').insert({
      reminder_id: reminder.id,
      notification_type: 'sms',
      recipient: '+1234567890',
      status: 'failed',
      error_message: error.message,
      sent_at: new Date().toISOString(),
    });

    return { status: 'failed', error: error.message };
  }
}
