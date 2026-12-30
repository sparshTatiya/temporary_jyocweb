// The shape of one form question in our JSON form files.
//   { "id": "entry.123456", "question": "Email", "type": "short_answer", "required": true }
//
// "type" must match the Google Form question type:
//   short_answer, paragraph, radio (multiple choice), checkbox, dropdown, date
//   section -> not a question: a heading that starts a new Google Form section/page
//
// Optional keys:
//   options      - choices for radio / checkbox / dropdown (must match Google's text EXACTLY)
//   hasOther     - the Google question has an "Other: ___" choice
//   description  - help text shown under the question (or under a section heading)
//   inputType    - for short answers: "email" | "tel" | "number" (picks the phone keyboard etc.)
//   placeholder  - grey hint text inside the box
//   half         - true = half width on larger screens (e.g. first + last name side by side)
export type FormFieldType = 'short_answer' | 'paragraph' | 'radio' | 'checkbox' | 'dropdown' | 'date' | 'section';

export interface FormField {
  id?: string; // "entry.123456" (sections don't have one)
  question: string;
  type: FormFieldType;
  required?: boolean;
  options?: string[];
  hasOther?: boolean;
  description?: string;
  inputType?: 'text' | 'email' | 'tel' | 'number';
  placeholder?: string;
  half?: boolean;
}

// Everything about one form, as stored in src/data/forms/*.json.
export interface FormDefinition {
  title: string;
  description: string;
  submitLabel: string;
  gform_endpoint_url: string;
  successTitle?: string;
  successText?: string;
  fields: FormField[];
}

// Turns "entry.123" into something safe to use as an HTML id: "entry-123".
export function toDomId(...parts: string[]): string {
  return parts.join('-').replace(/[^a-zA-Z0-9_-]/g, '-');
}
