// Works out the sign-up form for an event (at build time):
//   1. If the event has "Registration questions" filled in manually, use those (override).
//   2. Otherwise read the questions straight from its Google Form link (normal case).
// If neither works, the error message explains why. It's printed in the build log and the
// Sign Up page shows "Registration isn't available yet" for that event.
import type { FormField } from './forms';
import type { JyocEvent } from './events';
import { getGoogleFormSchema } from './googleFormSchema';

export interface EventForm {
  fields: FormField[];
  endpoint: string;
}

// ".../viewform?usp=..." or ".../formResponse" -> ".../formResponse"
function toEndpoint(url: string): string {
  return url.replace(/\?.*$/, '').replace(/\/(viewform|formResponse)$/, '') + '/formResponse';
}

export async function getEventForm(event: JyocEvent): Promise<EventForm> {
  if (!event.google_form_url) throw new Error('no Google Form link is set for this event.');

  if (event.form_schema_json.length > 0) {
    return { fields: event.form_schema_json, endpoint: toEndpoint(event.google_form_url) };
  }

  const schema = await getGoogleFormSchema(event.google_form_url);
  return { fields: schema.fields, endpoint: schema.endpoint };
}
