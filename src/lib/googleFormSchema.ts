// Reads a public Google Form and turns its questions into our form format (see src/lib/forms.ts),
// so event sign-up forms build themselves from just a Google Form link.
//
// Runs ONLY at build time (on your computer or on Cloudflare), never in a visitor's browser.
// The browser couldn't do this anyway: Google blocks other websites from reading its pages.
//
// How: every public Google Form page contains its full question list as data, in a script
// variable called FB_PUBLIC_LOAD_DATA_. We read that instead of the visible page.
// This isn't an official Google API. If Google ever changes the format, the build log will show
// a warning and the event shows "Registration isn't available yet" until this file is updated.
import type { FormField } from './forms';

export interface GoogleFormSchema {
  fields: FormField[];
  endpoint: string; // ".../formResponse" address that answers are sent to
  title: string;
}

// Google's internal question type numbers.
const TYPE = {
  SHORT_ANSWER: 0,
  PARAGRAPH: 1,
  MULTIPLE_CHOICE: 2,
  DROPDOWN: 3,
  CHECKBOXES: 4,
  LINEAR_SCALE: 5,
  TEXT_BLOCK: 6, // a title + description with no question
  GRID: 7,
  SECTION: 8, // starts a new page
  DATE: 9,
  TIME: 10,
  IMAGE: 11,
  VIDEO: 12,
  FILE_UPLOAD: 13,
} as const;

// Remember results during one build, so each form is downloaded only once.
const cache = new Map<string, Promise<GoogleFormSchema>>();

export function getGoogleFormSchema(url: string): Promise<GoogleFormSchema> {
  if (!cache.has(url)) cache.set(url, fetchSchema(url));
  return cache.get(url)!;
}

async function fetchSchema(url: string): Promise<GoogleFormSchema> {
  // 1. Accept the normal share link (".../viewform"), a forms.gle short link, or a /formResponse link.
  if (/\/forms\/d\/(?!e\/)[^/]+\/edit/.test(url)) {
    throw new Error('this is the form EDITOR link. Use the link from the Google Form "Send" button instead.');
  }
  const viewUrl = url.replace(/\/formResponse.*$/, '/viewform').replace(/\?.*$/, '');

  // 2. Download the public form page (give up after 15 seconds).
  const response = await fetch(viewUrl, { redirect: 'follow', signal: AbortSignal.timeout(15000) });
  if (response.url.includes('accounts.google.com')) {
    throw new Error('the form requires sign-in. In the Google Form settings, turn off "Restrict to users in…" and "Limit to 1 response".');
  }
  if (!response.ok) throw new Error(`Google returned an error (HTTP ${response.status}). Is the link correct?`);
  const html = await response.text();

  // 3. Pull out the question data.
  const match = html.match(/FB_PUBLIC_LOAD_DATA_\s*=\s*([\s\S]*?);\s*<\/script>/);
  if (!match) throw new Error('no questions found. The form may be closed ("Not accepting responses") or not public.');
  const data = JSON.parse(match[1]);
  const form = data[1];
  const formPath: string = data[14]; // "e/1FAIpQ..." (the form's public id)
  const endpoint = `https://docs.google.com/forms/d/${formPath}/formResponse`;

  // 4. Convert each item into our format.
  const fields: FormField[] = [];
  const problems: string[] = [];

  // A form that collects respondents' emails (set to "Responder input") has an extra email box.
  if (html.includes('name="emailAddress"')) {
    fields.push({ id: 'emailAddress', question: 'Email', type: 'short_answer', required: true, inputType: 'email' });
  }

  for (const item of form[1] ?? []) {
    const [, title, description, type, questions] = item;
    const help: string | undefined = description || undefined;

    if (type === TYPE.SECTION) {
      fields.push({ question: title || 'Next section', type: 'section', description: help });
      continue;
    }
    if (type === TYPE.TEXT_BLOCK || type === TYPE.IMAGE || type === TYPE.VIDEO) continue; // nothing to answer

    const q = questions?.[0];
    if (!q) continue;
    const id = `entry.${q[0]}`;
    const required = Boolean(q[2]);
    const rawOptions: unknown[][] = q[1] ?? [];
    const options = rawOptions.map((o) => String(o[0] ?? '')).filter((label) => label !== '');
    const hasOther = rawOptions.some((o) => o[4] === 1);
    const base = { id, question: title, required, description: help };

    switch (type) {
      case TYPE.SHORT_ANSWER: {
        const t = String(title).toLowerCase();
        const inputType = t.includes('email') || t.includes('e-mail') ? 'email' : t.includes('phone') ? 'tel' : undefined;
        fields.push({ ...base, type: 'short_answer', inputType });
        break;
      }
      case TYPE.PARAGRAPH:
        fields.push({ ...base, type: 'paragraph' });
        break;
      case TYPE.MULTIPLE_CHOICE:
        fields.push({ ...base, type: 'radio', options, hasOther });
        break;
      case TYPE.CHECKBOXES:
        fields.push({ ...base, type: 'checkbox', options, hasOther });
        break;
      case TYPE.DROPDOWN:
        fields.push({ ...base, type: 'dropdown', options });
        break;
      case TYPE.DATE: {
        const [includesTime, includesYear] = q[7] ?? [0, 1];
        if (includesTime || !includesYear) problems.push(`"${title}" (date questions with a time or without a year)`);
        else fields.push({ ...base, type: 'date' });
        break;
      }
      default: {
        // Linear scale, grid, time, file upload: not supported on the website yet.
        problems.push(`"${title}" (unsupported question type)`);
      }
    }
  }

  // An unsupported question we skip is fine if it's optional, but Google would reject every
  // submission missing a REQUIRED one, so in that case the form can't be used.
  const requiredProblems = problems.filter((p) =>
    (form[1] ?? []).some((item: any) => p.startsWith(`"${item[1]}"`) && item[4]?.[0]?.[2]),
  );
  if (requiredProblems.length) {
    throw new Error(`it has required questions the website can't show yet: ${requiredProblems.join(', ')}.`);
  }
  if (problems.length) console.warn(`[JYOC forms] Skipping optional questions in "${form[8]}": ${problems.join(', ')}`);
  if (!fields.some((f) => f.type !== 'section')) throw new Error('the form has no questions.');

  return { fields, endpoint, title: form[8] ?? '' };
}
