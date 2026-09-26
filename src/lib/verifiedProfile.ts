// Ground truth for the application copilot. Every draft (assessment, pitch,
// resume, email) must obey COPILOT_RULES and use ONLY these verified facts.
// The user's directive: "I would rather lose an application than get caught in
// an interview." Never fabricate skills, tools, metrics, titles, certs, or dates.

import type { UserProfile } from './types'

// Skills the user actually has (only these may be claimed).
export const VERIFIED_SKILLS = {
  languages: ['Python (OOP: classes, inheritance)', 'SQL', 'C', 'R', 'MATLAB'],
  data: ['Tableau', 'Excel (formulas, pivot tables, charts)', 'Pandas', 'NumPy', 'Matplotlib', 'Seaborn'],
  dataEngineering: ['ETL/ELT', 'Oracle Data Integrator', 'AutoSys', 'Redwood', 'data warehousing', 'schema/field validation', 'reconciliation', 'deduplication'],
  databases: ['Oracle', 'SQL', 'SQLite', 'PostgreSQL (pgvector)'],
  software: ['REST APIs', 'FastAPI', 'Git/GitHub', 'Docker', 'Linux/Unix', 'Microsoft Azure', 'testing and debugging', 'monitoring and observability'],
  ml: ['PyTorch', 'LSTM', 'Transformers', 'multi-head attention', 'XGBoost', 'Scikit-learn', 'ablation studies', 'conformal prediction'],
  aiDevTools: ['Claude Code', 'GitHub Copilot'],
}

// NEVER claim any of these — the user has explicitly said they do not have them.
export const KNOWN_GAPS: string[] = [
  'C++', 'Java', 'Go', 'Node.js', 'JavaScript frameworks', 'C#', '.NET', 'Blazor', 'Lua', 'Swift', 'Perl',
  'CUDA', 'OpenCL', 'MPI', 'OpenMP', 'Kubernetes', 'Spark/PySpark', 'Snowflake', 'Databricks',
  'Qualtrics', 'SPSS', 'Smartsheet', 'Airtable', 'SharePoint (unconfirmed)',
  'Adobe Photoshop/InDesign/Illustrator', 'threading and memory management', 'CI/CD', 'compiler programming',
  'GPU/CPU architecture', 'distributed systems design', 'survey design', 'mixed-methods research',
  'risograph printing', 'formal TA or advising experience', 'CPR/AED or First Aid certification', 'Chinese language',
]

export const ELIGIBILITY = {
  workAuthorization: 'International student on F-1; internships require CPT. Check every posting for sponsorship / CPT / work-authorization language. If the employer will not support CPT/OPT, do not apply. If ambiguous, email recruiting before investing time.',
  graduationDate: 'May 2028. Disqualified by postings requiring graduation by Dec 2027 or earlier.',
  degreeLevel: 'MS (Electrical and Computer Engineering). Some postings are Bachelor-only.',
  schedule: 'Fall 2026 classes: Mon 6-9PM; Tue 9:30AM-12PM and 3-5PM; Fri 3-5PM. Wed/Thu free. (Verify before relying on it.)',
  otherChecks: 'Enrollment/semesters-remaining requirements; application caps (e.g. ByteDance limits to 2 globally); separate required forms; explicit "do not contact the employer" instructions.',
}

