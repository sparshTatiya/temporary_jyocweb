// Sends a form's answers to a Google Form, so responses land in the same Google Form / Sheet
// the board already uses. Runs in the visitor's browser.
//
// How Google Forms accepts answers:
//   POST https://docs.google.com/forms/d/e/{FORM_ID}/formResponse
//   body (URL-encoded), one "entry.NNN=answer" pair per question, plus these special cases:
//   - Checkbox question:  the entry id repeats once per ticked option
//                         entry.333=Service&entry.333=Social
//   - "Other: ___":       entry.444=__other_option__&entry.444.other_option_response=<typed text>
//   - Date question:      split into three parts
//                         entry.555_year=2010&entry.555_month=5&entry.555_day=14
//   - Multi-section form: pageHistory=0,1,2 (tells Google the visitor "went through" every section;
//                         without it, answers from later sections are thrown away)
//
// Why mode: 'no-cors':
//   Google doesn't allow other websites to read its reply. With 'no-cors' the browser still SENDS
//   the request, but hands us an empty ("opaque") response. So we can only detect network failures,
//   not whether Google accepted the answers. That's why the page validates strictly before sending.

export function buildGoogleFormBody(form: HTMLFormElement): URLSearchParams {
  const body = new URLSearchParams();

  for (const element of Array.from(form.elements)) {
    const input = element as HTMLInputElement;
    // Skip buttons, unnamed elements, disabled "Other" boxes, and anything that isn't a Google question
    // (questions are "entry.NNN"; "emailAddress" is Google's own email box on forms that collect emails).
    const isGoogleField = input.name.startsWith('entry.') || input.name === 'emailAddress';
    if (!input.name || input.disabled || !isGoogleField) continue;
    // Radios and checkboxes only count when ticked.
    if ((input.type === 'radio' || input.type === 'checkbox') && !input.checked) continue;

    const value = input.value.trim();
    if (!value) continue; // unanswered optional question

    if (input.type === 'date') {
      // "2010-05-14" -> entry.X_year=2010, entry.X_month=5, entry.X_day=14
      const [year, month, day] = value.split('-');
      body.append(`${input.name}_year`, year);
      body.append(`${input.name}_month`, String(Number(month)));
      body.append(`${input.name}_day`, String(Number(day)));
    } else {
      body.append(input.name, value);
    }
  }

  // Multi-section forms: list every page index so Google keeps all the answers.
  const pages = Number(form.dataset.pages ?? '1');
  if (pages > 1) body.append('pageHistory', Array.from({ length: pages }, (_, i) => i).join(','));

  return body;
}

// Sends the answers. Resolves if the request went out; throws if it couldn't (offline, blocked, no URL).
export async function submitToGoogleForm(endpoint: string, body: URLSearchParams): Promise<void> {
  if (!endpoint || !endpoint.includes('/formResponse')) {
    throw new Error('This form has no Google Form endpoint set (gform_endpoint_url).');
  }
  await fetch(endpoint, {
    method: 'POST',
    mode: 'no-cors',
    body, // URLSearchParams -> sent as application/x-www-form-urlencoded automatically
  });
}
