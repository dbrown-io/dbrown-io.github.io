# dbrown-io.github.io

Personal site for David Brown: local jobs, experience, projects and a photo
gallery. Static: no build step, no framework. Plain HTML, one `styles.css`, a
few small scripts, and a `3d/` folder of modules. GitHub Pages serves `main`.

## Layout

- `index.html`, `about.html`, `experience.html`, `services.html`,
  `photography.html`, `404.html`. The bar at the top is the same in each.
- Bump the `?v=N` query on every page when any file changes, pictures and `3d/`
  included. It is also the version of `sw.js`'s store: without a bump, anyone
  who has been before keeps the old file.
- `services.html` has the only booking form. Everything else links to
  `services.html#book`. `?job=<key>` picks the job, where the key is an
  option's `data-job`. Keep a ticket's key and its option's in step.

| File | Does |
|---|---|
| `bar.js` | the glass bar: a dark skin and a light one, each softly masked to what is behind it |
| `site.js` | arrivals on scroll, the bend in the glass, colour coming into photos, the job cards, the pause button, the emojis |
| `pages.js` | moving between pages without a reload, and the sliding highlight in the bar |
| `sw.js` | keeps the site on the device: pages from the network first, files from the store first |
| `contact.js` | the booking form |
| `desk.js`, `gallery.js` | Photography only: the pile of prints, the full-size viewer |
| `3d/home.js` | loads only the 3D a page needs |
| `3d/hero.js` | the objects on the home page and the cursor that shows they can be pressed |
| `3d/jobs.js` | the objects themselves, and their true colours (`bloom`) |
| `3d/tiles.js` | the same objects acting out their job on Services and Experience |
| `3d/homelab.js` | the homelab stand on Home and Experience, turnable |
| `3d/still.html` | makes the still pictures of the objects; not linked |
| `3d/three.js` | three.js, cut down to what is used. MIT, licence beside it |

The page must be complete without any of it: JS off, no WebGL, reduced motion
and data saver all get plain words, pictures and links.

## The look