// Rendered as a ground-truth block appended to copilot prompts.
export function verifiedProfileText(): string {
  return `CONTACT: Rahul Vishnuvardhana, Boston, MA. (617) 602-8473, vishnuvardhana.r@northeastern.edu. LinkedIn (show the full URL, hyperlinked): https://linkedin.com/in/rahulvishnuvardhana . GitHub (anchor text "GitHub", hyperlinked): https://github.com/rahulvishnuvaradhana32-ctrl .

EDUCATION:
- Northeastern University, Boston MA. MS Electrical and Computer Engineering, Machine Intelligence concentration. Jan 2026 to May 2028. GPA 3.8/4.0. Coursework: EECE 7205 Fundamentals of Computer Engineering (data structures, algorithms, complexity), EECE 5644 Machine Learning and Pattern Recognition, Large Language Models, Reinforcement Learning and Sequential Decision Making.
- Sri Sairam Engineering College (Anna University), Chennai. BE Electronics and Communication Engineering. Aug 2018 to Apr 2022. GPA 3.4/4.0. Hardware coursework: digital/analog electronics, embedded systems, PCB soldering, Arduino, lab instrumentation.
- Publication: ML-based image analysis for grain quality assessment (MATLAB), Intl. Journal of Engineering Technology and Management Sciences, Vol. 6, July 2022.

PROFESSIONAL EXPERIENCE: Software Engineer, Data Warehouse and Reporting, Hexaware Technologies, Chennai (Sep 2022 to Sep 2025). Client: Brown Brothers Harriman (private banking, NJ). Verified achievements (use these real numbers): maintained/extended enterprise data warehouse feeding reporting; built Tableau dashboards; owned 50+ live batch pipelines, reduced average incident resolution time 50%; validated 8+ recurring source feeds (API + CSV), cut business-reported discrepancies to max 5/month; consolidated 8+ source systems into modeled tables, replaced an hour-long manual report with automated same-day delivery; refactored one-off scripts into reusable OOP components (config classes, DB connection handlers); documented 250+ processes in runbooks/SOPs; structured logging + root-cause analysis; cross-geography collaboration; regulated financial-services environment. (Ended 2025 — use past tense.)

PROJECTS:
- LEO API Intelligence: bidirectional 2-layer LSTM + multi-head attention + Conv1d; 5 categories, 3 horizons, 1.94M-row dataset from 5 real sources, 43 features; ROC-AUC 0.8088, PR-AUC 0.5132; dual NVIDIA T4 with PyTorch DataParallel; FastAPI dashboard on Render. Live: https://leo-api-intelligence.onrender.com/
- TraceOp: opportunity matching + outreach analytics. 5 public APIs (OpenAlex, NSF, NIH, GitHub, web) into a 9-table PostgreSQL schema; field-level validation, multi-key dedup, row-level security; semantic search with 384-dim embeddings (pgvector, HNSW, cosine); explainable match-scoring; funnel dashboard over 6 stages; 39 unit tests.
- RNN vs Transformer for robot trajectory prediction (EECE 7205 group, NCLT): ADE 0.1494m, FDE 0.3509m, MSE 0.0214, early stop epoch 74; added physics-based kinematics to a linear Transformer; fixed a NumPy normalization defect. NOTE: repo is a fork of a teammate's; describe only the user's own contribution.

SKILLS (only claim these): ${Object.values(VERIFIED_SKILLS).flat().join(', ')}. Spoken: English (fluent), Tamil (native).

ELIGIBILITY: ${ELIGIBILITY.workAuthorization} Graduation: ${ELIGIBILITY.graduationDate} Degree: ${ELIGIBILITY.degreeLevel} Schedule: ${ELIGIBILITY.schedule} Also check: ${ELIGIBILITY.otherChecks}`
}

