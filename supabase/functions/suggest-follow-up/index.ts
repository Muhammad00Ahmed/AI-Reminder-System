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
    const { title, notes, datetime, priority } = await req.json();

    if (!title || !notes) {
      return new Response(
        JSON.stringify({ error: 'Title and notes are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (priority !== 'High') {
      return new Response(
        JSON.stringify({ followUpSuggestion: null }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const followUpSuggestion = generateFollowUpSuggestion(title, notes, datetime);

    return new Response(
      JSON.stringify({ followUpSuggestion }),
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

function generateFollowUpSuggestion(title: string, notes: string, datetime?: string): string {
  const cleanedNotes = notes.toLowerCase();
  const cleanedTitle = title.toLowerCase();
  
  const suggestionTemplates: { [key: string]: string[] } = {
    court: [
      'Schedule follow-up meeting with attorney to review outcome',
      'Prepare post-hearing documentation',
      'Check for any required court filings after hearing'
    ],
    legal: [
      'Review legal documents and outcomes',
      'Schedule follow-up with legal team',
      'Document legal proceedings for records'
    ],
    meeting: [
      'Send meeting notes and action items to participants',
      'Schedule follow-up meeting to review progress',
      'Complete action items discussed in meeting'
    ],
    interview: [
      'Send thank you note to interviewer',
      'Follow up on interview status',
      'Prepare for potential second interview'
    ],
    appointment: [
      'Schedule follow-up appointment if needed',
      'Review recommendations or prescriptions',
      'Complete any follow-up tasks from appointment'
    ],
    payment: [
      'Verify payment confirmation',
      'Update budget and financial records',
      'Set reminder for next payment date'
    ],
    deadline: [
      'Review completed work for quality',
      'Confirm submission receipt',
      'Plan next phase or follow-up tasks'
    ],
    presentation: [
      'Gather feedback from presentation',
      'Share presentation materials with attendees',
      'Follow up on questions or action items'
    ],
  };

  for (const [keyword, suggestions] of Object.entries(suggestionTemplates)) {
    if (cleanedNotes.includes(keyword) || cleanedTitle.includes(keyword)) {
      const randomIndex = Math.floor(Math.random() * suggestions.length);
      return suggestions[randomIndex];
    }
  }

  const genericSuggestions = [
    'Review outcome and next steps',
    'Document results and key takeaways',
    'Follow up on any pending items',
    'Share updates with relevant parties',
    'Schedule next milestone or checkpoint'
  ];

  const randomIndex = Math.floor(Math.random() * genericSuggestions.length);
  return genericSuggestions[randomIndex];
}
