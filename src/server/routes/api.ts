import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import { generateLayout, todayUTC } from '../../shared/layout';
import type {
  GetLayoutResponse,
  GetSuggestionsResponse,
  SubmitSuggestionResponse,
  StabilizedResponse,
  Suggestion,
  IncrementResponse,
  DecrementResponse,
  InitResponse,
} from '../../shared/api';

type ErrorResponse = { status: 'error'; message: string };

export const api = new Hono();

// ── GET /api/layout ──────────────────────────────────────────────────────────
// Returns today's lab layout (generating and caching it if necessary)
api.get('/layout', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId required' }, 400);
  }

  try {
    const date = todayUTC();
    const cacheKey = `layout:${date}`;

    let layoutJson = await redis.get(cacheKey);
    if (!layoutJson) {
      // Generate and persist layout for today
      const layout = generateLayout(date);
      layoutJson = JSON.stringify(layout);
      // Cache with 26-hour TTL (so it's gone well before next day)
      await redis.set(cacheKey, layoutJson, { expiration: new Date(Date.now() + 26 * 60 * 60 * 1000) });

      // Append to history list
      const historyRaw = await redis.get('layout:history');
      const history: string[] = historyRaw ? (JSON.parse(historyRaw) as string[]) : [];
      if (!history.includes(date)) {
        history.push(date);
        // Keep last 90 days
        const trimmed = history.slice(-90);
        await redis.set('layout:history', JSON.stringify(trimmed));
      }
    }

    const username = await reddit.getCurrentUsername();

    return c.json<GetLayoutResponse>({
      type: 'layout',
      layout: JSON.parse(layoutJson),
      username: username ?? 'anonymous',
      postId,
    });
  } catch (err) {
    console.error('GET /api/layout error:', err);
    return c.json<ErrorResponse>({ status: 'error', message: String(err) }, 500);
  }
});

// ── GET /api/suggestions ─────────────────────────────────────────────────────
// Returns community module suggestions for today (or a specific date)
api.get('/suggestions', async (c) => {
  try {
    const date = c.req.query('date') ?? todayUTC();
    const raw = await redis.get(`suggestions:${date}`);
    const suggestions: Suggestion[] = raw ? (JSON.parse(raw) as Suggestion[]) : [];

    return c.json<GetSuggestionsResponse>({
      type: 'suggestions',
      suggestions: suggestions.sort((a, b) => b.votes - a.votes),
      date,
    });
  } catch (err) {
    console.error('GET /api/suggestions error:', err);
    return c.json<ErrorResponse>({ status: 'error', message: String(err) }, 500);
  }
});

// ── POST /api/suggest ────────────────────────────────────────────────────────
// Submit a new module suggestion (one per user per day)
api.post('/suggest', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId required' }, 400);
  }

  try {
    const body = await c.req.json<{ moduleType: string; description: string }>();
    const username = await reddit.getCurrentUsername();
    if (!username) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Must be logged in' }, 401);
    }

    const date = todayUTC();
    const key = `suggestions:${date}`;
    const raw = await redis.get(key);
    const suggestions: Suggestion[] = raw ? (JSON.parse(raw) as Suggestion[]) : [];

    // One suggestion per user per day
    if (suggestions.some((s) => s.author === username)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Already suggested today' }, 409);
    }

    // Post a Reddit comment on the game post
    const comment = await reddit.submitComment({
      id: `t3_${postId}`,
      text: `💡 **Module Suggestion by u/${username}:** ${body.description} (Type: ${body.moduleType})`,
    });

    const suggestion: Suggestion = {
      id: `${username}-${Date.now()}`,
      author: username,
      commentId: comment.id,
      moduleType: body.moduleType as Suggestion['moduleType'],
      description: body.description,
      votes: 0,
      submittedAt: new Date().toISOString(),
    };

    suggestions.push(suggestion);
    // Suggestions expire after 48 hours
    await redis.set(key, JSON.stringify(suggestions), { expiration: new Date(Date.now() + 48 * 60 * 60 * 1000) });

    return c.json<SubmitSuggestionResponse>({ type: 'suggestion-submitted', suggestion });
  } catch (err) {
    console.error('POST /api/suggest error:', err);
    return c.json<ErrorResponse>({ status: 'error', message: String(err) }, 500);
  }
});

// ── POST /api/stabilized ─────────────────────────────────────────────────────
// Record that a player stabilized the core (for leaderboard / analytics)
api.post('/stabilized', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>({ status: 'error', message: 'postId required' }, 400);
  }

  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const date = todayUTC();

    // Increment global solve count for today
    await redis.incrBy(`solves:${date}`, 1);

    return c.json<StabilizedResponse>({ type: 'stabilized', date, username });
  } catch (err) {
    console.error('POST /api/stabilized error:', err);
    return c.json<ErrorResponse>({ status: 'error', message: String(err) }, 500);
  }
});

// ── Legacy counter routes (kept for template compat) ─────────────────────────
api.get('/init', async (c) => {
  const { postId } = context;
  if (!postId) return c.json<ErrorResponse>({ status: 'error', message: 'postId required' }, 400);
  const [count, username] = await Promise.all([redis.get('count'), reddit.getCurrentUsername()]);
  return c.json<InitResponse>({ type: 'init', postId, count: count ? parseInt(count) : 0, username: username ?? 'anonymous' });
});

api.post('/increment', async (c) => {
  const { postId } = context;
  if (!postId) return c.json<ErrorResponse>({ status: 'error', message: 'postId required' }, 400);
  const count = await redis.incrBy('count', 1);
  return c.json<IncrementResponse>({ count, postId, type: 'increment' });
});

api.post('/decrement', async (c) => {
  const { postId } = context;
  if (!postId) return c.json<ErrorResponse>({ status: 'error', message: 'postId required' }, 400);
  const count = await redis.incrBy('count', -1);
  return c.json<DecrementResponse>({ count, postId, type: 'decrement' });
});
