## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Project notes (JYOC)

- Stack: Astro + Tailwind v4, static output. Brand tokens are in `src/styles/global.css` (`@theme`).
- All copy and content lives in `src/data/*.json`. Components must not hard-code copy.
- Events are one JSON file each in `src/content/events/` (file name = slug). Board members live in `src/data/board.json`, where list order is display order. Both are validated by `src/content.config.ts`.
- CMS: Sveltia CMS at `/admin` (`src/pages/admin/index.astro`, pinned version with an SRI hash). Its config is in `public/admin/config.yml`. Every JSON field must appear in both config.yml and content.config.ts. Event sign-up forms are built at build time from `google_form_url` (`src/lib/googleFormSchema.ts`, `src/lib/eventForms.ts`). A form that can't be read logs `[JYOC forms] ⚠` and shows an "unavailable" message instead of failing the build.
- Mobile-first is required: no horizontal scroll, and touch targets must be at least 44px. Check every screen at 375px width.
- Google Stitch exports are loose wireframes. Port them to Tailwind; don't copy them pixel for pixel.
- Forms POST to Google Forms `formResponse` endpoints with `mode: 'no-cors'`. No iframes.
- Contact form: send email with a consistent subject prefix and Reply-To set to the sender. Not a Google Form.
