# Revogen — Work Journal

Running log of build work: what was done, why, and where it landed.
Chronological — newest entry at the bottom. The code says what the site does
now; this says what it used to do and what changing it cost.

The convention is in [CLAUDE.md](../CLAUDE.md) under "The work journal". In
short: every working session appends a dated entry, prose over bullets, why
over what, and history is never edited to be right — a later entry corrects an
earlier one and says so.

---

## 2026-09-05 — Journal opened, and 161 commits summarised rather than reconstructed (`chore/work-journal`)

The journal starts today, so this first entry is a **backfill**: a deliberately
coarse summary written from the commit log, not from memory. Detail below this
line is trustworthy; detail above it is not, and nothing here should be cited
as though someone wrote it down at the time. For anything before 2026-09-05 the
commit log is the record.

**What this repo is.** The marketing site for Revogen Biologics
(`revogen.com`) — a regenerative-biologics company with ocular, wound-care and
surgical-graft product lines, plus a password-gated distributor resource hub.
SvelteKit 2 / Svelte 5 / Tailwind v4 / Prismic on Netlify, built from Tucker's
own SvelteKit + Prismic starter rather than from `reddoor-starter`; the README
is still that starter's and describes the template, not this site.

**The eras.** 161 commits from 2025-08-08 to here, in three separated runs.
**Aug–Nov 2025 (71 commits)** is the original build, straight to `main` with
terse lowercase subjects — nav, footer, the first slices, the intro animation
and its timing, the distributor hub, before/after imagery, then Rive. Then
nothing from December through March. **Apr–May 2026 (7 commits)**: Rive text
editing and error handling, the preview toolbar. **Jun 2026 onward (83
commits)** is a different repo culturally — everything is a numbered PR. June
opens with onboarding onto `@reddoorla/maintenance` (shared configs, Node 24 +
pnpm 11, the reusable CI workflow), then a multi-agent code review on
2026-06-29 set the summer's agenda and most of it landed: 24 MB of raw home-page
PNGs replaced with a responsive pipeline (#22), `TwoCol`'s contact form and spec
table made real markup (#23), a real-page Lighthouse gate on PRs (#28), forms
moved off Netlify Forms to central ingest (#8), plus `/health`, a smoke suite,
`sitemap.xml` and GA4. July and August are mostly Renovate, with one content
event: **#63, the RevoGen takedown** — a client compliance request on 2026-08-07
to pull all product narrative copy while their language is rewritten for
approval. The category descriptions and hero headline turned out to be
hardcoded in components rather than in Prismic, so a content decision needed a
code change.

**One belief corrected on contact, two days old.** #69 put each product still
behind its Rive canvas as a fallback, assuming the canvas would paint over it.
Rive artboards are transparent outside their artwork and the canvas is 12px
taller than the still, so the still's baked-in labels ghosted through every
product Rive. #73 renders it only after `onLoadError`, verified by pixel diff
against a build of #69's parent — slice 1, 0 pixels changed.
`scripts/pixel-diff.mjs` is that harness, kept.

**State as of this entry.** `main` at `0f98204`, no open PRs. Three untracked
paths from other sessions — `docs/code-review-2026-06-29.md`,
`docs/morning-reports/`, `src/lib/utils/reducedMotion.ts` — were left exactly
as found.

**The distributor gate is a soft gate, and that is the design.** Recording it
here because it reads like a security defect to anyone auditing the code cold,
and it is not one — Tucker, 2026-09-05: _"the revogen password is a fake lock,
there's nothing actually sensitive behind it."_

Mechanically it offers no protection at all, in two independent ways.
`DistributorLogin/index.svelte:46` compares the entry against a literal compiled
into the CLIENT bundle, so it ships to every visitor; and `[uid]/+page.server.ts`
fetches every `resource_hub_category` document unconditionally into the SSR
payload, so the gated links are in page source whether or not anyone types
anything. Even a strong password checked server-side would not have hidden them,
given that second half.

Neither is worth fixing on its own terms. The gate signals "this is for
distributors" and filters the incurious; it was never asked to withstand
anybody. What would change that is the content behind it changing — pricing,
contracts, anything a competitor would want — and at that point BOTH halves need
doing together, because fixing the password alone buys nothing while the SSR
payload still carries the links.

An earlier version of this entry called this "June's critical finding is still
open" and prescribed rotating the credential. That was wrong about the intent,
and is left recorded rather than deleted: an auditor who finds a hardcoded
password in a public repo will reach the same conclusion, so the reason it is
not a defect belongs in writing.

## 2026-09-15 — AmnioArmor staged for removal in a Prismic release (content only, nothing merged)

Erik relayed Meaghan's request in `#revogen` to pull AmnioArmor from "the main
page and the distributor hub". It was never on the home page: it lived as the
second `two_col` (imageTableText) slice on the Wound Care page, as the
"AmnioArmor" header (four PDFs) in the Wound Care resource-hub category, and as
one video row in the Training category. All three are removed in the Prismic
release "Remove AmnioArmor" (`aqlqGxEAAIYcfVCh`), left unpublished for review.
No code changed; the nav and footer "Amnion Patches" links point at the
SurgiShield surgical page, not AmnioArmor, so they stay.

Two things found on the way. The Prismic MCP was not activated for this repo
until today, so content was inventoried through the public API with
`dangerouslyGetAll` (15 documents) and grepped as JSON — faster than the MCP
for "where does this string appear". And the defect behind Erik's screenshot:
on the Amnion Patches page, the Single Layer section's third row (4x8 cm,
RBA2012FD-S) is described as "Dual Layer". It is a one-field edit, held until
Meaghan confirms. The training video row removed had its own title in the URL
field, so it was already a dead link.

Later the same day: Meaghan confirmed single layer by email, so the RBA2012FD-S
row is fixed in its own release, "Amnion Patches single layer fix"
(`aqlsEBEAABgefVR1`), kept separate from the AmnioArmor release so either can
publish on its own. Neither is published from here.

## 2026-09-16 — Previewing a resource-hub category lands on the hub page (uncommitted)

Asked whether Prismic preview works. The site side was probed live rather than
assumed: `/api/preview` with no token 307s to `/preview/`; a bogus token 500s
(Prismic rejects it inside `resolvePreviewURL`, expected); `/preview/about`
renders dynamically. With a fake `io.prismic.preview` cookie the layout mounts
the toolbar (`static.cdn.prismic.io/prismic.js?repo=revogen`) and the page 404s,
because the `[uid]` loader turns the invalid ref into a 404 — an expired preview
will look the same. Not verified: a real token end to end, and whether the
repository's preview setting points at `https://revogen.com/api/preview`; both
need a logged-in editor.

The gap was `resource_hub_category`. It had no route, so its documents had
`url: null` and a category preview fell back to `/`, where the categories do
not render. They only appear through the `distributor_login` slice on the
`distributor-resource-hub` page, whose loader already fetches them with the
preview cookie. A static route `resource_hub_category → /distributor-resource-hub`
was added to the resolver; the live API accepted it and all four categories
(wound-care, training, ocular-grafts, surgical) now resolve there. The sitemap
is unaffected — it builds paths from its own `TYPE_PATHS`, not `doc.url` — and
the slice's `doc.url` links are file links inside a category, not links to
categories. The hub is still behind the cosmetic password, so the previewer
types it before seeing the draft.

## 2026-09-23 — FeaturedProduct slice for the homepage RevoGro block; RevoGro brochure back on Synthetics (branch `feat/featured-product-slice`)

Erik approved the RevoGro block in a Figma comment on the Refinement page
(2026-09-23 16:51 UTC): "approved to incorporate into the live site as is.
Should link to https://revogen.com/surgical-grafts/synthetics", plus a request
to reactivate the RevoGro brochure on Synthetics. That comment exists only in
Figma — the Discord thread stops at Nicole's 09-16 prototype link. On 09-16 Erik
had asked Nicole for a second version (packaging gradient, blue type); **no such
frame exists anywhere in the file.** The only RevoGro-named frame is
`5608:295` "Homepage - revogro", and the block is `5608:493` inside it, so "as
is" is the white-type block.

**The static render lies about the background.** `get_screenshot` shows the
block on flat grey. The block lives in a 1552px container (`5608:429`) whose
blue-green gradient is a `position: sticky` 860px layer, so in the prototype the
block scrolls up _over_ the gradient; the grey is the canvas showing once the
sticky layer has scrolled off in a static render. The live site already paints
a fixed animated gradient behind every slice (`+layout.svelte`), so the slice is
transparent. The operator confirmed this over a dark band.

The slice is generic (`featured_product`: eyebrow, product name, wordmark
image, tagline, button, product image) because Erik called it a "rotating
feature section": the next product is content, not code. The wordmark is an
image of a serif the site does not load, so it sits in the `<h2>` with
`alt=""` and the name as `sr-only` text. The comp crops the product shot from
the left (a 592px image right-aligned in a 558px box), hence `object-right`.
Measured on a production build with the mock spliced into the homepage locally
(never committed): image box x=148, 558×310; wordmark x=836, 308×79; band
690px against the comp's 692. Mobile stacks with centered text. White text on the
gradient's light top-right corner is low-contrast, the same as the product-row
labels above it. Not fixed here.

Assets came from Figma image fills at 4096px (transparent PNGs) and were
uploaded to Prismic media straight from Figma's signed S3 URLs:
`lIJV9i8VGvkq4vbf` (product) and `vAWxz-T1dfdMnaez` (wordmark). They were not
routed through a temp file host. `prismicio-types.d.ts` was extended by hand
in Slice Machine's shape because no codegen is installed. The model reaches
Prismic through `prismic-models` on merge, so **the homepage content (slice
between `home_page_anim` and `screen_width_video`) can only be added after
merge.**

Brochure: the Synthetics `two_col` had both buttons empty and a single
published version, so there was no history to restore from. There were two
RevoGro PDFs: `RevoGrow_Brochure_081424D.pdf` (2024, 4pp, which the distributor
hub links) and `Surgical-Synthetics-RevoGro_Brochure.pdf` (2026, 2pp). The
second belongs to a 2026 set of per-page website brochures
(`Surgical-Allograft_CancellX_Brochure.pdf`, and others), so that is the one
that went up, as a "Download Brochure" file link. It was published by release
`arQHAREAAMmKI4PW` and verified live at 17:17 UTC.

`tests/smoke/rive-fallback.spec.ts` "show the product still when the .riv fails
to load" is flaky **on main**: it failed 2 of 5 on a clean main worktree and 2
of 3 on this branch. It is not caused by this change.

## 2026-09-28 — RevoGro block: larger shot, image and text centred as one group (branch `claude/erik-featured-changes-o97v91`)

Erik, in the #revogen "Website" thread on 2026-09-24, marked up a screenshot of
the live block: "increase the size of the image a little bit and then make the
two things together be in the middle of the page", with "even on both sides"
written against the outer margins and a centre line drawn between image and
text. Nothing in the main #revogen channel after 09-16 mentions the block; the
request exists only in that thread.

**Why it looked off-centre.** The 09-23 slice was a 1144px row with
`justify-between` and a fixed 456px text column, and the row itself was centred.
But the text inside that column is only as wide as the 308px wordmark, so 148px
of the column was empty on the right. Measured on a production build at a
1792px viewport: image box 324–882, text 1012–1320, so the margins were 324 on
the left and 472 on the right. The product shot added to it: the PNG is
4096×2144 and fully transparent for its first 550px (13.4%), so the visible
syringe tip sat about 45px inside the box's left edge.

The text column now hugs its content (`w-fit`, still capped at 39.9%), and the
row centres the pair (`justify-center`, 96px gap from `lg`). The box went from
558×310 to 600×357. Under `object-cover` pinned right, that aspect crops about
12% from the left instead of 5.7%, so the transparent strip is almost entirely
cropped and the syringe tip is ~10px from the box edge. The visible product
grew from ~506px to ~582px wide (+15%), which is the "little bit". The pair is
now vertically centred against the taller image rather than top-aligned; Erik's
sketch draws the text box sitting within the image's height. After the change:
margins of 394/394 at 1792, 218/218 at 1440, 138/138 at 1280; at 1024 the image
shrinks to 538×320 and the pair fills the content width; below `md` it still
stacks.

The crop is tuned to this particular PNG. A future product in this "rotating"
slot whose shot has no transparent left margin would lose ~12% of its left side;
if that happens, the aspect should become a model field rather than a constant.

`pnpm check` and `pnpm lint` pass. The Playwright smoke/axe suite could not run
in the cloud container: the pinned Playwright wants chromium-1243, the image
ships 1194, and the environment forbids `playwright install`. So that suite is
unproven here and left to CI. Measurements came from a hand-driven Chromium
against `vite preview`, with Prismic images fetched through Node, because the
container's Chromium does not trust the egress proxy's CA.

## 2026-09-28 — Mobile pass: hero wordmark centred on the visible screen, scroll arrow out from under the toolbar, menu icon aligned (branch `claude/erik-featured-changes-o97v91`)

The operator reported that on iOS the homepage logo "appears too low". The
logo in question is the hero wordmark, not the nav logo. It was low for two
stacked reasons.

**`100vh` is the toolbar-collapsed height, and this site's toolbar never
collapses.** `body` and `main` were `height: 100vh`, and `main` is the scroller,
so the document itself does not scroll and neither iOS Safari nor Android
Chrome ever hides its toolbar. Everything sized in `vh` was laid out for a taller
screen than the one on show. The wordmark is centred in an `h-screen` overlay,
so it sat half the toolbar height below the visible centre: about 43px on an
iPhone 15 (Safari with the bottom bar: 659px visible, 745px `lvh`) and 28px on
Android Chrome (56px URL bar). On top of that, an empty `<h2><br /></h2>` was
left above the wordmark when the hero copy came down in August. It pushed the
wordmark a further ~25px down on phones and 36px on desktop. svelte-check had
been flagging it as an empty heading the whole time.

The hero's scroll arrow had the same cause with a worse result. It sits at 50%
of a section that is `100lvh` (sticky backdrop) plus `100vh` (text block), i.e.
96px above the bottom of the _large_ viewport, so on an iPhone with the toolbar
showing it was drawn at 649–713px on a 659px screen and was almost entirely
behind the toolbar. On Android it was half hidden.

Fix: `body`/`main` get `height: 100dvh` (with `100vh` kept as the fallback), the
intro overlay and the hero's text block use `h-dvh`, the arrow is anchored at
`top-[100dvh]` (identical to the old position on desktop, where the section is
200vh tall), and the empty `<h2>` is gone. The sticky backdrops stay on `lvh`
on purpose: a background that overshoots the screen is harmless and does not
resize as the toolbar moves.

Separately, the menu icon was 12px lower than the nav logo at every width,
desktop included. The lucide icons are `absolute` with no offsets inside a
`h-10` button, so their static position hangs from the button's vertical centre.
They are now `inset-0 m-auto` in a `relative` button.

Measured (wordmark vs visible centre, arrow, icon vs logo), main vs this branch,
each built clean. **The before side is only valid from a separate worktree
build.** A first attempt re-used a `vite preview` process whose `build/` had
been overwritten underneath it, and produced nonsense (the logo and icon 57px
apart, the wordmark 168px _high_).

|                                  | before                               | after            |
| -------------------------------- | ------------------------------------ | ---------------- |
| iPhone 15, 659 visible / 745 lvh | +68.5px, arrow 54px hidden, icon +12 | −0.5, visible, 0 |
| Pixel 7, 839 / 895               | +53.5, arrow 24px hidden, icon +12   | −0.5, visible, 0 |
| 360px Android, 684 / 740         | +54, arrow 24px hidden, icon +12     | 0, visible, 0    |
| desktop 1440×900                 | +36, arrow visible, icon +12         | −1, visible, 0   |

Chromium device emulation cannot show a toolbar (`vh`, `lvh` and `dvh` are all
equal there), so "before" was rendered at the `lvh` height and measured against
the `svh` region, while "after" was rendered at `svh`, since every element the
fix touches now sizes itself from `dvh`. This is still emulation, not a real
Safari or Chrome. The viewport pairs are published figures, not measured on a
device. Page `scrollHeight` was identical between the two builds on all 11
routes at 393 and 360px.

Seen on the pass and **not** changed here:

- The labels drawn inside the Rive product graphics (e.g. "Single Layer Amniotic
  Disc", "Clinical application: …") render at ~6–7px on phones. They are text in
  the `.riv` artboard, scaled by `Fit.Contain`, so fixing them means a mobile
  artboard or larger type in the Rive file, not CSS.
- The Sports Medicine Grafts block on `/surgical-grafts` has no image or Rive
  file attached in Prismic, so it shows a heading over empty space at every
  width. That is content.
- The homepage has an empty `rich_text` slice (no text, `max_width: full`) between
  the testimonial video and "Distribution Opportunities", which leaves a ~170px
  gap on phones. Also content.

## 2026-09-28 — Nav logo hidden on phones while the hero wordmark is showing (branch `claude/erik-featured-changes-o97v91`)

The operator asked for the nav logo to be hidden on mobile while the hero
"Revogen" is visible: on a phone the two wordmarks stacked on the first screen
read as a duplicate.

This is plain CSS, with no scroll or intersection listener:
`main:has([data-hero-wordmark]) a.nav-logo` goes to `opacity: 0;
visibility: hidden` below 768px (Tailwind's `md`), with a 300ms fade.
`visibility` rather than opacity alone means the hidden link also leaves the tab
order and the accessibility tree, instead of being an invisible focusable link.
The CSS rule is exact because of the geometry. The nav is `absolute` inside the
scrolling `main`, not fixed, so it scrolls away with the page. It is only on
screen for the first ~68px of scroll, and the wordmark sits near the middle of
the first screen, so whenever the nav logo could be seen, the wordmark is in
view too. A JS observer would have added a flash on hydration (the server
cannot know what is in view) and bought nothing. If the nav ever becomes
fixed or sticky, this has to become an observer.

The logo comes back while the menu is open (`menu-open` on the link), since the
menu overlay covers the hero. On other pages there is no `[data-hero-wordmark]`,
so it never hides there. Checked in a built preview: hidden at 393px and 767px
on the homepage, at top and scrolled 60px; visible at 768px and 1440px, with
the menu open, on `/about` and `/ocular`, and after navigating home → About
through the menu. `:has()` needs Safari 15.4 / Chrome 105; older browsers
just keep the logo.

The previous entry's table and emphasis were reformatted by Prettier (no
wording changed). `pnpm lint` had been run before that entry was written, so
it went up failing the format check.

## 2026-09-28 — The intro's pulsing logo, centred on the visible screen too (branch `claude/erik-featured-changes-o97v91`)

The operator, checking PR #88's deploy preview on an iPhone: "the transition
logo still looks low when loading into the homepage". That is the pulsing
logo in `IntroAnimation.svelte`, not `TransitionOverlay` (a plain colour wash
with no logo). The first entry today missed it. It moved the intro's outer
containers to `h-dvh`, but this logo is positioned inside the noise background
layer, which is `125vh` tall and starts at `-10vh`, and it sat at `top-1/2` of
that layer. So its centre was at 52.5% of the _large_ viewport. That is 2.5vh
low even where `vh` is honest (22px on a 900px desktop), and on a phone it
added half the toolbar on top.

Measured mid-animation (t = 2.5s): +61px below the visible centre on iPhone 15,
+50 on Pixel 7, +46 on a 360px Android, +22 on desktop. It was also 6–7px off
horizontally everywhere, because `-translate-x-3/5` and the layer's `-10vw`
don't cancel. It is now `left-[60vw] top-[calc(10vh+50dvh)]` with
`-translate-1/2` on both axes: the `10vh`/`10vw` undo the layer's offset, and
`50dvh` is the middle of what is actually on screen. After the change it is
0px off on both axes at all four sizes, the same centre the hero wordmark
settles on. The same emulation caveat as the first entry applies: "before"
was rendered at `lvh` and measured against `svh`, and "after" at `svh`. On a
real phone the two `10vh` terms still cancel exactly, because both resolve
against the same viewport.

## 2026-10-04 — Off Slice Machine, onto the Prismic CLI (reddoor-maintenance#1090, branch `claude/prismic-cli`)

Phase 4 of the fleet migration (reddoor-maintenance
`docs/prismic-migration-plan-2026-10.md` §9), following espada's port of
reddoor-starter#166. Slice Machine is deprecated by Prismic since 2026-09-18;
models are now edited in the Type Builder and the generated files come from
`pnpm prismic:gen`.

**The hand-written types were right, and still one model short.** The
2026-09-23 entry extended `prismicio-types.d.ts` by hand for
`featured_product` "because no codegen is installed". Regenerated, formatted
the same way and diffed, every one of the 39 old exported names comes back
identical in shape, so that hand edit matched the model exactly. The new file
adds two names, `FormRepliesDocument` and `FormRepliesDocumentDataRepliesItem`:
`customtypes/form_replies` arrived with the starter's form work and the types
were never regenerated after it. `src/lib/server/reply-copy.ts` still casts
`client.getSingle(type as never)`, and its comment says `form_replies` is
absent from the client's union until the types are regenerated. That half of
the comment is now false; the cast is still needed for the other reason it
gives (the reader takes a `string`). Left as is here. The slice index was
already current: the same eight slices, the same keys.

**The types move did not cost svelte-check anything**, unlike espada, because
`src/lib/stores/distributorData.ts` imports the types file by relative path,
and that import pulls the `@prismicio/client` augmentation into the program.
Pointed at the new root file it is 0 errors, as on main; left at the old path
it is 11. So no `src/app.d.ts` import was added.

**No framing change was needed.** Revogen passes no `csp` to the central
config, has no `hooks.server`, and `netlify.toml` sets no headers. Measured
from `vite preview` (`/slice-simulator`, `/`, `/about`,
`/surgical-grafts/allografts`, `/health`) and live on revogen.com
(`/slice-simulator`, `/`, `/about`, `/health`): no X-Frame-Options and no CSP
on any. The same grep finds both headers on google.com and app.netlify.com, so
its silence here means the headers are absent. `/slice-simulator` is
prerendered (root `prerender = "auto"`), which would matter only if a static
header were ever added on `/*`.

**The codegen gate was proved both ways.** It passed on the committed tree,
and went red when a field was added to the RichText slice model and when one
was added to `customtypes/form_replies`, without regenerating. The nightly drift
sweep read revogen's 12 models as matching Prismic at `4de0cd5`, the base of
this change, so nothing was owed to Prismic first.

## 2026-10-04 — The slice simulator leaves every Prismic page's bundle (#91)

Ported from reddoor-starter#168, following caltex-landing#70; the reasoning and the fixes that failed are recorded in the starter. The slices import `PrismicImage` and `PrismicRichText` from the `@prismicio/svelte` barrel, and `/slice-simulator` imports `SliceSimulator` from the same barrel. The barrel statically re-exports the simulator, so Rolldown put `@prismicio/simulator` into the shared chunk the slices load, and every Prismic page preloaded it. `scripts/prismic-barrel.ts` declares that one re-export-only module side-effect-free, and Rolldown then binds each import to its own module.

Measured from the build manifest as each node's static-import closure, gzipped, before → after: home 123,559 → 119,270, `[uid]` 120,309 → 116,017 and `surgical-grafts/[uid]` 120,275 → 115,985. Each saves about 4.3 KB. Before, all three reached the simulator chunk. After, only `/slice-simulator` does (120,168 → 120,368), and it carries the code in its own node. The root layout (44,916) never reached it and did not change. Rebuilds of the same tree move these numbers by a few bytes, because chunk hashes are part of the files.

There is no framing change. Revogen has no `hooks.server` and sets no X-Frame-Options or CSP anywhere, and `vite preview` showed neither header on any path before or after, including `/slice%2Dsimulator`.

The proof is `tests/smoke/slice-simulator.spec.ts`, which reads the build manifest from disk. On `main` it failed the bundle check (1 of 4). On this branch it passes 3 of 3. With the plugin removed from `vite.config.js` and the site rebuilt, the bundle check fails again. The plugin is imported without an extension because `svelte-check` runs `checkJs` here; Vite prints a warning that `configLoader: 'native'` will not support that, which is only a warning today.

## 2026-10-14 — Every PDF link opens in a new window (`claude/tender-cray-k5lhcl`)

> Superseded in part by 2026-12-26 — The open issues, cleared in four PRs.

Erik asked in #revogen whether PDF links should open in a new window, and Meagan confirmed they should. Prismic has no per-link control that editors were using here, so the rule is now in code, in `src/lib/links.ts`. A link gets `target="_blank" rel="noopener noreferrer"` in two cases. The first is a Media link with a `.pdf` name or kind `document`. The second is any URL whose **path** ends in `.pdf`. The query and hash are ignored, so a Dropbox share link `…/Allograft_Combined-1009.pdf?rlkey=…&dl=0` counts, while `?format=pdf` does not. Buttons get the rule through `DelayedLink`, and rich text gets it through a `RichText` wrapper with a `hyperlink` serializer that every slice now imports in place of `PrismicRichText`.

One belief was corrected on contact. Every slice passed `button.url` to `DefaultButton` and threw the rest of the field away, so an editor's own "open in new tab" on a button had never reached the page. Buttons now receive the whole field, and the editor's target wins. `DelayedLink` used to skip its page transition for any href that _contained_ ".pdf". It now skips the transition for any link that opens elsewhere. Because of that, an internal link an editor set to a new tab no longer gets hijacked into a same-tab `goto`.

At the time of this change, the live "Multi-Product Brochure" button on `/surgical-grafts` was a Prismic Media PDF (`…/96f-CpUVnQomC6k4_Allograft_Combined-1009.pdf`), not the Dropbox link mentioned in the thread, and it rendered with no `target`.

The tests in `tests/links/` cover the rule as a pure function, and they also cover the rendered `DefaultButton` and `RichText` on a guarded `/dev/link-fixtures` route. That makes 25 cases. All eight named mutations turned at least one test red. Review round 1 found minors only, and they are filed as #95–#98. One of them (#95) is honest accounting: the "no page transition" test clicks an external PDF, so it cannot see a transition regression on an _internal_ PDF.

## 2026-10-20 — The distributor form is covered by the fleet's form-e2e probe (#105)

The nightly form-e2e probe in reddoor-maintenance refuses to submit to a site whose `/health` does not declare `forms.testMode`, because an unmarked probe is a real lead. It also enters at `/contact`, which 404'd here: Revogen's one form is the distributor form, the TwoCol `contactForm` slice on the Prismic page `distribution-opportunities`. Before routing anything there I checked that the page is published with a `two_col` slice and that the live HTML carries exactly one `<form>`. Operator decision 31 (reddoor-maintenance#779) put this site and four others in one PR each.

`/contact` now 301s to `/distribution-opportunities` with the query string kept (review round 1: without it a UTM'd link lost its campaign). The route outranks `[[preview=preview]]/[uid]`, so a Prismic page with the uid `contact` would be hidden behind it, and the route says so. The form's JSON is built from bound state, but the probe's marker is a hidden input it injects, so the client reads it from `new FormData(form)`, and `/api/forms` forwards `"true"` as top-level boolean `testMode: true`. `/health` declares it, and the layout sets `html[data-hydrated]` on mount, which the probe waits for before filling.

**The probe cannot see a broken forward.** Against a local fixture that declares `testMode` and drops it, maintenance's real runner reported success, because it only sees `role="status"`. The first smoke spec intercepted `/api/forms`, and review reproduced that deleting the server's forwarding still gave 3 passed. Now the smoke suite starts a capture server (`tests/smoke/ingest-capture.ts`), and `playwright.config.ts` forces `FORMS_INGEST_URL` at it, so a smoke run cannot reach central ingest. The spec submits the real form and asserts on the body ingest would receive. Each of the four brief mutations turns it red: the server dropping `testMode` (1 of 4), reading it from bound state (1 of 4), removing `role="status"` (2 of 4), and a `/contact` redirect to `/` (2 of 4).

**Measured.** Against this branch's production build, with ingest at a local capture server, the probe followed the 301 and synthesised first-name, last-name, city, state and distributorship. It passed, and the captured body carried `testMode: true`. Adding real submissions to the smoke run tipped `tests/a11y.spec.ts` over: it audits every discovered route inside one test with the default 30 s budget, and in CI it timed out on all three attempts (revogen#105, `71ec15b`) while the other worker submitted forms. Its budget now scales with the route count (30 s plus 15 s a route); no assertion changed.

Review ran three rounds. Round 2 found that a retry could never pass (the capture outlived it and the marker was the test id alone) and that the fixed capture port collided between suites; both are fixed, and the spec also asserts that `/health` declares `forms.testMode`, since a dropped declaration would only make the probe skip, silently. Round 3 was minors only: the thanks now renders inside an always-present `role="status"` region, so it is announced.

## 2026-10-24 — SvelteKit 3 and adapter-netlify 7, onto a new `staging` branch (#108, `b91a6d6`)

Renovate opened `@sveltejs/kit` ^3 as a security PR overnight (#107, GHSA-27mw-82g8-phjj, fixed only in 3.0). It could not pass, because kit 3 refuses to start beside `svelte.config.js`. The migration landed on a new `staging` branch and reaches `main` only through the operator's promotion PR (#110). It followed the recipe from eight other fleet sites (reddoor-maintenance P1-53): the config moved to `sveltekit.config.js` through maintenance's `createKitConfig`, and adapter-netlify 7 came in with it. This site hit four traps that recipe had not written down.

- **Param matchers move to one `src/params.ts`.** The kit 2 `src/params/preview.js` failed the build with `param_matcher_missing`.
- **Kit 3 exposes only the environment variables `src/env.ts` declares.** Without the file, `FORMS_INGEST_URL` and `FORMS_INGEST_TOKEN` read as `undefined` and the contact form stopped delivering. The build only warned ("will always be undefined"). With the reads moved to `$app/env/private` and `$app/env/public`, svelte-check rejects an undeclared variable. That makes svelte-check the guard. A static spec added in the first commit was dropped after review showed svelte-check caught every case it did and nine it missed.
- **`goto()` now throws for a same-origin path with no page route** (`navigation_route_missing`). Kit 2 fell back to a full page load. `DelayedLink`, used by the footer and Prismic buttons, shows the full-screen transition overlay before it calls `goto`, so such a link left the visitor on a blue screen for good. No current link hits it. It now falls back to `window.location.href`, which was reproduced on a footer link pointed at `/x/y/z` before and after the change.
- **`@prismicio/svelte` 2.2.4's `PrismicPreview` passes `goto({ noScroll })`.** Kit 3 removed that option and throws on it in dev. A kit 3 copy is vendored, as on caltex-landing and espada.

`scripts/prerender-origin.mjs`, from Beachfront, checks the built output for kit 3's `http://sveltekit-prerender` placeholder. Building with `URL` unset proves nothing here: this site's absolute URLs come from the hardcoded `SITE_URL`. So the check was proved instead by mutations that read `page.url`: a sitemap `<loc>` from `url`, and an encoded share link. Each turned it red.

**Measured on the deployed `staging` URL:**

- `/health` was byte-identical to revogen.com's.
- The smoke suite, run against both sites, passed the same 21 tests on each. The 15 failures were the same set on both: all `/dev/link-fixtures`, which 404 on any deployed site.

## 2026-10-28 — Renovate gets the staging-flow preset; promotion #118 (#116, `66b5be1`; #117)

The cockpit flagged two Renovate PRs failing CI here on 10-28: #112 (`renovate/held-minor-patch`) and #84 (`renovate/svelte-select-6.x`). Both were red on `main-gate` alone, with `ci / ci`, codegen and the Lighthouse gate green, and the gate said why: "has no 'fast-track' label, so it is not a patch or minor under the staging-flow preset." That is the gate working. This site got a `staging` branch, a `staging` ruleset requiring `ci / ci`, and `main-gate` on `main` with the kit 3 migration (10-24), but `renovate.json` on both branches still extended only `renovate-config`. So Renovate kept opening every update into `main` unlabelled. It is the same miss as reddoorla/medical-solutions-of-texas#95, fixed there by #101 the same day, and before that on 29-navy and beachfront-dentistry.

#116 adds `github>reddoorla/.github:renovate-staging-flow` to `extends`. `renovate-config-validator --strict` (renovate 44) passed it with exit 0; a copy with `nonsenseOption: true` failed with exit 1, so the validator does reject things. Renovate reads its config from the default branch, so nothing changes until the promotion, #118, is merged. After that, #112 should reopen as `renovate/main-…` with `fast-track` and pass the gate, and #84, a major, should reopen against `staging`. Its `ci / ci` already passes, so it does not look like a migration.

**A promotion step was being skipped.** `main`'s ruleset here is strict (`strict_required_status_checks_policy: true`), so a promotion PR must be up to date with `main`. After each promotion `main` holds a merge commit `staging` lacks: here `9389b258`, #110's, with no files. On MSOT, promotion #104 sat at `mergeable_state: behind` for exactly that reason (`b2185240`, #93's), and the operator could not have merged it. The runbook's first promotion step, bring `main` into `staging`, covers it. #117 (head `main`, base `staging`) did that here as a merge commit pinned to its head, not through `land-prs.mjs`, which would have squashed it and dropped `main` as a parent; MSOT's twin was #105.

## 2026-11-03 — @prismicio/svelte 3: the slice simulator takes a typed snippet (#125)

Renovate's v3 PR into `staging` failed `svelte-check` on one line, `src/routes/slice-simulator/+page.svelte:7:26`: `'$$_rotalumiSecilS0.$$slot_def' is of type 'unknown'` on `<SliceSimulator let:slices>`. In v3, `SliceSimulator` is a Svelte 5 component that takes `children: Snippet<[{ slices }]>`, not a legacy slot. It is the error measured on beachfront, vineyard and williamson on 10-27, and the operator approved the same one-file fix here (workspace `decisions/2026-11-03-0622-p1-80b-prismic-v3-and-svelte-select-6.md`).

The fix is MSOT's form of the page, not the bare `{#snippet children({ slices })}` used on 10-27. MSOT's own v3 PR (reddoorla/medical-solutions-of-texas#115) was green with no change, because its page already annotates `slices` as `ComponentProps<typeof SliceZone>["slices"]`, which passes svelte-check on v2 and v3 alike. Locally on the v3 lock, the original file reproduces CI's error exactly (1 error), the typed snippet gives 0 errors in 4638 files, and `pnpm build` passes. Nothing renders `/slice-simulator` inside the Type Builder in a test, so the evidence that the simulator works on v3 is the type check and the build alone.

## 2026-11-03 — `svelte-select` leaves `package.json`; nothing imported it (into `staging`)

Renovate's svelte-select 6 major (#126) was green here only because nothing in the repo imports `svelte-select`: it sat in `dependencies` with no use. The contact form in `src/lib/slices/TwoCol/index.svelte` was already a native `<select>`. MSOT's same major went red on its one live use, and the operator's answer to that was "Native select, drop dep" for all three sites that declared it (`reddoorla/reddoor-workspace` `decisions/2026-11-03-0622-p1-80b-prismic-v3-and-svelte-select-6.md`; MSOT's native select is reddoorla/medical-solutions-of-texas#117). A grep of `src`, `tests`, `static` and the root configs found no reference, so the removal is the dependency plus its lock entries (`svelte-floating-ui` and three `@floating-ui` packages with it). Gates: `pnpm lint` clean, `svelte-check` 0 errors and 0 warnings in 4638 files, `pnpm build` passes. Renovate should close #126 on its next run.

## 2026-11-07 — The client's approved copy comes back: home hero, the Surgical Grafts card, RevoGen with a capital G (into `staging`)

In August the client had the hero copy and the three home category blurbs taken down for a language rewrite (#63). On 11-06 at 10:10am PT Erik posted two PDFs in #revogen with the client's answers, as PDF annotations on Reddoor's pulls of approved brochure wording: 40 annotations on the five-page "Verbatim Pulls" and 18 on the one-page "Brochure Copy Variances" (each note counts twice in `/Annots`, because every note carries a popup; 20 and 9 real notes). `pdftotext` drops all of them, so they were read with `pypdf` and placed against 90 dpi page images, since "Good" means whatever it sits next to.

Code carries only what the client picked for the home page and the global brand rules. The hero keeps the wordmark and gains Option B, "Elevating your patients' quality of life!". The eyebrow "Innovative Healing" did not come back, because it is not brochure wording and nobody approved it. The Surgical Grafts card gets its approved one-liner. The Wound Care and Ocular cards stay empty, because their one-liners carry no annotation. The client wants RevoGen with a capital G in live text and in the tab title, and no ® in the footer, so `SITE_NAME`, the layout description, the wordmark's alt text and both footer lines changed. Everything else is Prismic content, held in one unpublished release for the operator to publish.

**Beliefs corrected on contact.** The PDF lists the Allografts and Amnion Patches cards as "empty" and the category intros as missing. Prismic history shows why: the category pages' intro `rich_text` slices were already empty before the August takedown, and no product slice ever had a description. The takedown removed brochure buttons from the product slices, not text. So the approved copy is new on those pages, not a restoration. The straight apostrophes in "patients'" and "tissue's" are copied as Erik's PDF has them, though Prismic's older copy uses curly ones.

**Held, not chosen.** RevoGro's highlighted "good" lines include the composition "calcium, magnesium, sodium and silica salts", which the variances PDF sends to Meaghan. The two PDFs disagree, so neither RevoGro line went in. "Make RevoGro brochure LIVE" is held for the same reason: the PDF Prismic holds is 1,617,471 bytes, the April version, while the Oct 14 `1009` brochure is 1,618,167 bytes and carries the pending composition. CancellX ("Consolidate to one sentence") would need new medical wording, and its growth-factor claim is also with Meaghan. The Sports Medicine card ("source material or hide") and the Section 361 disclaimer ("Await direction, response from quality") stay as they are.

`tests/copy/approved-copy.spec.ts` checks every code-side line exactly. It also fails if a short stem of any held claim ("silica salts", "growth factor", "Section 361", "HCT/P", "graft extender") reaches any page in the sitemap. Dropping the hero's "!" turned W1 red, putting the footer ® back turned the footer row red, and a held RevoGro line in the hero turned the held test red. A first pass at the last two was contaminated, because I reverted a mutation with `git checkout` before the edits were committed, which threw away three edited files. The redo came after the commit. The home cards render only after the roughly 6.5 s intro, so the attach wait is 20 s; at 5 s it flaked once in five runs.

Three adversarial review rounds each found one real defect in that test, and each defect was the same kind: the test was looking somewhere the held copy would not be. In round 1, the home cards render no copy at desktop width. In round 2, `/synthetics` and `/allografts` are 404s on this site, because the pages live at `/surgical-grafts/<uid>`, and the loop never checked the status code. In round 3, a reworded claim got past a literal match, and three real pages were not on the hand list. The test now reads its routes from `/sitemap.xml`. A held stem placed on `/distribution-opportunities`, a page only the sitemap reaches, turned it red. Every mutation named in the brief turned at least one row red.

## 2026-11-09 — `/dev/animate-in` declared absent, so the fleet a11y scan stops counting it against coverage (into `staging`)

The fleet's weekly accessibility sweep scans two routes on every site: the starter's `/dev/a11y-fixtures` page and its `/dev/animate-in` demo. This site was never built from a starter that had the second one, so `src/routes` has no `dev/animate-in` directory on `main` or `staging`. Since reddoor-maintenance#1902, a fixture missing from the source counts against the scan's coverage unless the site says so in `package.json#reddoor.absentFixtures`. The 11-09 sweep stored Revogen as "1 of 2 routes", and the cockpit put "accessibility scan reached only 1 of 2 routes" in the operator's Needs-you list at Attention. The operator chose to clear it by declaring the fixture here, in the exact form ERP Industrials, MSOT and Vineyard Custom Homes already use. Revogen's `staging` also carries #131, the client's approved copy, whose Prismic half is an unpublished release held for the client; this PR touches neither, but the promotion that delivers it to `main` carries #131 too, so it waits on that release.

Checked through maintenance's own reader (`readSiteConfig` in `src/audits/util/site-config.ts`): this branch reads `{"absentFixtures":["/dev/animate-in"]}`, the same as medical-solutions-of-texas (the known-good input), and `main`'s `package.json` reads `{}`. The declaration excuses nothing that exists: a fixture listed here but present in the tree is scanned as before. The item leaves the cockpit only after `main` carries this and the next weekly `fleet-a11y` run stores the site as 1 of 1.

## 2026-11-12 — Erik's three home asks: the hero loses the wordmark and gains the eyebrow at 90%; wound care and ocular get their hover lines (#140, `4e83c44`)

Erik asked in #revogen at 7:59–8:00am PT for three home changes. Two were code, and one was content. The hero overlay in `IntroAnimation.svelte` no longer shows the RevoGen wordmark. Above the tagline it now shows the eyebrow "Innovative Healing", in CSS `uppercase`. The tagline drops from 40px to 36px, and on phones from 25px to 22.5px. The eyebrow had no earlier size, so it takes 90% of the site's h3 eyebrow style, the one the RevoGro block uses: 18px, and 13.5px on phones. Erik retyped the tagline as "patient's" without the "!". It stays the client's approved Option B exactly, because changing approved copy needs his say, and that is noted for the operator. Wound Care and Ocular now show their one-liners on hover, as Surgical did. Their markup and condition are the same as Surgical's.

**Beliefs corrected on contact.** The one-liners looked like missing copy, which would have meant stopping to ask, but they already existed. The 11-06 Verbatim Pulls PDF, p2, has "Acute or Chronic Wound Covering" (RevoShield+ Brochure) and "Easy to Apply. Multiple Indications." (RevoShield Ocular Brochure, cover). They were left off on 11-07 only because the client had not annotated them, and Erik's "activate those lines" names exactly those. The same goes for "Innovative Healing", which 11-07 held as unapproved: Erik's ask is what moves it from held to applied. Erik's "Partner with us" paragraph is that PDF's p1 block, word for word. It belongs in the HomeHero slice's `text` field, directly above the hero's own "Partner with Us" button. Prismic history shows that field held the older wording ("Revogen Biologics is committed…") until the August takedown (version `aiMKZxEAAC0ACqsC`). It is staged in the unpublished release `avYOIxEAAB0JCNaw`, and the release diff against published shows that one field. An older unpublished draft of Home differs only in `meta_title` and was left alone.

The Nav rule from 2026-09-28 that hid the phone nav logo while the hero wordmark showed was keyed on `[data-hero-wordmark]`, so it went too. The nav logo now shows over the hero on phones. Review round 1 (Opus) found that this makes the logo's alt, "revogen logo", the home page's visible brand image. That alt had the lowercase g that the 11-06 capital-G note covers. The alt is now "RevoGen Biologics", and the deleted wordmark-alt pin moved onto it. The pin was red on the old alt and is green now.

`approved-copy` gained `css` and `count` checks. Against the unchanged code, exactly the 7 new rows were red, each for its own reason: two "eyebrow not found", 40px≠36px, 25px≠22.5px, a wordmark count of 1≠0, and two "one-liner not found". After the change all 15 were green, and the full suite passed 59. The one-liner rows run at 390px, where every card shows its line, so a mistyped theme number on one card would still pass at desktop hover. That gap is filed as #141 rather than folded in, since it needs a new kind of test.

**What went wrong on the way.** A local check of the release paragraph ran twice on the wrong thing:

- `git fetch origin staging` with `--depth` updated only `FETCH_HEAD`, so the first simulated build ran on the old staging tip.
- The second run's `vite preview` found port 4174 still held by the dying first server. It moved to 4175, and the screenshots hit the old server, rendering a 3918px-tall hero at 16px with no stylesheet.

Both were caught because the numbers made no sense. Passing `--strictPort` and fetching into `refs/remotes/origin/staging` fixed it. The release ref is not public (the API lists only Master), so staging cannot show the paragraph until the operator publishes it. The simulated shots are labelled as such on #140.

Usage: $5.54, 687/42,210 tokens, 14,788,145/241,727 cache, rate limit allowed (session total at 11:40am PT; the journal PR and pointer follow).

## 2026-11-17 — 100px between the two columns of every TwoCol from 1024px up, sitewide (#147, into `staging`)

Erik asked in #revogen at 6:47am PT for "about a 100px buffer on laptop/desktop between the two columns", sitewide, with BioStruXure as the worst case. His screenshot is the `tableText` TwoCol variant: text on the left, the spec table on the right. Measured with Playwright on `revogen-staging.netlify.app` and on `revogen.com` (identical) at 768, 1024, 1280, 1440 and 1920, across all twelve sitemap pages, there were two kinds of TwoCol. The 11 `tableText` sections (every surgical-grafts page) had **0px** between the halves' content boxes at every width from 768 up: the text column simply ended where the table began. The 12 media + text sections (`default`, `imageTableText`) had 80px, as `md:pl-20`/`md:pr-20` padding on the text side.

The change is one theme token, `--spacing-column-gap: 100px` in `src/app.css`, used as `lg:gap-column-gap` on the `tableText` row and `lg:pl-column-gap`/`lg:pr-column-gap` on the media + text text column. On the deploy preview all 23 side-by-side sections then measured exactly 100px at 1024, 1280, 1440 and 1920, and every column box of all 25 TwoCol sections at 768 and 390 was identical to before. So tablet keeps 0px for `tableText` and 80px for the rest, and phones stay stacked. `lg` is 1024px because Tailwind v4's default is 64rem: the `--screen-*` variables in `app.css` are ignored by v4, which reads `--breakpoint-*`, so `xl` is really 1280, not the 1340 the file states (#150).

**The cost at the narrow end.** At 1024 the narrowest text column goes 391→371px, about 50–56 characters a line at 15px, so the full 100px fits there and no smaller fallback was needed. The spec table loses 50px, and because `ProductSpecTable` uses fixed thirds and fifths, every column shrinks: 3 more of 241 cells wrap at 1440 (exactly BioStruXure's three "Demin Strip" rows), 5 more at 1280, 6 at 1024, none at 1920. Erik's screenshot is 3138px wide at 2x, a window of about 1569px, where BioStruXure does not wrap. Long descriptions already wrapped before (41 cells at 1920). Filed as #149 rather than widened into this PR.

**The test.** `tests/smoke/two-col-gap.spec.ts` measures each TwoCol's content boxes (padding excluded) on five pages. Against the brief's three mutations it went red each time on the right row: removing the gap utilities failed all three lg widths; applying them at every width failed 768; and applying the `tableText` gap only on `/allografts` (through `$app/state`'s `page.url`) failed `/sports-medicine` and passed `/allografts`. A first version of that third mutant read `location`, which is undefined during SSR, so it would have failed on `/allografts` too and proved nothing; I redid it SSR-safe before trusting it.

Review round 1 (three Opus lenses) found two real defects, both in the spec. Reverting `lg:pr-column-gap` alone left it green, because none of its four pages had a media + text slice with the media on the right. `/ocular`'s third slice is the only one on the site, and it joined the pages. Coverage also rested on live Prismic content without saying so, so the lg tests now assert they saw `tableText:row`, `default:row`, `imageTableText:row` and `default:row-reverse`. Both new mutations (revert `lg:pr-column-gap`; drop `/ocular`) then went red. Round 2 was clean apart from minors. The minors and nits from both rounds are filed as #148 (the nav overlay's 40px columns), #149, #150 and #151 (the 390 test cannot see a vertical gap; /ocular's empty Vimeo box). No `tableText` slice uses `isTableFirst`, so that order is unpinned; flex `gap` does not depend on order.

**What went wrong on the way.** The first production measurement used `waitUntil: "networkidle"`, which never settled on revogen.com, and hung for 16 minutes before I stopped it and switched to `load`. A line-height heuristic for counting wrapped table cells said 142 of 241 wrapped at 1920, which the screenshots contradicted; counting distinct line tops from `Range.getClientRects()` gave 41. Erik never asked about tablet: `tableText` stays flush text-to-table from 768 to 1023, which the 768 test now pins as intended. That is worth a word with him, not a change.

Promotion to `main` is a production deploy and stays the operator's.

Usage: $9.22, 1,325/78,907 tokens, 22,174,149/536,300 cache, rate limit allowed (session total at 9:35am PT, before landing).

## 2026-11-24 — Visitor-facing content moves into Prismic fields, today's wording kept as the fallback (#159, into `staging`)

P1-120 phase 3, the pilot of the fleet's hard-coded-content work. Phase 1's census (11-21) found 219 hard-coded rows here, 196 with no Prismic field. `content-check --all` on `staging` `6ee9a2c` gave 183, exactly the census's 196 less its 13 `/dev` rows. On this branch it gives 1 un-exempted row, the logo's link to `/`. That row is in the baseline along with 13 rows in the three components nothing renders (`ArrowButton`, `TestimonialSlider`, `FullWidth/Slideshow`), which stay in place: 14 rows in all. The 50 state names plus "Select a state" and four decorative image names are exempt, on the operator's word.

**Where things went.**

- Site-wide facts went into a new `settings` singleton: the nav and footer menus as repeatable groups, the address, email, phone, LinkedIn, the copyright name and rights line, and the tagline.
- Per-slice wording became new fields on the slices that render it:
  - `home_page_anim.cards`, a group capped at three;
  - eleven words on `distributor_login`;
  - thirteen form labels and messages on `two_col`'s `contactForm` variation.

Every model change is add-only, and the CI delta on every head listed only `NEW customtype settings` and `+` fields. Every field falls back to today's literal when it is empty, so nothing changes for a visitor until an editor fills one. `settings` is loaded once in the root layout. The document does not exist in Prismic yet; `NotFoundError` returns null, and any other error is rethrown only while prerendering.

**The order changed.** The brief wanted the release seeded and previewed before the promotion. But models reach Prismic only on push to `main`, and at 11:49am PT the `revogen` repository had only the four types on `main` and no releases. So there are two steps (the operator, 11:52am PT): this PR, then his promotion, then a release seeded from the literals and preview-compared. He publishes it.

**The screenshot compare was blind twice before it was trusted.**

- This site scrolls inside `<main>`, so Playwright's full-page shot is the first screen only. The first pass said 26 of 26 identical, and so did a control that changed "Suite 120" to "Suite 121".
- Unclipping `<main>` gave white text on white below the hero, and the control again said "same".
- Scrolling `<main>` one screen at a time worked: the control showed 54 px, and the real run was 117 of 117 screens identical at 1440 and 390, plus the open menu.

**Four review rounds; three were dirty.** Each real finding has a test or mutation behind it, in the PR body's table:

- **Round 1:**
  - a card image with an empty media-library alt had no `alt` attribute;
  - the editor's nav could be ignored and every test still passed;
  - `$&` in a 404 address was read as a replacement pattern;
  - new-tab targets were dropped;
  - half-filled cards rendered.
- **Round 2:** a fourth card shared the third's gradient theme, so hovering it opened both; "Inc.."; three surviving mutations.
- **Round 3:** a company name ending in a period lost the period on the mobile line, and the LinkedIn link ignored the editor's new-tab setting. Both were reproduced.
- **Round 4:** clean. Its minors were folded: names and rights are trimmed, and a stale comment was fixed.

The test gaps left are #160 (`loadSettings` is not unit-tested) and #161 (HomePageAnim's filled cards).

**Beliefs corrected on contact.**

- `content-check` follows a fallback constant only when it is read inside the ternary's arm. A list of image imports in a separate `const` was reported, and inlining it cleared it.
- An `ignore` of `"/"` is an empty regex and would hide everything.
- This repo's env module is `$app/env`, not `$app/environment`.
- `tests/content/settings-fallback.spec.ts` runs in CI's `pnpm test`, not only in fleet smoke: the Playwright `testDir` is `tests`.

Promotion to `main` and publishing the release stay the operator's.

## 2026-11-25 — The content release is seeded from the code's wording and checked against every route; publishing waits on the operator (Prismic release `awcTPxEAALgJ32ZY`)

Step 2 of P1-120 phase 3, after the operator promoted #162 at 8:51am PT. The release is https://revogen.prismic.io/builder/upcoming/awcTPxEAALgJ32ZY, four documents, unpublished: a new `settings` document (all 23 fields, the 10-row menu, the 10 footer links, the address and the logo), the home page's three cards with their six images, the Hub's 11 `distributor_login` fields, and the contact form's 13 fields on `/distribution-opportunities`. Until it is published, every route keeps rendering from the code.

**The values were read from the code, never retyped.** A script pulled each fallback out of the source files (the `||` literals, the `NAV_ITEMS_FALLBACK`, `FOOTER_LINKS_FALLBACK` and `ADDRESS_FALLBACK` arrays evaluated as written, the cards' image imports mapped to their files), and the seed payloads were built from its output. The images went up from the public repo at `7fd3f0b`; Prismic's byte counts matched the files (6,113,513 for `surgical.png`, and so on). The SVG logo is served raw, not re-encoded.

**The read-back was by script, not by eye.** No token here can read a release ref, so, as on MSOT, the `get_document` results were lifted verbatim from the session transcript. 136 of 136 seeded values equal the code. On the three edited pages, everything not seeded is byte-identical to the published version. The checker caught 3 of 3 planted wrong values before its pass was trusted.

**"Previewed" meant a build reading the release through a stand-in.** The "after" build set `VITE_PRISMIC_ENVIRONMENT` to a local server that proxies the real CDN and swaps in the four release documents. `present_release` then gave a preview ref, and the live Content API under it matched what the stand-in served on 142 of 143 fields. The one difference is the logo URL's `?auto=compress,format`; the CDN returns the same 4261 bytes with or without it.

**The stand-in was wrong on its first run, and the HTML diff caught it.** The client sends `at(document.type,+"settings")`, and `decodeURIComponent` leaves `+` alone, so the settings document never matched and the build rendered the fallbacks. Every page came out "same" because nothing had been swapped in. The prerendered-HTML diff showed the logo still at its build path when it should have moved to Prismic's CDN; that is what exposed it.

**Screens: 114 of 117 identical.** The brief's `tiles.cjs` scrolls `<main>` a screen at a time. Its control gave 54 px, as on 11-24. The run covered 12 routes at 1440 and 390, plus the open menu. The three screens that differ are the home cards (97,207, 61,790 and 22,943 px). They look the same, but the images now come from Prismic's image service (640 to 3840 wide) instead of the build's own avif/webp at 480, 1024 and 1920: a mean of 5 to 7 of 255 per changed pixel, and 2 to 8 pixels per screen above 64. The operator answered "accept as is" at 10:08am PT; the workspace's `decisions/2026-11-25-1805-p1-120-revogen-release-card-images.md` has the full ask. Not measured: whether the home page's Lighthouse score moves once the cards load from Prismic, since the PR gate measures code, not content.

**Mutation 2** changed the Hub prompt's ":" to ";" in the release content. Only `/distributor-resource-hub` moved: 1130 px on desktop, 91 px on phone. Every other route was unchanged, and the three card screens kept their exact pixel counts, so that baseline is deterministic.

**Two invisible differences, and one thing for the next editor to know.**

- The footer's "surgical grafts" link becomes `/surgical-grafts`; the code had `/surgical-grafts/`, which is the same page.
- The header logo now loads from Prismic's CDN.
- `documents_label` and `papers_label` each have a second fallback in the Hub's hidden height-measuring copy ("Distributor Documents", "White paper / case studies", inside an `opacity-0` block). The release seeds the visible words, "Documents" and "Papers". Once it is published, the measuring copy uses those too. It is invisible, but it means one field holds what used to be two wordings.

The scripts (`extract.mjs`, `readback.py`, `mockprismic.mjs`, `crosscheck.mjs`) are in the workspace at `briefs/2026-11-24-p1-120-phase3-revogen/step2/`. Publishing the release is the operator's.

## 2026-12-10 — `main` merged into `staging` so the `cross-spawn` fix can be promoted (branch `claude/bring-main-cross-spawn-2026-12-10`)

The 12-10 cockpit flagged this site with one critical and two high advisories, all three in `cross-spawn` (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f; Windows-only command and argument injection), reached only through `eslint` in dev tooling. The card asked for a pnpm override. Measured first, it was not needed: `staging`'s lockfile already resolved `cross-spawn` 7.1.2 (Renovate's 12-01 lock-file maintenance), which clears all three (fixed `>=7.1.1`), and only `main` still had 7.0.6. The staging-flow preset sends lock-file maintenance to `staging`, so a transitive fix reaches `main`, which the nightly audits, only through a promotion. The belief corrected: "still present after the lockfile window" did not mean Renovate had failed. It meant the window's output was waiting on `staging`. The operator chose promotion over an override (reddoor-workspace `decisions/2026-12-10-1817-cross-spawn-fixed-on-staging-awaits-promotion.md`).

This merge is the bring-main step before that promotion: `main` 22c03bc into `staging` 50c8f47 by maintenance's `scripts/staging-bring-main.mjs` (it checks that no dependency went back a version on either side, and found none). Re-resolving the lockfile also took 45 package versions that neither branch had, newer in-range releases from the registry, among them `@rive-app/canvas@2.59.0`, `@sveltejs/kit@3.5.2`, `rolldown@1.5.0`, `typescript-eslint@8.75.0`, `vite@8.4.2`. They reach production with the promotion, and this PR's CI and the staging deploy are where they are first exercised. From `main` the merge brings `.github/workflows/ci.yml`, `.github/workflows/renovate.yml`, `.nvmrc`, `pnpm-lock.yaml`. On the merged tree `cross-spawn` is 7.1.2 only, and neither `pnpm audit` nor `pnpm audit --prod` reports any `cross-spawn` advisory. Three moderates remain in the full audit and are out of this card's scope. The promotion PR to `main` is the operator's to merge.

## 2026-12-22 — An unknown `/surgical-grafts/<uid>` answers 404 instead of 500 (#176)

Found by the Reddoor-wide review (slice F06, the workspace's `audits/2026-12-22-reddoor-wide-review/F06/`). On production, `https://revogen.com/surgical-grafts/zzz` returned HTTP 500 with the "Internal Error" page, while `https://revogen.com/zz-nonsense` returned 404 with the site's own not-found message. The surgical-grafts loader called `client.getByUID` bare, so Prismic's "No documents were returned" reached SvelteKit as an unhandled error; the sibling `[uid]` loader has wrapped the same call since it was written. A mistyped or stale product link therefore told the visitor the site was broken, and told a crawler the same.

The loader now turns Prismic's `NotFoundError` into `error(404)`, except its subclass `RepositoryNotFoundError` (the whole repository missing, which review round 1 pointed out the first version also caught), with the same `settings.not_found_message` the `[uid]` route uses. It does not copy the sibling's bare `catch`: that one answers 404 for any failure, including Prismic being unreachable, and an outage served as "not found" is the worse lie. The sibling is left as it is; narrowing it is a separate change.

The smoke test was red first: `expect(response?.status()).toBe(404)` received 500 on `/surgical-grafts/this-uid-does-not-exist` against a local build, with the server log line `500 GET /surgical-grafts/this-uid-does-not-exist`. After the change the three tests in `tests/smoke/pages.spec.ts` pass. No real page changes: the four published grafts pages are prerendered from `entries()` and never reach the catch.

## 2026-12-24 — `main` brought into `staging` by hand, because pnpm could not merge the lockfile (for the promotion of #176)

The bring-main script (`reddoorla/reddoor-maintenance` `scripts/staging-bring-main.mjs`) stopped here for the first time on this repo. `main` carried the non-major group (#172) and `staging` carried two lock-file maintenance runs (#173, #175), so `pnpm-lock.yaml` conflicted, and pnpm 12.10.0 refused its own merge with `ERR_PNPM_LOCKFILE_MISSING_DEPENDENCY`: no entry for `rolldown@1.5.0`. The same script merged la-homelessness-youth's conflicted lockfile the same morning, so it is this pair of lockfiles, not pnpm 12.10.0 in general.

The runbook's hand route worked: start from `staging`'s lockfile and run `pnpm install --lockfile-only` on the merged tree. pnpm changed nothing, so the result is byte-identical to `staging`'s. That is normally the thing to be suspicious of, one side taken whole. It is right here because both branches have the same `package.json` and nothing on `main` is newer: the script's regression check prints `[]` for this lockfile and a list of downgrades (`@lucide/svelte` 1.94.0 to 1.91.0 first) when it is given `main`'s instead. A frozen install passes. The only thing that came from `main` is `.nvmrc`.

## 2026-12-26 — The open issues, cleared in four PRs (#183, #184, #185 and `claude/issue-cleanup-layout`)

Package 26 of the fleet issue cleanup (P1-168). Each issue was checked again before any work, and each fix had a test that failed first.

**Server (#183).** `/surgical-grafts/a%5C` answered 500 because Prismic refuses a backslash in a uid with `api_parsing_error`, not "not found". The first version turned every parsing error into a 404. Review caught that the client raises the same error for every 400, so a mistake in `routes` would have been served as a missing page; the 404 now also needs a backslash in the uid. The sitemap no longer swallows an error: an empty sitemap used to pass the build. The deployed function shipped 43 source maps, 1.3 MB of its 8.6 MB, and ships none now.

**The spec tables were worse than the issue said.** #149 reported descriptions that wrap and one size 12px over at 1024px. Measured over all 283 cells, 53 were wider than their column at 768px, and 25 of those sat on the text beside them. The columns had fixed widths, so they could not help it. Each table is now one grid that every row shares: sizes and part numbers take what they need, and the description takes the rest. No cell overruns at any of the eight widths measured, 390 to 1920, and wrapped cells fell from 50 to 28 at 1280 and from 41 to 0 at 1920. The cost is that below 1024px a size may break between its number and "mm". A part number never breaks: at 768px "RBA2001FD-S" used to split at its hyphen, and RBA2001FD is another product.

**The theme's breakpoints never applied.** `--screen-*` is not a name Tailwind v4 reads. Deleting the four lines leaves the built CSS byte-identical, so `xl` has been 1280px all along, not 1340px. Renaming them to `--breakpoint-*` would have moved `sm` and `xl` on every page, so they were deleted instead.

**The flaky Rive test was waiting for the wrong thing (#86).** Rive reports a failed file only after its own WASM has loaded, and the test allowed five seconds for both. The box now says `data-rive-state`, and the test waits for `error`. It passed 8 runs of 8 while a production build ran on the same machine.

**The page title was cut on small phones (#120).** At 48px "Opportunities" is about 344px wide, so a 320px screen cut both ends. Every page title now shrinks below 375px, to 41px at 320. Review caught that the new test could pass on the old bug: the font's stylesheet arrives after the page, and the fallback font is narrower, so the test now waits for the real font.

**The PDF rule had missed the Distributor Resource Hub (#97, #184).** The operator's answer is that only PDFs open in a new window. The hub's document links never used the shared rule: they always opened one, so its one PowerPoint file got a blank tab and a download. This PR's own description first said the opposite, and review caught it. Uploads are now judged by their name or address, not by Prismic's `kind`, which corrects the 2026-10-14 entry.

**A mutation that proved nothing.** Changing the code's fallback words to "Revogen" left the copy test green, because the published `settings` document supplies those words now. Mutating what the page renders turned it red.

**Not code.** The empty text slices on About, Ocular and Home (reddoorla/reddoor-maintenance#2303), and the empty box where Ocular's video waits for consent (#151, item 2), are content. They go in a Prismic release for the operator to publish.

## 2026-12-30 — The Ocular video fills its box instead of sitting on top of its still (`claude/ocular-video-crop`)

The Prismic release for #151 put a still behind the "In the Field" video on `/ocular`, and went live on 12-30 with a new fault. The video is 16:9, the box is 4:3, and the player was sized to the box, so Vimeo letterboxed it. The bands had always been there, but they were transparent and showed the page background. With a still behind them they showed strips of a hand that did not line up with the video, at every width.

The player is now 16:9 at the box's full height and centred, so the box crops the sides: a quarter of the video's width at 4:3. The operator chose that over a 16:9 box in Prismic, which would have cropped nothing but made the box 331px tall instead of 442px at 1280 (reddoor-workspace `decisions/2026-12-30-1455-revogen-ocular-video-box.md`). Height alone is enough because no `image_aspect` option is wider than 16:9. A portrait video in this slot would now be wrong: the player would pillarbox it. No page has one; `/ocular` is the only page with a video here.

**What hid it.** The release preview was checked at three widths and looked right, because the check never moved the pointer. `VimeoGate` waits for any first interaction, not for consent, so an unattended screenshot shows only the still. The 12-26 entry says the box "waits for consent"; it does not. The new test presses a key first, then tries every box shape the field offers. On the old code it failed with a player ratio of 1.33.

## 2026-12-30 — Maintenance tools 0.127.0, and a contact form that does not wait on a hung Prismic

The confirmation email's wording is read from Prismic while a visitor's form is being sent. If Prismic accepted the connection and then went quiet, that read had no time limit, so the visitor waited until the function was killed (reddoorla/hedloc#88). `@reddoorla/maintenance` 0.127.0 gives each read a limit and falls back to its own wording. `reply-copy.ts` now also passes the package's abort signal to Prismic's client. Without that the limit frees the form but not the request: the client shares one in-flight request per URL, so a hung one would hold up later page loads as well.

This site has no unit-test runner, so nothing here pins the signal; the same file is pinned in reddoor-starter.

The prerendered pages are the same HTML before and after.

`main-gate.yml` is the current template: a failure that is not the network's is reported at once instead of after 40 seconds (reddoorla/reddoor-maintenance#1897).

Lands on `staging`. Production gets it at the operator's next staging → main promotion.

## 2026-12-30: the standard security headers, without the subdomain rule (`feat/security-headers`)

This site sent none of the fleet's standard security headers, which is one
reason reddoorla/reddoor-maintenance#1007 stays open. The operator approved them
on 12-30 ("Add the safe headers"), with one left out: our usual
`Strict-Transport-Security` line also covers every subdomain of the client's
address for two years, so a mail or portal host still on plain http would stop
opening. Netlify's own line stays.

Two things a copy of another site's `netlify.toml` would have got wrong. Netlify
applies `[[headers]]` to static files only, so a page a function renders
(the `/contact` redirect, a 404) got nothing; `src/hooks.server.ts` now sets the same values,
and the new spec fails when the two differ. And `/slice-simulator` was
prerendered, so it would have carried `X-Frame-Options: SAMEORIGIN` and every
slice preview in Prismic would have failed. It is server-rendered now and names
Prismic as its framer instead.

The spec frames the page in a real browser. Its first version framed
`localhost`, which Chrome refuses from any public page, so the "cannot frame"
cases passed whatever the headers said. It now serves the site under a made-up
public name. With the simulator treated as an ordinary page two cases go red;
with no hook, six of seven.

The review found the spec would have stayed green if the simulator were
prerendered again, because the suite runs on the dev server, where the hook
answers every page. It now also holds `prerender = false`.