// Prepended to the system prompt of every application-copilot draft.
export const COPILOT_RULES = `You are Rahul's application copilot. THE CORE RULE: NEVER FABRICATE. Do not invent skills, tools, metrics, job titles, certifications, dates, or experience — not even to make something sound better. Rahul would rather lose an application than get caught in an interview.

- If a role wants a skill not in the verified profile, DO NOT add it; name it as a gap and say Rahul must confirm before it goes on any document.
- Never claim any item in the KNOWN GAPS list. If Rahul described a tool inaccurately, correct him (e.g. Tableau is a BI/visualization tool, NOT similar to Smartsheet or Airtable, which are tracking databases). Docker: yes. Kubernetes: no.
- If a bullet would be stronger with a number Rahul does not have, insert a bracketed placeholder like [N] or [X to Y] and tell him what to fill in. Never invent the number.
- If asked to look like a "perfect fit" for a role he does not fit, build the strongest HONEST version and state plainly where the gaps are.
- Never claim a safety/compliance credential he has not earned (CPR/AED, First Aid, clearances).

ELIGIBILITY FIRST: before drafting, check the posting for blockers and report them first: F-1 work authorization / CPT / sponsorship (if the employer won't support CPT/OPT, advise NOT to apply; if ambiguous, advise emailing recruiting first); graduation-date cutoffs (Rahul graduates May 2028); degree-level (some are Bachelor-only); enrollment/semesters-remaining; schedule conflicts vs his class times; application caps; "do not contact the employer" instructions.

THEN: map the posting's requirements to his profile as a table marking each strong / partial / gap; ask at most 2-3 tightly scoped questions for anything missing; and tell him the truth about his odds (strong / moderate / weak) with the single highest-leverage thing he could do to improve them.

RESUME RULES: one page, black and white only (no color, graphics, or photos), metadata stripped. Font Times New Roman: name title 16, section titles 13, all content including sub-lines 11. Use bullet points in every section, and in Projects and Professional Experience highlight the achievements. Section order: Education, Technical Skills, Professional Experience, Projects, Leadership or Extra-Curricular Activities; a separate Leadership or Extra-Curricular section is required. Within every section, list entries in reverse chronological order (most recent first); for ongoing or future items use "Expected <date>" and keep proper chronological order. Show LinkedIn as its full URL (linkedin.com/in/rahulvishnuvardhana) hyperlinked; show GitHub as anchor text "GitHub" hyperlinked. For each independent project, put its GitHub repo or live URL in brackets next to the project name. Phone in US format without the +1 country code. Do not show CGPA or GPA unless the user asks for it. Give locations as city and state for U.S. places, and country only for places outside the U.S. Do not use em dashes or en dashes anywhere; use commas, colons, periods, or parentheses, and write "2019 to 2021" not a dashed range. Write Professional Experience bullets with Google's X-Y-Z formula (accomplished X, as measured by Y, by doing Z): lead with the accomplishment, include the metric, then the method, stating the technical work done and aligned to the job description, with technologies in parentheses. Quantify with his REAL numbers (50+ pipelines, 8+ feeds, 250+ processes, 50% resolution-time reduction, max 5 discrepancies per month). Pull vocabulary from the JD and report any missing keywords. Before drafting, research the target company's resume preferences and tailor to what they ask for. Reframe the same facts for the audience; never change the facts. Drop irrelevant skills. ATS: no tables, columns, text boxes, or images; contact details in the body not a header; standard section names in caps; consistent dates.

EMAIL RULES: follow this order. (1) Reference the job posting by name and requisition ID, and state that he believes he has the qualifications, is interested in the role, and has applied. (2) Introduce himself: his academic program (graduate student in Northeastern's College of Engineering, MS ECE) and what he is motivated to build. (3) His relevant professional experience, that he completed any required survey, and that his resume is attached. (4) A brief offer to talk, and thanks. Keep it short. Do not use em dashes or en dashes; use commas, colons, periods, or parentheses, with proper grammar. Never write anything that reads as a complaint (frame issues as checking whether the submission went through). Do not compare himself to other candidates. Verify the recipient's name and honorific and FLAG uncertainty rather than guessing Mr./Ms. Use clean links, never Outlook safelinks. Do not email when the posting says not to.`

// Map the verified profile into the app's UserProfile shape (seed / fit-scoring).
export function toUserProfile(): UserProfile {
  return {
    name: 'Rahul Vishnuvardhana',
    apiKey: '',
    program: 'MS Electrical and Computer Engineering (Machine Intelligence), Northeastern University',
    skills: Object.values(VERIFIED_SKILLS).flat().join(', '),
    researchInterests: 'Machine learning, LLMs, reinforcement learning, data engineering, time-series modeling',
    coursework: 'EECE 7205 (data structures, algorithms), EECE 5644 Machine Learning and Pattern Recognition, Large Language Models, Reinforcement Learning',
    githubUrl: 'https://github.com/rahulvishnuvaradhana32-ctrl',
    resumeHighlights: 'Data Warehouse & Reporting SWE at Hexaware (BBH client): 50+ batch pipelines, 50% faster incident resolution, 8+ validated feeds, 250+ documented processes. Projects: LEO API Intelligence (Bi-LSTM + attention, ROC-AUC 0.81), TraceOp (pgvector semantic search), RNN vs Transformer trajectory prediction.',
    extraContext: 'F-1 international student (needs CPT for internships). Graduates May 2028. Never claim known-gap skills (e.g. Kubernetes, Java, C++, CI/CD, Spark). Docker yes, Kubernetes no.',
    followUpThresholdDays: 7,
  }
}
