// Shared Tailwind classes for form fields, so every input on the site looks the same.

// Text inputs, textareas, and selects.
// text-base on phones (16px) stops iPhones from zooming in when a field is tapped.
export const fieldClass =
  'w-full rounded-lg bg-surface-subtle border border-border-light px-4 text-base sm:text-sm text-slate-900 ' +
  'placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-navy-brand focus:ring-1 focus:ring-navy-brand transition-colors';

// The label above each field.
export const labelClass = 'block text-sm font-medium text-navy-brand mb-1.5';

// Help text under a label (e.g. "Format: (123)-456-7890").
export const descriptionClass = 'block -mt-1 mb-2 text-xs text-text-muted leading-relaxed';
