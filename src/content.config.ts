// Content collections: the rules ("schema") every event and board member must follow.
//
// Why this matters for the CMS: if an edit ever produces something invalid (missing title,
// broken date, wrong field type), `npm run build` stops with a clear error instead of building
// a broken site. On Cloudflare, a failed build means the previous working version stays live.
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

// The CMS may save a blank optional field as "" or null. Treat both as "not set".
const blankToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(blankToUndefined, schema.optional());

// One sign-up question (same format as src/data/forms/*.json, see src/lib/forms.ts).
const formField = z.object({
  id: optional(z.string()),
  question: z.string().min(1),
  type: z.enum(['short_answer', 'paragraph', 'radio', 'checkbox', 'dropdown', 'date', 'section']),
  required: optional(z.boolean()),
  options: optional(z.array(z.string())),
  hasOther: optional(z.boolean()),
  description: optional(z.string()),
  inputType: optional(z.enum(['text', 'email', 'tel', 'number'])),
  placeholder: optional(z.string()),
  half: optional(z.boolean()),
});

// Events: one JSON file per event in src/content/events/. The file name becomes the event's
// "slug", used in links like /signup#events/<slug>.
const events = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/events' }),
  schema: z.object({
    title: z.string().min(1),
    event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'event_date must look like 2026-12-06'), // required
    start_time: optional(z.string().regex(/^\d{2}:\d{2}$/, 'start_time must look like 14:00')), // Eastern time
    location: z.string().min(1),
    thumbnail: optional(z.string()).default(''),
    summary: z.string().min(1),
    is_buddy_event: optional(z.boolean()).default(false),
    is_active_registration: optional(z.boolean()).default(false),
    // The Google Form's normal share link (".../viewform"). Questions are read from it automatically.
    google_form_url: optional(z.string().url()).default(''),
    // Optional manual override of the questions (normally left empty).
    form_schema_json: optional(z.array(formField)).default([]),
  }),
});

// Board members: a single list in src/data/board.json. List order = display order.
const board = defineCollection({
  loader: file('src/data/board.json', {
    // Give each member an id from their position ("01", "02", ...) so the order is kept.
    parser: (text) => (JSON.parse(text) as object[]).map((m, i) => ({ id: String(i + 1).padStart(2, '0'), ...m })),
  }),
  schema: z.object({
    full_name: z.string().min(1),
    role: z.string().min(1),
    profile_photo: optional(z.string()).default(''),
    bio: optional(z.string()).default(''),
  }),
});

export const collections = { events, board };
