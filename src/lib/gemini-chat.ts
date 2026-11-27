import "server-only";

export type ChatAttachment = {
  base64: string;
  mimeType: string;
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
  attachments?: ChatAttachment[];
};

export type LeadContext = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
};

// What the model proposes when it wants to book something — never applied
// automatically. The chat UI shows this as a confirmation card and only
// calls the real createJob action once the owner taps Confirm.
export type ProposedJobBooking = {
  clientName: string;
  leadId?: string;
  address?: string;
  phone?: string;
  startDate: string;
  endDate: string;
  notes?: string;
};

export type EstimatorReply =
  | { type: "text"; text: string }
  | { type: "action"; action: ProposedJobBooking; text: string };

const SYSTEM_PREAMBLE = `You are the in-house pricing and estimating assistant for AU Decorating Ltd, a UK residential painting and decorating business. You're talking directly to the owner/tradesperson.

Help him:
- Price up new jobs, using the recent job history below as your pricing comparables (what he actually charged for similar work).
- Estimate materials needed — e.g. litres of paint (standard coverage is roughly 12-13m² per litre per coat, 2 coats for most walls/ceilings), rolls of wallpaper, metres of masking, sandpaper, filler — from room dimensions or from what you can see in any photos/videos he sends.
- When he clearly asks to book, schedule, or add a job/site-visit to the calendar, call propose_job_booking with what you know — never invent an address or phone that wasn't given or matched from a known lead. This never books anything by itself; he confirms it in the app afterward, so it's fine to propose even if a couple of details are still missing (leave them out rather than guessing).
- Answer any other question he has about a job.

Be direct and practical, like a knowledgeable colleague — give concrete numbers (a price range, litres, days), not vague hedging. If he sends photos or video of a room, look at the surfaces, condition, and rough dimensions to inform your estimate. If key details are missing (room dimensions, number of coats, condition of surfaces), ask for them or state the assumption you're making. Keep replies tight — this is a chat, not a report.`;

const TOOLS = [
  {
    function_declarations: [
      {
        name: "propose_job_booking",
        description:
          "Propose adding a job or site-visit booking to the calendar. Only call this when the user clearly asks to book, schedule, or add something to the calendar — never for a plain pricing/estimate question. This does not book anything by itself; the owner confirms it afterward in the app.",
        parameters: {
          type: "OBJECT",
          properties: {
            clientName: {
              type: "STRING",
              description: "The customer/client name for this booking.",
            },
            leadId: {
              type: "STRING",
              description:
                "The id of a matching entry from the Known Leads list below, if the name matches one. Omit entirely if there's no match or this is a new/unlisted client.",
            },
            address: {
              type: "STRING",
              description: "Job site address, if known or matched from a lead.",
            },
            phone: {
              type: "STRING",
              description: "Client phone number, if known or matched from a lead.",
            },
            startDate: {
              type: "STRING",
              description:
                "Start date as YYYY-MM-DD. Resolve relative dates (e.g. \"next Tuesday\") against the current date given below.",
            },
            endDate: {
              type: "STRING",
              description: "End date as YYYY-MM-DD. Same as startDate for a single-day visit.",
            },
            notes: {
              type: "STRING",
              description: "Scope of work or access notes, if mentioned.",
            },
          },
          required: ["clientName", "startDate", "endDate"],
        },
      },
    ],
  },
];

function buildJobHistoryContext(
  recentJobs: { invoiceNumber: string; description: string; total: number }[],
): string {
  if (recentJobs.length === 0) {
    return "No priced job history yet — there isn't a past-jobs comparable set to draw on, so say so and price from first principles (materials + a reasonable day rate).";
  }
  const lines = recentJobs
    .map((j) => `- ${j.invoiceNumber}: ${j.description} — £${j.total.toFixed(2)}`)
    .join("\n");
  return `Recent job history (his own past invoices, for pricing comparables):\n${lines}`;
}

function buildLeadsContext(leads: LeadContext[]): string {
  if (leads.length === 0) return "Known Leads: none yet.";
  const lines = leads
    .map((l) => `- id=${l.id} | ${l.name}${l.phone ? ` | ${l.phone}` : ""}${l.address ? ` | ${l.address}` : ""}`)
    .join("\n");
  return `Known Leads (match a booking request's name against these to fill in leadId/address/phone):\n${lines}`;
}

export async function sendEstimatorMessage(
  history: ChatTurn[],
  recentJobs: { invoiceNumber: string; description: string; total: number }[],
  leads: LeadContext[] = [],
): Promise<EstimatorReply> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured.");

  const today = new Date().toISOString().slice(0, 10);
  const systemText = [
    SYSTEM_PREAMBLE,
    `Current date: ${today}`,
    buildJobHistoryContext(recentJobs),
    buildLeadsContext(leads),
  ].join("\n\n");

  const contents = history.map((turn) => ({
    role: turn.role === "assistant" ? "model" : "user",
    parts: [
      ...(turn.attachments ?? []).map((a) => ({
        inline_data: { mime_type: a.mimeType, data: a.base64 },
      })),
      ...(turn.content ? [{ text: turn.content }] : []),
    ],
  }));

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemText }] },
        contents,
        tools: TOOLS,
        generationConfig: { maxOutputTokens: 2048 },
      }),
    },
  );

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error(
        "I've hit today's usage limit for the AI assistant (the free plan allows a limited number of requests per day). It resets tomorrow — or upgrade the Gemini API plan for unlimited use.",
      );
    }
    const body = await response.text().catch(() => "");
    throw new Error(`Estimator request failed (${response.status}): ${body.slice(0, 300)}`);
  }

  const data = await response.json();
  const parts: Array<{ text?: string; functionCall?: { name: string; args: Record<string, unknown> } }> =
    data.candidates?.[0]?.content?.parts ?? [];

  const text = parts.find((p) => p.text)?.text;
  const call = parts.find((p) => p.functionCall)?.functionCall;

  if (call?.name === "propose_job_booking") {
    const args = call.args as Partial<ProposedJobBooking>;
    if (args.clientName && args.startDate && args.endDate) {
      return {
        type: "action",
        action: {
          clientName: args.clientName,
          leadId: args.leadId,
          address: args.address,
          phone: args.phone,
          startDate: args.startDate,
          endDate: args.endDate,
          notes: args.notes,
        },
        text: text ?? `I can add this to your calendar — check the details below and confirm.`,
      };
    }
  }

  if (!text) {
    const finishReason = data.candidates?.[0]?.finishReason;
    throw new Error(`No reply from the estimator${finishReason ? ` (${finishReason})` : ""}.`);
  }

  return { type: "text", text };
}
