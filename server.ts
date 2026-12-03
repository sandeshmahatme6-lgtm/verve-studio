import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process .env .PORT)  ||3000;

const ALLOWED_LANGUAGES = ['English', 'Hindi', 'Telugu', 'Marathi'] as const;
const ALLOWED_FORMATS = ['Short Story', 'YouTube Script', 'Reels / Shorts Script'] as const;

type AllowedLanguage = (typeof ALLOWED_LANGUAGES)[number];
type AllowedFormat = (typeof ALLOWED_FORMATS)[number];

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(language: AllowedLanguage, tone: string, format: AllowedFormat): string {
  const scriptGuidance =
    language === 'Hindi'
      ? 'Write the entire output naturally in Hindi using Devanagari script (हिन्दी).'
      : language === 'Marathi'
        ? 'Write the entire output naturally in Marathi using Devanagari script (मराठी).'
        : language === 'Telugu'
          ? 'Write the entire output naturally in Telugu using Telugu script (తెలుగు).'
          : 'Write the entire output in vivid, natural English.';

  const formatGuidance =
    format === 'Reels / Shorts Script'
      ? `Format as a punchy 45-60 second vertical video script (Instagram Reels / YouTube Shorts). Include:
- A compelling Title
- [0-3s HOOK] (scroll-stopping opening line + visual direction)
- [BODY] (fast-paced spoken voiceover lines with concise [Visual] cues)
- [CTA / OUTRO] (memorable closing line + call to action)
Keep sentences tight, rhythmic, and ready to read aloud on camera.`
      : format === 'YouTube Script'
        ? `Format as an engaging 3-5 minute YouTube video script. Include:
- A clickable Video Title
- [HOOK] (first 15 seconds to retain viewers)
- [INTRO] (brief setup of the premise)
- [MAIN STORY / CHAPTERS] (clear narrative beats with subtle [B-Roll / Visual] cues)
- [OUTRO] (satisfying takeaway and subtle subscribe prompt)
Make the spoken narration flow effortlessly and conversationally.`
        : `Format as an engaging, complete short story (around 350-550 words). Include:
- A memorable Story Title
- Vivid opening scene, rising tension, an emotional or surprising turning point, and a resonant ending.
Use rich sensory details and natural dialogue where appropriate.`;

  return `You are an acclaimed multilingual creator-studio writer and story director.
${scriptGuidance}
Tone: ${tone}. Maintain this tone consistently from the first line to the last.
${formatGuidance}
Do not include meta commentary, disclaimers, or preamble—output only the finished title and ${format.toLowerCase()}.`;
}

function extractReadableError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);

  if (raw === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 500,
      message: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key was rejected. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached for Gemini API. Please wait a moment or check your billing quota.',
    };
  }
  return {
    status: 500,
    message: raw || 'Failed to generate content with Gemini API.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/story/generate', async (req: Request, res: Response) => {
    const { topic, language, tone, format } = req.body ?? {};

    if (typeof topic !== 'string' || topic.trim().length < 2) {
      res.status(400).json({ error: 'Please enter a topic or story idea (at least 2 characters).' });
      return;
    }

    const safeLanguage: AllowedLanguage = ALLOWED_LANGUAGES.includes(language) ? language : 'English';
    const safeFormat: AllowedFormat = ALLOWED_FORMATS.includes(format) ? format : 'YouTube Script';
    const safeTone = typeof tone === 'string' && tone.trim().length > 0 ? tone.trim().slice(0, 60) : 'Cinematic';

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const parsed = extractReadableError(err);
      res.status(parsed.status).json({ error: parsed.message });
      return;
    }

    try {
      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents: `Topic / Idea: ${topic.trim().slice(0, 1200)}`,
        config: {
          systemInstruction: buildSystemInstruction(safeLanguage, safeTone, safeFormat),
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const parsed = extractReadableError(err);
      if (!res.headersSent) {
        res.status(parsed.status).json({ error: parsed.message });
      } else {
        res.write(`data: ${JSON.stringify({ error: parsed.message })}\n\n`);
        res.end();
      }
    }
  });

  app.get('/api/image/download', async (req: Request, res: Response) => {
    const rawUrl = req.query.url;
    const rawFilename = req.query.filename;

    if (typeof rawUrl !== 'string' || !rawUrl) {
      res.status(400).json({ error: 'Missing image URL.' });
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }

    if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'image.pollinations.ai') {
      res.status(403).json({ error: 'Only Pollinations image URLs can be downloaded through this endpoint.' });
      return;
    }

    try {
      const upstream = await fetch(parsedUrl.toString());
      if (!upstream.ok) {
        res.status(upstream.status).json({ error: 'Upstream image service returned an error.' });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const safeName =
        typeof rawFilename === 'string' && rawFilename.trim()
          ? rawFilename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80)
          : 'verve-studio-image.jpg';

      const arrayBuffer = await upstream.arrayBuffer();
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      res.send(Buffer.from(arrayBuffer));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to download image.';
      res.status(502).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Verve Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
