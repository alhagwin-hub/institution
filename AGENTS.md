
- Live lectures use Agora RTC for audio/screen media (token from the agora-token edge function) and a Supabase Realtime channel for chat, attendee presence and trainer controls — keeps chat/presence independent of the media vendor.
- Live room media must self-heal (retry join, full rejoin on DISCONNECTED, mic recreate, replay audio on visibility/device change) — students must never need to leave and rejoin to recover sound or connection.
- Live lectures open external Jitsi rooms; reuse the saved active room with conditional activation and rotate it only after explicit end to avoid splitting attendees on reconnect. Zoom and Agora are legacy; public Jitsi host authentication cannot be granted through URL configuration.
- Reuse MathTextarea for mathematical question and multiple-choice option editing so the stored notation and student rendering stay consistent.
- Use mathRuns to isolate complete expressions including Latin variables and superscripts left-to-right, preventing preview order from differing from the stored equation.
- Store matrices as inline plain-text tokens through mathMatrix helpers and render them in MathText so existing question and answer storage requires no schema changes.
- Keep automatic quiz marks in owner-only quiz_grading_drafts; publish final marks into quiz_submissions only through the authorized approve_quiz_result RPC, using needs_review as the approval boundary.
- Grade open quiz answers through the authenticated grade-quiz function using server-loaded submissions and references; save only drafts, and retain unavailable-media answers for trainer review rather than inventing marks.
- Section-assignment candidate lists use the authorized get_student_candidates RPC and shared sectionCandidates search helpers; this keeps visitor eligibility, role exclusions, and Arabic name matching consistent across admin and trainer views.
