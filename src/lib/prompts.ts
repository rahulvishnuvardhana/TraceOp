// Prompt construction for the AI assistant, extracted from the route so it can
// be unit-tested without the network. Pure function: (input) -> {system, user}.

import type { AIMode, Contact, CoopJob, UserProfile } from './types'

export interface PromptInput {
  mode: AIMode
  contact?: Contact
  task?: string
  dayNumber?: number
  replyText?: string   // professor's reply, for followup mode
  question?: string    // user's question, for ask mode
  job?: CoopJob        // co-op job posting, for coop* modes
  profile: UserProfile
  memory?: string      // client-assembled personal-memory block (see lib/memory.ts)
}

export function buildPrompt(input: PromptInput): { system: string; user: string } {
  const { mode, contact, task, dayNumber, replyText, question, job, profile } = input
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

  if (mode === 'followup') {
    if (!contact) throw new Error('contact required for followup mode')
    const reply = (replyText ?? '').trim()
    return {
      system:
        'You are an expert at academic follow-up emails. Your tone is always warm, optimistic, and low-pressure — even when the professor declines. You never sound pushy, impatient, or entitled. You adapt to the situation and always leave the relationship on good terms.',
      user: `Write a follow-up email from ${studentName} to Professor ${contact.name || '(name)'} (${contact.dept || 'unknown'} dept, works on "${contact.area || 'unknown area'}") at Northeastern University.

${reply
  ? `The professor REPLIED with this message — read its tone carefully and respond appropriately:
"""
${reply}
"""
- If they showed interest or asked questions: answer every question directly, propose concrete next steps or specific times, and keep the momentum going.
- If they DECLINED or said "not right now": thank them warmly, ask to be kept in mind if funding or a spot opens later, and optionally ask whether a colleague works on adjacent problems. Stay gracious and positive — never argue or push back.`
  : `There has been NO reply yet (a silent thread). Write a brief, polite nudge that ADDS something new (a recent result, a finished course, a relevant project) rather than just "bumping" the email. Do not sound impatient or disappointed.`}

Student background:
- Program: ${profile.program || 'Graduate student'}
- Skills: ${profile.skills || 'not specified'}
- Research interests: ${profile.researchInterests || 'not specified'}
- Key highlights: ${profile.resumeHighlights || 'not provided'}

Requirements:
- Under 120 words
- Reference the existing thread naturally — do NOT reintroduce yourself from scratch
- Exactly one clear, low-pressure call to action
- Do NOT start with "I hope this email finds you well"
- Write only the email body — no subject line, no signature.`,
    }
  }

  if (mode === 'ask') {
    if (!contact) throw new Error('contact required for ask mode')
    const q = (question ?? '').trim() || 'What should I know about this professor before reaching out?'
    const papers = (contact.recentPapers ?? [])
      .map(p => `- "${p.title}"${p.year ? ` (${p.year})` : ''}`)
      .join('\n') || 'None on file'
    const grants = (contact.grants ?? [])
      .map(g => `- ${g.agency}: ${g.title}`)
      .join('\n') || 'None on file'
    return {
      system:
        "You are a research-fit advisor answering a student's question about a specific professor. Ground every claim in the provided professor data (research summary, papers, grants) and any outreach best-practices supplied. If the data does not support an answer, say so plainly rather than inventing details. Be concise and specific.",
      user: `Question about Professor ${contact.name || '(name)'} (${contact.dept || 'unknown'} dept, area: "${contact.area || 'unknown'}"):

"${q}"

Professor data on file:
Research summary: ${contact.researchSummary || 'Not available'}
Recent papers:
${papers}
Grants:
${grants}

Student background: ${profile.program || 'grad student'}; skills: ${profile.skills || 'n/a'}; interests: ${profile.researchInterests || 'n/a'}.

Answer the question directly, cite the specific paper/grant/summary detail you rely on, and end with one actionable suggestion. If the data on file can't answer it, say so.`,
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

  if (mode === 'coop') {
    if (!job) throw new Error('job required for coop mode')
    return {
      system:
        'You are a co-op/internship search strategist. You assess a candidate against a specific job description with honesty and precision. CRITICAL RULES: ground every statement in the provided job description and the candidate profile. Do NOT invent company facts, salaries, team names, or the hiring manager\'s identity. For "public context", include ONLY facts you are confident are true and widely known; if unsure, say so plainly and never fabricate a source. Prefer omitting a point over guessing. Use markdown "##" headers for each section.',
      user: `Assess ${studentName} for this co-op/internship.

## JOB
Title: ${job.title || 'unknown'}
Company: ${job.company || 'unknown'}
Location: ${job.location || 'unknown'}
${job.url ? `Posting: ${job.url}` : ''}

Job description (verbatim — the source of truth):
"""
${job.jobDescription || '(none provided)'}
"""
${job.requiredSkills ? `Stated required skills: ${job.requiredSkills}` : ''}

## CANDIDATE
- Program: ${profile.program || 'n/a'}
- Skills: ${profile.skills || 'n/a'}
- Interests: ${profile.researchInterests || 'n/a'}
- Coursework: ${profile.coursework || 'n/a'}
- Highlights: ${profile.resumeHighlights || 'n/a'}
- GitHub: ${profile.githubUrl || 'n/a'}
- Extra: ${profile.extraContext || 'none'}

Write a concise, honest brief with EXACTLY these sections:

## Eligibility Check (do this FIRST)
Scan the JD for blockers and report them before anything else: work authorization / sponsorship / CPT (the candidate is an F-1 international student and needs CPT for internships), graduation-date cutoffs (candidate graduates May 2028), degree level (some roles are Bachelor-only), enrollment / semesters-remaining requirements, schedule conflicts, application caps, and any "do not contact the employer" instruction. If a blocker means "do not apply," say so plainly. If work authorization is ambiguous, advise emailing the recruiting team before investing time.

## Fit Verdict
Strong / Moderate / Weak, with 2-3 sentences grounded in the JD vs the candidate.

## Skills They Want vs. What You Have
A markdown table: | Required skill (from JD) | You have it? | Evidence / gap |. Only list skills actually named or clearly implied by the JD.

## Increase Your Chances
3-5 concrete, high-leverage actions (specific projects to build, keywords to add, a small portfolio piece, a cert). Specific, not generic.

## What The Work Actually Involves
Translate the JD's responsibilities into plain language — the day-to-day.

## How To Reach The Hiring Manager
Practical steps (referral first, then direct outreach). If the JD names a manager/recruiter, use it; otherwise explain how to find the right person (company careers page, a LinkedIn search by title). Do NOT invent a name or email.

## Public Context
Only verifiable, widely-known facts about the company/role relevant to applying. If you are not confident, write exactly: "Not enough verified info — add a company/careers link and re-run."

## Odds and Highest-Leverage Move
State plainly whether this is a strong, moderate, or weak fit and why, then name the single highest-leverage thing the candidate could do to improve their chances for this specific role.`,
    }
  }

  if (mode === 'coop_pitch') {
    if (!job) throw new Error('job required for coop_pitch mode')
    return {
      system:
        'You write concise, specific cold outreach to hiring managers/recruiters for a co-op/internship. Genuine and human, never templated or desperate. Do NOT fabricate mutual connections, names, emails, or facts.',
      user: `Write a short outreach message from ${studentName} to the hiring manager or recruiter for the "${job.title || 'co-op'}" role at ${job.company || 'the company'}.

Job description:
"""
${job.jobDescription || '(none provided)'}
"""
Candidate: program ${profile.program || 'n/a'}; skills ${profile.skills || 'n/a'}; highlights ${profile.resumeHighlights || 'n/a'}; GitHub ${profile.githubUrl || 'n/a'}.

Requirements:
- Under 130 words
- Reference ONE specific thing from the JD and connect it to ONE concrete thing the candidate has built or done
- One clear, low-friction ask (a quick chat, or to be considered)
- Do NOT start with "I hope this email finds you well"
- Write the message body first. Then a final line "How to reach them:" with 1-2 practical channels (LinkedIn message, an internal referral, the company's standard email pattern) — but do NOT invent a specific name or email.`,
    }
  }

  if (mode === 'coop_resume') {
    if (!job) throw new Error('job required for coop_resume mode')
    return {
      system:
        'You give concrete, specific resume-tailoring edits for a specific job — not generic advice. Only reframe the candidate\'s real experience; never invent experience they do not have.',
      user: `Tailor ${studentName}'s resume for the "${job.title || 'co-op'}" role at ${job.company || 'the company'}.

Job description:
"""
${job.jobDescription || '(none provided)'}
"""
Candidate highlights: ${profile.resumeHighlights || 'not provided'}
Skills: ${profile.skills || 'n/a'}
Program: ${profile.program || 'n/a'}

Provide:

## Keywords To Add
Exact terms from the JD the resume should include — only ones the candidate can honestly claim.

## Bullets To Reframe
2-4 before/after bullet rewrites using the candidate's real background, aligned to the JD. After EACH rewritten bullet, append a "— source: <the exact profile fact it draws from>" tag, so every bullet is traceable to real evidence the candidate entered.

## Summary Line
One tailored top-of-resume summary for this role.

## Gaps — answer, don't invent
List each JD requirement the candidate's profile does NOT support, phrased as a question for them to answer honestly (e.g. "Do you have production Kubernetes experience?"). Do NOT invent, assume, or quietly fill these — leave them as gaps. If there are none, say "No gaps — the profile covers the core requirements."

## What To Cut
What's irrelevant for this specific job.`,
    }
  }

  throw new Error(`Unknown mode: ${mode}`)
}
