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

    const suggestedTitle = generateTitleFromNotes(notes, datetime);

    return new Response(
      JSON.stringify({ suggestedTitle }),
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

function generateTitleFromNotes(notes: string, datetime?: string): string {
  const cleanedNotes = notes.trim().toLowerCase();
  
  const keywords = {
    meeting: ['meeting', 'call', 'conference', 'discussion', 'sync'],
    appointment: ['appointment', 'doctor', 'dentist', 'checkup', 'visit'],
    deadline: ['deadline', 'due', 'submit', 'complete', 'finish'],
    event: ['event', 'party', 'celebration', 'ceremony'],
    payment: ['payment', 'bill', 'invoice', 'pay'],
    court: ['court', 'hearing', 'legal', 'lawyer', 'attorney'],
    interview: ['interview', 'job', 'hiring', 'recruitment'],
    presentation: ['presentation', 'present', 'demo', 'showcase'],
    review: ['review', 'feedback', 'evaluation', 'assessment'],
    training: ['training', 'workshop', 'seminar', 'class', 'course'],
  };

  for (const [category, terms] of Object.entries(keywords)) {
    for (const term of terms) {
      if (cleanedNotes.includes(term)) {
        const firstSentence = notes.split(/[.!?\n]/)[0].trim();
        const words = firstSentence.split(/\s+/).slice(0, 5).join(' ');
        return words.charAt(0).toUpperCase() + words.slice(1);
      }
    }
  }

  const firstSentence = notes.split(/[.!?\n]/)[0].trim();
  const words = firstSentence.split(/\s+/).slice(0, 4);
  const title = words.join(' ');
  return title.charAt(0).toUpperCase() + title.slice(1);
}
