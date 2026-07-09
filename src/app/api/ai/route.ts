import Anthropic from '@anthropic-ai/sdk'
import type { AIMode, Contact, UserProfile } from '@/lib/types'

interface RequestBody {
  mode: AIMode
  contact?: Contact
  task?: string
  dayNumber?: number
  profile: UserProfile
}

function buildPrompt(body: RequestBody): { system: string; user: string } {
  const { mode, contact, task, dayNumber, profile } = body
  const studentName = profile.name || 'the student'

  if (mode === 'research') {
    if (!contact) throw new Error('contact required for research mode')
    return {
      system:
        'You are a research analyst helping a grad student prepare for academic outreach. Provide well-structured, actionable intelligence about a professor. Use markdown bold (**text**) for section headers. Be specific and practical.',
      user: `Research Professor ${contact.name || '(unknown name)'} from the ${contact.dept || 'unknown'} department at Northeastern University who works on "${contact.area || 'unknown area'}".

Provide a structured brief covering:

**1. Research Focus**
What they likely work on, why it matters, key methods/tools they use.

**2. Recent Work**
Likely publication themes, datasets, or systems in the past 1–2 years based on their area.

**3. Lab Environment**
Typical size, culture, and what working in this lab might look like.

**4. How ${studentName} Can Contribute**
Student skills: ${profile.skills || 'not specified'}
Research interests: ${profile.researchInterests || 'not specified'}
Identify 2–3 specific, concrete ways this student could add value to this lab.

**5. Talking Points for an Email**
3–4 specific things to mention — references to their work, shared interests, or timely hooks.

**6. Creating Impact**
What does success look like in 6–12 months? What would make this professor glad they hired this student?

Base your answer on knowledge of typical researchers in "${contact.area}" at top engineering schools. Be concrete, not generic.`,
    }
  }

  if (mode === 'pitch') {
    if (!contact) throw new Error('contact required for pitch mode')
    const papers = (contact.recentPapers ?? [])
      .map(p => `- "${p.title}"${p.year ? ` (${p.year})` : ''}${p.url ? ` — ${p.url}` : ''}`)
      .join('\n') || 'None listed'
    return {
      system:
        'You are a research-fit strategist. You connect a specific student to a specific professor\'s actual published work with precision — never generic filler. If the papers list is thin, be honest about what you can and cannot ground a claim in.',
      user: `Build a specific pitch angle for ${studentName} to use when reaching out to Professor ${contact.name || '(name)'} (${contact.dept || 'unknown'} dept) at Northeastern University, who works on "${contact.area || 'unknown area'}".

Professor's research summary:
${contact.researchSummary || 'Not available'}

Professor's recent published work / lab projects:
${papers}

Student background:
- Program: ${profile.program || 'Graduate student'}
- Skills: ${profile.skills || 'not specified'}
- Research interests: ${profile.researchInterests || 'not specified'}
- Relevant coursework: ${profile.coursework || 'not specified'}
- GitHub: ${profile.githubUrl || 'not provided'}
- Key highlights: ${profile.resumeHighlights || 'not provided'}
- Extra context: ${profile.extraContext || 'none'}

Write a tight, specific "Pitch Angle" (120-180 words) that:
- Names ONE specific paper/project from the list above (with its URL if given) and states precisely how it connects to the student's actual skills or projects — not a vague overlap, a concrete technical connection
- Names ONE specific thing the student has built or studied that is directly relevant
- Suggests one concrete way the student could contribute to that specific line of work
- If recent papers are missing, ground the pitch in the research summary instead and say so plainly rather than inventing a paper
- Plain prose, no headers, no bullet points — this gets pasted directly into an email or notes field`,
    }
  }

  if (mode === 'email') {
    if (!contact) throw new Error('contact required for email mode')
    return {
      system:
        'You are an expert at writing academic outreach emails that actually get responses. Write emails that feel genuine, specific, and human — not templated.',
      user: `Write a personalized outreach email from ${studentName} to Professor ${contact.name || '(name)'} in the ${contact.dept || 'unknown'} department at Northeastern University.

The professor works on: ${contact.area || 'unknown area'}

Student background:
- Program: ${profile.program || 'Graduate student'}
- Skills: ${profile.skills || 'not specified'}
- Research interests: ${profile.researchInterests || 'not specified'}
- Relevant coursework: ${profile.coursework || 'not specified'}
- GitHub: ${profile.githubUrl || 'not provided'}
- Key highlights: ${profile.resumeHighlights || 'not provided'}
- Extra context: ${profile.extraContext || 'none'}

Requirements:
- Maximum 150 words — every word must earn its place
- Reference ONE specific aspect of the professor's work in "${contact.area}"
- Mention ONE concrete skill or project that's directly relevant
- Ask for a specific, low-commitment action (15-min chat, or to be considered for TA/RA)
- Sound like a real person, not a template
- Do NOT start with "I hope this email finds you well" or similar filler
- End with a clear, easy call to action

Write only the email body — no subject line, no "Dear", no signature.`,
    }
  }

  if (mode === 'coach') {
    return {
      system:
        "You are a career coach who helps grad students execute their TA/RA search with precision. You give direct, practical advice — no fluff. Think like a consultant who has 30 minutes with this student.",
      user: `Help ${studentName} (${profile.program || 'grad student'} at Northeastern) complete today's task.

Day ${dayNumber ?? '?'} of 30. Today's task:
"${task || 'No task specified'}"

Provide:

**Step-by-Step Approach**
Exact steps to complete this task today, in order.

**Time Estimate**
How long each step takes (realistically).

**Pro Tips**
2–3 things most students miss or do poorly on this specific task.

**Resources**
Exact URLs, tools, or places to look (specific to Northeastern where relevant).

**Done When**
How to know this task is completed well, not just checked off.

**Watch Out For**
The top 1–2 mistakes to avoid.

Be direct and specific. Skip the motivational language.`,
    }
  }

  if (mode === 'interview') {
    if (!contact) throw new Error('contact required for interview mode')
    return {
      system:
        'You are a coach helping a grad student prepare for a meeting with a professor about a TA/RA opportunity. Give tactical, realistic prep — not platitudes.',
      user: `Prepare ${studentName} for a meeting with Professor ${contact.name || '(name)'} (${contact.dept || 'unknown'} dept) at Northeastern who works on "${contact.area || 'unknown area'}".

Student background:
- Program: ${profile.program || 'Graduate student'}
- Skills: ${profile.skills || 'not specified'}
- Research interests: ${profile.researchInterests || 'not specified'}
- Key experience: ${profile.resumeHighlights || 'not specified'}
- Extra context: ${profile.extraContext || 'none'}

Provide:

**Opening Statement**
A 2–3 sentence intro the student can say in the first 60 seconds.

**Likely Questions from the Professor**
6 questions they'll probably ask, with suggested answers using this student's actual background.

**Questions to Ask**
5 thoughtful questions that show genuine interest in this specific research area.

**Red Flags to Avoid**
3–4 common mistakes students make in these meetings.

**Closing Move**
Exactly what to say at the end to maximize the chance of a positive outcome.`,
    }
  }

  if (mode === 'resume') {
    return {
      system:
        "You are a career strategist who helps grad students position their resumes for academic research roles. You give concrete, specific edits — not general advice.",
      user: `Help ${studentName} tailor their resume for ${contact ? `Professor ${contact.name || '(name)'}'s research group in "${contact.area || 'unknown area'}" (${contact.dept || 'unknown'} dept)` : 'academic research positions'} at Northeastern.

Current resume highlights:
${profile.resumeHighlights || 'Not provided — give general guidance for a research-focused resume'}

Skills: ${profile.skills || 'not specified'}
Research interests: ${profile.researchInterests || 'not specified'}
Program: ${profile.program || 'not specified'}

Provide:

**Lead With These**
Top 3 things to put first for this specific research context.

**Reframe These**
Existing experience to reframe with research-friendly language (with before/after examples).

**Add If You Have It**
What to add that would make this resume stronger for this specific opportunity.

**Keywords to Include**
Terms this professor likely looks for, based on their research area.

**One-Line Profile Statement**
A tailored summary for the top of the resume.

**What to Drop**
What's irrelevant or actively hurts the application.`,
    }
  }

  throw new Error(`Unknown mode: ${mode}`)
}

export async function POST(request: Request) {
  let body: RequestBody
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Use key from user profile, fall back to server env var
  const apiKey = body.profile?.apiKey?.trim() || process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'No API key found. Add your Anthropic API key in the Profile section.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    )
  }

  const anthropic = new Anthropic({ apiKey })

  let prompt: { system: string; user: string }
  try {
    prompt = buildPrompt(body)
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const encoder = new TextEncoder()

  const readable = new ReadableStream({
    async start(controller) {
      try {
        // Pitch generation is grounded in real scraped data and needs the highest-accuracy model
        const model = body.mode === 'pitch' ? 'claude-opus-4-8' : 'claude-sonnet-4-6'
        const stream = anthropic.messages.stream({
          model,
          max_tokens: 1500,
          system: prompt.system,
          messages: [{ role: 'user', content: prompt.user }],
        })

        for await (const event of stream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            controller.enqueue(encoder.encode(event.delta.text))
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'AI request failed'
        controller.enqueue(encoder.encode(`\n\n[Error: ${msg}]`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
