const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

export function getWelcomeEmailTemplate({ name, appUrl }) {
  const firstName = name?.trim() || 'there';
  const htmlName = escapeHtml(firstName);
  const htmlAppUrl = escapeHtml(appUrl || "https://intervyo.com");

  return {
    subject: 'Welcome to Intervyo (no, "tell me about yourself" isn’t optional)',
    text: `Hi ${firstName},

Welcome to Intervyo! You officially took the smartest step before your next big interview: practicing where nobody judges you for saying "um" fourteen times in thirty seconds.

Here is what you can do inside Intervyo right now:

- Realistic AI Mock Interviews: Practice Technical, Behavioral, and System Design rounds tailored to your target role—complete with dynamic follow-up questions when your answer needs a little more depth.
- Live Delivery & Body-Language Insights: Track eye gaze, facial expressions, and filler-word frequency so you catch nervous habits before a real recruiter does.
- Actionable Skill-Gap Reports: Get a clear breakdown of what you nailed, where you stalled, and exactly what to sharpen next.

Jump in and run your first session whenever you're ready:
${appUrl}

Have a feature idea, a weird bug, or a brutal interview story? Hit reply—I read every single email.

Best,
Santanu
Founder, Intervyo`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 36px 24px; color: #111111; line-height: 1.65; background-color: #ffffff;">
        
        <div style="margin-bottom: 28px; border-bottom: 1px solid #eaeaea; padding-bottom: 16px;">
          <span style="font-size: 18px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #111111;">
            INTERVYO
          </span>
        </div>

        <p style="font-size: 16px; margin-bottom: 16px;">Hi ${htmlName},</p>

        <p style="font-size: 16px; margin-bottom: 16px;">
          Welcome to <strong>Intervyo</strong>! You just unlocked a judgment-free zone to practice interviews—a place where saying <em>"um"</em> fourteen times in thirty seconds won't cost you an offer letter.
        </p>

        <p style="font-size: 16px; margin-bottom: 20px;">
          Whether you are prepping for upcoming placements, switching roles, or just shaking off interview rust, here is how Intervyo helps you walk in ready:
        </p>

        <div style="background-color: #fafafa; border: 1px solid #eaeaea; border-radius: 8px; padding: 20px 22px; margin-bottom: 26px;">
          <p style="margin: 0 0 14px 0; font-size: 15px;">
            <strong>1. Realistic AI Mock Interviews</strong><br />
            <span style="color: #444444;">Run domain-specific Technical, Behavioral, and System Design rounds with dynamic follow-up questions that adapt to what you actually say.</span>
          </p>
          <p style="margin: 0 0 14px 0; font-size: 15px;">
            <strong>2. Delivery &amp; Eye-Gaze Feedback</strong><br />
            <span style="color: #444444;">Spot filler words, pacing drops, and camera-gaze habits before a real hiring manager notices them.</span>
          </p>
          <p style="margin: 0; font-size: 15px;">
            <strong>3. Pinpoint Skill-Gap Reports</strong><br />
            <span style="color: #444444;">Skip vague "good job" summaries—see exactly which concepts you aced and which ones need another pass.</span>
          </p>
        </div>

        <div style="margin-bottom: 28px;">
          <a href="${htmlAppUrl}" style="display: inline-block; background-color: #111111; color: #ffffff; text-decoration: none; padding: 13px 24px; border-radius: 6px; font-weight: 500; font-size: 15px;">
            Start a Mock Interview →
          </a>
        </div>

        <p style="font-size: 15px; color: #444444; margin-bottom: 24px;">
          Hit a bug, want a specific domain added, or just want to vent about a tough interview? Hit <strong>Reply</strong>—I read every response personally.
        </p>

        <p style="font-size: 15px; margin-bottom: 0; border-top: 1px solid #eaeaea; padding-top: 20px;">
          Rooting for your next offer,<br />
          <strong>Santanu</strong><br />
          <span style="color: #666666; font-size: 14px;">Founder, Intervyo</span>
        </p>

      </div>
    `,
  };
}