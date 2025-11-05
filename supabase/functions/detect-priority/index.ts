import "jsr:@supabase/functions-js/edge-runtime.d.ts";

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
    const { notes, datetime } = await req.json();

    if (!notes || typeof notes !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Notes are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const detectedPriority = detectPriorityFromContent(notes, datetime);

    return new Response(
      JSON.stringify({ detectedPriority }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

function detectPriorityFromContent(notes: string, datetime?: string): 'Low' | 'Medium' | 'High' {
  const cleanedNotes = notes.toLowerCase();
  
  const highPriorityKeywords = [
    'urgent', 'asap', 'emergency', 'critical', 'important',
    'court', 'legal', 'deadline', 'due today', 'due tomorrow',
    'interview', 'exam', 'surgery', 'hearing', 'crisis'
  ];
  
  const mediumPriorityKeywords = [
    'meeting', 'appointment', 'call', 'review', 'submit',
    'presentation', 'follow up', 'payment', 'bill'
  ];
  
  const lowPriorityKeywords = [
    'remind', 'check', 'consider', 'maybe', 'eventually',
    'sometime', 'when possible', 'low priority'
  ];

  for (const keyword of highPriorityKeywords) {
    if (cleanedNotes.includes(keyword)) {
      return 'High';
    }
  }

  if (datetime) {
    const reminderDate = new Date(datetime);
    const now = new Date();
    const hoursUntil = (reminderDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (hoursUntil < 0) {
      return 'High';
    }
    
    if (hoursUntil < 24) {
      return 'High';
    }
    
    if (hoursUntil < 72) {
      for (const keyword of mediumPriorityKeywords) {
        if (cleanedNotes.includes(keyword)) {
          return 'High';
        }
      }
      return 'Medium';
    }
  }

  for (const keyword of mediumPriorityKeywords) {
    if (cleanedNotes.includes(keyword)) {
      return 'Medium';
    }
  }

  for (const keyword of lowPriorityKeywords) {
    if (cleanedNotes.includes(keyword)) {
      return 'Low';
    }
  }

  return 'Medium';
}