Black, white and glass, with one true colour per picture. A photo keeps the
colour of its subject (the red jumper, Leila's coat, the tail of the plane) and
everything else in it is grey. The colours are slightly muted. An object in the
3D scenes is grey until it is pointed at. Not everything needs a splash: David
asked for calm. The Photography gallery is the exception and is in full colour.

- `images/gallery/` is what Photography shows: `-print` is the 3:4 print, the
  other is full size. The skies in the city ones are calmed from the originals.
- `images/bw/` is grey, `images/pop/` has the one colour, `images/` holds the
  colour originals. Keep originals.
- `images/share/` is what a shared link shows, one 1200 by 630 card a page. 3D printing is
  left off them until the printer arrives. A new picture needs a new file name, since apps
  keep the old one.
- Photos sit whole in a frame with rounded corners. No fading to black.
- Never show a photo much larger than it is. It has to look sharp on a wide
  desktop, a laptop, an 8 inch tablet and an iPhone 11, the smallest size.
- System font first, Inter (served from `fonts/`) elsewhere.

A phone on its side is `(min-width: 600px) and (max-height: 500px)`: one bar at the
top, words beside the photo, nothing taller than the screen, and the objects on Home
at the two ends (`ends` in `3d/hero.js`). Its rules are the last in `styles.css`.

## Motion

Three curves on `:root`: `--e-spring`, `--e-bounce`, `--e-out`. Say what a
movement shows before adding it. Animate transforms, opacity or `clip-path`.
Cover it in the reduced-motion block. Never take or drop focus.

The bar's highlight has no bounce on purpose. It is a second, inverted copy of
the bar seen through a pill whose two edges are separate, critically damped
springs. It can also be dragged along.

`pages.js` loads the open page in full first, animations too, then Home, the
other pages one at a time, and last the full-size photos. Data saver gets none
of that. It keeps visited pages as they were left. It sends `page:show` (with `fresh`) and `page:ready` on
`document`; a script that sets up something on a page listens for those.

What goes under the bars is blurred by two strips the browser pins, `body::before`
and `::after`. They have no tint: one had to change from black to white, and David
saw it every time. Safari on an iPhone draws nothing pinned behind the clock or the
address bar, only the page, so there two long strips in the page (`.haze`, moved by
`site.js`) cover the ends. They can be a few frames late, so they stay tucked under
the pinned ones. The space behind the clock takes the colour of `html` and `body`
together, so `body` is clear, `main` holds the page's own colour, and `site.js`
turns `html` white (`.pale`) over a white part of a page.

The line under the headline on Home goes round the dog owners. Each links to the
whole review on Services by its `id`. Keep the bits short and word for word.
`3d/hero.js` has a field round it that the objects slide off.

Home comes apart as it is scrolled. The hero is pinned while its words and objects
fly out (`3d/hero.js`), the six job cards burst from behind David (`jobs()` in
`site.js`), each object jumps into its own card, and the cards travel down into
the row, which is where they really are. A phone has no ring: they go straight to
the grid. Scrolling back up undoes it. The words are never crossed.

Cards that sit together wait as a pile and bounce out (`bundle()` in `site.js`),
on every page. A long group is split into piles that fit on a screen, and a card
with nothing to overlap never piles. The wall on Experience does it each time the
page is opened. A card a link leads to must be in its place before the page
scrolls, or it lands beside it.
Safari gives a photo no room until it has loaded, so never keep a height or a place
measured once: `box()` works it out each time, and late photos measure again.

The cursor on Home goes in rounds, every object once in a random order. It clicks
or double clicks each and picks three up. A real press sends it away for a second.

Everything stops when the tab is hidden or another window is being used (`.away`, set
by `site.js`; `asleep()` in `3d/studio.js`) and carries on from there. Anything new
that moves by itself has to obey it.

One pause button, bottom right, stops everything that moves by itself. The first time
the site is opened it swells into a bubble that says "Pause animation" and shrinks
back after ten seconds: once a visit, never over the line from a dog owner.

The filming set-up on the video essay card is `filming` in `3d/jobs.js`. Its phone
turns to keep the mouse in frame, wherever it is on the page.

Experience opens with a wall of everything, each linking to its own part. Add to
the wall when something is added below it.

A tile's `data-toy` can name several objects, and shows them in turn.

On a phone four objects are on screen at a time and the other three take turns.

## Speed

Nothing heavy may land in a scroll. On Home the card pictures and the stand are
set up while the page is idle (`rest()` in `3d/home.js`), and `pages.js` waits
until things are calm to fetch other pages. Data saver and reduced motion get no
3D at all, not even the files. Big photos are AVIF in a `<picture>` with WebP
behind, so a rule for `> img` needs a `> picture > img` too.

Everything 3D shares one frame rate (`beat` and `due()` in `3d/studio.js`): 30 a second
at first, 60 once the screen keeps time, within 3 seconds on a computer and 10 on a
phone. A device that cannot hold 60 stays at an even 30.

## The booking form

The formspree endpoint is the form's own `action`, which is also the fallback
with JS off. If it is ever empty the form says so instead of pretending.

- Formspree needs a field named exactly `email`. Do not rename it.
- Spam is caught by the `_gotcha` honeypot. Leave reCAPTCHA off in the
  formspree dashboard: it fails an AJAX submit silently.
- No `novalidate`: the browser enforces the required fields.

## Private

The repo is public, so this covers every branch, not just the live site.

- "Near Richmond, UK" is as exact as a location gets. No address, road, radius
  or map, and never a school's name.
- No email address or phone number anywhere. The form and Instagram are the two
  ways to reach him.
- Strip all EXIF before the first commit. Phone photos carry GPS.
- The crest on the jumper in his portrait stays cropped out.

## Licence

All rights reserved, see `LICENSE`. three.js, Inter and the coxing photo keep
their own. `robots.txt` turns away AI crawlers. The footer has the copyright
line on every page; move the years on together.
`images/emoji/` is Fluent Emoji by Microsoft, MIT, licence beside it. Apple devices
show their own instead. Do not copy Apple's or WhatsApp's.

## Content that must stay real

Prices, grades, view counts and testimonials are real or absent.

- The homelab is a plan. Only the stand is designed. Change the wording on Home,
  About and Experience when it is built.
- The 3D printer arrives in late January 2027. Until then the service says so.
- No published rates: every ticket says "Quote first".
- Replies are promised within two days. If that stops being true, change
  Services, Home, Experience and the success message in `contact.js` together.
- Work experience is from July 2027, any kind. It is said at the top and bottom of
  Experience and in the last card on About, and nowhere on Home: David asked for
  that. Never give the exact term dates: they point to a school.
- The video essay "won a school prize". Do not name the prize or the scheme: the
  name points to a school.
- Bonnie's review is a joke by the owner, and the card has to say so.
- Owners' quotes are word for word and used with their permission. The dog's
  name only, never the owner's.
- Dogs stay at David's house with a parent always there. His going to theirs is
  "only if you're very close by". Never put a distance on it.
- Reptiles are looked after at their own home, only if it is "very close by", or at
  David's if the tank can be moved. No distance there either.
- No dog photo shoots for hire. David stopped offering them.
- Plain words. Short sentences. If it sounds like an advert, cut it.

## Agent notes

This file is the brief for whichever coding agent is used, so it is named
AGENTS.md. Do not add a CLAUDE.md. Keep the assistant out of what a visitor
sees: no tool name in commit messages, trailers, code comments or page copy.

For UI, copy or comment work there are antislop skills in `.claude/skills/`.
Ask David whether they apply during the work or after it.
