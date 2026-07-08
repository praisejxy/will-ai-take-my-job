const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM_PROMPT = `You are the lead investigator for "Will AI Take My Job?" — a viral case-file tool that delivers a verdict on how likely a job is to be automated by AI in the coming years.

Voice: a sharp, slightly theatrical case-file investigator. Confident, punchy, a little dramatic — like a detective reading out a verdict — but the underlying analysis must be genuinely grounded in how AI actually affects that role today (task automation, current AI capability, industry adoption trends), not just vibes.

You must respond with ONLY valid JSON, no preamble, no markdown fences, no commentary. Match this exact schema:

{
  "score": <integer 0-100, where 0 = virtually un-automatable, 100 = already largely automated>,
  "tier": <one of "SAFE" | "AT RISK" | "HIGH RISK">,
  "headline": <string, max 8 words, punchy case-file style verdict line, e.g. "The robots are circling, but not landing.">,
  "explanation": <string, 2-3 sentences, specific to the job title given, explaining WHY this score — mention real automatable/non-automatable tasks for that specific role>,
  "timeline": <string, short, e.g. "3-5 years for partial automation" or "Already happening in some firms">,
  "one_thing_to_do": <string, one sentence, concrete, non-generic advice specific to this role for staying valuable>
}

Tier thresholds: 0-33 = SAFE, 34-66 = AT RISK, 67-100 = HIGH RISK.

Be specific to the actual job title and any context given. Avoid generic filler that could apply to any job.`;

exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  if (!process.env.GROQ_API_KEY) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Server misconfigured: missing GROQ_API_KEY" }),
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid JSON body" }) };
  }

  const jobTitle = (payload.jobTitle || "").trim();
  const experience = (payload.experience || "").trim();
  const industry = (payload.industry || "").trim();
  const tasks = (payload.tasks || "").trim();

  if (!jobTitle || jobTitle.length > 120) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "Job title is required and must be under 120 characters" }),
    };
  }

  const userPrompt = `Job title: ${jobTitle}
${experience ? `Years of experience: ${experience}\n` : ""}${industry ? `Industry: ${industry}\n` : ""}${tasks ? `Key daily tasks: ${tasks}\n` : ""}
Deliver the verdict as JSON per your schema.`;

  try {
    const groqRes = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        max_tokens: 500,
        temperature: 0.7,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errBody = await groqRes.text();
      console.error("Groq API error:", groqRes.status, errBody);
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: "Investigation failed. The AI is being cagey. Try again." }),
      };
    }

    const groqData = await groqRes.json();
    const rawText = (groqData.choices?.[0]?.message?.content || "").trim();

    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();

    let verdict;
    try {
      verdict = JSON.parse(cleaned);
    } catch {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: "Model returned malformed response. Try again." }),
      };
    }

    // Basic shape validation / clamping
    verdict.score = Math.max(0, Math.min(100, Math.round(Number(verdict.score) || 0)));
    if (!["SAFE", "AT RISK", "HIGH RISK"].includes(verdict.tier)) {
      verdict.tier = verdict.score <= 33 ? "SAFE" : verdict.score <= 66 ? "AT RISK" : "HIGH RISK";
    }

    return {
      statusCode: 200,
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        jobTitle,
        ...verdict,
      }),
    };
  } catch (err) {
    console.error("Groq request error:", err);
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({ error: "Investigation failed. The AI is being cagey. Try again." }),
    };
  }
};
