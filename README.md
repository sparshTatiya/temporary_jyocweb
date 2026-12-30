# JYOC Website

The website for the Jain Youth of the Capital. It will be served at `jyoc.jsmw.org`.

Built with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com). The output is plain static HTML.

## Run it locally

```sh
npm install      # first time only
npm run dev      # start the dev server at http://localhost:4321
npm run build    # build the production site into dist/
```

## Where things live

```
src/
├── pages/        One file per URL. about.astro serves /about
├── layouts/      BaseLayout.astro: the <head>, header and footer shared by every page
├── components/   Reusable pieces (Header, Footer, cards, form inputs…)
├── data/         ALL text and content, kept as JSON. Edit these files to change what the site says.
│   ├── site.json     name, email, social links, nav menu
│   ├── copy.json     page text (headlines, paragraphs)
│   ├── events.json   events archive and active registrations
│   ├── board.json    board members
│   └── forms/        Google Form field mappings
└── styles/
    └── global.css    brand colors and fonts (Tailwind theme)
public/
└── images/       Photos. Files here are served as-is: public/images/x.jpg → /images/x.jpg
```

## How an .astro file works

```astro
---
// Code between the --- fences runs at build time (like a server template).
import events from '../data/events.json';
---
<!-- Below the fences is ordinary HTML. {curly braces} insert values. -->
<ul>
  {events.map((e) => <li>{e.title}</li>)}
</ul>
```
