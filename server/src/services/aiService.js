import { GoogleGenAI } from '@google/genai';
import { config } from '../config/env.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableError = (error) => {
  const status = Number(
    error?.status ?? error?.statusCode ?? error?.response?.status
  );
  const code = String(error?.code ?? '').toUpperCase();
  const message = String(error?.message ?? '');

  if (
    code === 'RESOURCE_EXHAUSTED' ||
    /RESOURCE_EXHAUSTED|quota exceeded/i.test(message) ||
    /API_KEY_INVALID|API key not valid/i.test(message)
  ) {
    return false;
  }

  return (
    [500, 502, 503, 504].includes(status) ||
    ['UNAVAILABLE', 'INTERNAL'].includes(code) ||
    /\b(500|502|503|504)\b|high demand|temporarily unavailable|overloaded/i.test(
      message
    )
  );
};

const extractTextFromInteraction = (interaction) => {
  if (!interaction) return '';
  if (typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  if (Array.isArray(interaction.outputs)) {
    const textParts = interaction.outputs
      .filter((o) => o?.type === 'text' && typeof o?.text === 'string')
      .map((o) => o.text);
    if (textParts.length > 0) return textParts.join('\n').trim();
  }
  if (Array.isArray(interaction.steps)) {
    for (let i = interaction.steps.length - 1; i >= 0; i--) {
      const step = interaction.steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        const texts = step.content
          .filter((c) => c?.type === 'text' && typeof c?.text === 'string')
          .map((c) => c.text);
        if (texts.length > 0) return texts.join('\n').trim();
      }
    }
  }
  return '';
};

export const generateEventDescription = async ({
  title,
  category,
  eventType = '',
  targetAudience = 'College students and faculty',
  eventDate,
  venue,
  organizer = '',
  speakers = '',
  objectives = '',
  keyActivities = '',
  registrationInfo = '',
  tone = 'Professional & Engaging',
}) => {
  if (!config.GEMINI_API_KEY || config.GEMINI_API_KEY.trim() === '') {
    const error = new Error(
      'Gemini API key is not configured. Please set GEMINI_API_KEY in your server/.env file. You can obtain a free API key at https://aistudio.google.com/app/apikey.'
    );
    error.code = 'AI_KEY_MISSING';
    error.statusCode = 503;
    throw error;
  }

  const formattedDate = eventDate
    ? new Date(eventDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'To be announced';

  const detailsLines = [
    `- Event Name: ${title.trim()}`,
    `- Category: ${category}`,
    eventType ? `- Event Type / Format: ${eventType.trim()}` : null,
    `- Date: ${formattedDate}`,
    `- Venue: ${venue ? venue.trim() : 'Campus Auditorium'}`,
    organizer ? `- Organizer: ${organizer.trim()}` : null,
    speakers ? `- Speakers / Guests: ${speakers.trim()}` : null,
    `- Target Audience: ${targetAudience.trim()}`,
    objectives ? `- Objectives: ${objectives.trim()}` : null,
    keyActivities ? `- Activities & Highlights: ${keyActivities.trim()}` : null,
    registrationInfo ? `- Registration Information: ${registrationInfo.trim()}` : null,
    `- Preferred Tone: ${tone}`,
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `You are a college event coordinator writing the official event page description for students and faculty.
Write a clear, natural, specific, and well-structured event description based strictly on the details below.

Event Details:
${detailsLines}

Structure & Writing Guidelines:
1. Engaging Opening: Start with a concise, compelling 2-sentence introduction tailored to "${title.trim()}".
2. About the Event: Clearly explain what the event is about, its purpose, and why it matters for the target audience.
3. Activities & Highlights: Use a short bulleted list of the specific sessions, activities, or highlights mentioned above (do not invent unrelated prizes or fake speakers).
4. What Participants Will Gain: Briefly list concrete skills, insights, or experiences attendees will take away.
5. Who Should Attend & Logistics: State who should attend, along with the date, venue, and registration details.
6. Closing Statement: End with a professional closing sentence encouraging eligible students to register.

Style Rules:
- Use clean Markdown headings (e.g. ### Heading) and readable bullet points.
- Sound like a real college organizer, not an ad agency.
- Avoid generic filler phrases ("unforgettable journey", "don't miss out", "buckle up"), excessive exclamation marks, and emojis.
- Do not wrap the response in markdown code fences.`;

  try {
    const aiClient = new GoogleGenAI({
      apiKey: config.GEMINI_API_KEY.trim(),
    });

    const candidateModels = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
    let lastError = null;
    let generatedText = '';

    for (const modelName of candidateModels) {
      const maxRetries = 2;
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const interaction = await aiClient.interactions.create({
            model: modelName,
            input: prompt,
            store: false,
          });

          generatedText = extractTextFromInteraction(interaction);
          if (generatedText) break;
          throw new Error('AI provider returned an empty response.');
        } catch (apiError) {
          lastError = apiError;
          if (!isRetryableError(apiError) || attempt === maxRetries) {
            break;
          }
          const delay = 1500 * Math.pow(2, attempt);
          await sleep(delay);
        }
      }
      if (generatedText) break;
      if (lastError && !isRetryableError(lastError)) {
        const msg = String(lastError.message || '');
        if (!/NOT_FOUND|UNAVAILABLE|503|high demand/i.test(msg)) {
          throw lastError;
        }
      }
    }

    if (!generatedText) {
      throw lastError || new Error('AI provider returned an empty response. Please try again.');
    }

    return generatedText;
  } catch (error) {
    console.error('[AI Service] Gemini API call failed:', error.message);

    if (
      error.message?.includes('API_KEY_INVALID') ||
      error.message?.includes('API key not valid')
    ) {
      const err = new Error(
        'The configured Gemini API key is invalid or expired. Please check GEMINI_API_KEY in server/.env.'
      );
      err.statusCode = 401;
      throw err;
    }

    if (
      error.code === 'RESOURCE_EXHAUSTED' ||
      error.message?.includes('RESOURCE_EXHAUSTED') ||
      error.message?.toLowerCase().includes('quota')
    ) {
      const err = new Error(
        'Gemini API rate limit or quota exceeded. Please wait a moment and try again, or write the description manually.'
      );
      err.statusCode = 429;
      throw err;
    }

    if (isRetryableError(error)) {
      const err = new Error(
        'Gemini AI is temporarily unavailable due to high demand. You can retry in a moment or write the description manually.'
      );
      err.statusCode = 503;
      throw err;
    }

    const err = new Error(
      `Failed to generate event description: ${error.message || 'Unknown provider error'}`
    );
    err.statusCode = 502;
    throw err;
  }
};
