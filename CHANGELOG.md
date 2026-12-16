# 2026-12-16

## `video` field: usable as soon as it opens

- The limits of all nine sources no longer show in the Studio. Source has no description, and Video URL shows one line for the source that is picked. `LIMITATIONS` in `library/videos/capabilities.ts` still lists every limit, for developers.
- The Mux source is now called "Mux (upload or select a file)", and its upload box and the poster image are always open.
- Fields with `options: { background: true }` offer only Mux and Video URL. A field already saved with another source keeps showing it.
- A field with no saved source counts as Video URL if it has a URL, and as Mux if not, in the Studio and in `UniversalVideo`. Before, the Studio hid both inputs, and a Mux video with no source did not play.
- The poster notes for Mux show only once a video is picked.
- The automatic poster box is hidden, and no thumbnail is looked up, while a poster image is uploaded.
- `MUX_POSTER_WORKAROUND` and `MUX_DESCRIPTION` are gone from `library/sanity/video/videoFields.ts`. If a Mux poster looks lighter than its video, upload a poster, or re-encode the file before uploading: `ffmpeg -i in.mp4 -vf "scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv out.mp4`

**Migration Advice**

The Studio collapses any object nested three levels deep. Add `collapsible: false` to the `options` of a nested `video` field that should start open.

# 2026-12-15

## Agent rules: project knowledge base

- If a project has a `knowledge/` folder, agents search it before researching in Figma, an API, the web or the code, and never edit it. Candidates go in `STATE.local.md` and are reviewed with the developer before a clear.
- New hook `agent/hooks/knowledge-reminder.mjs`: on the first Figma, web search, web fetch or `curl` call of a session, it shows the agent the lines of `knowledge/INDEX.md`. It stays silent when the project has no entries.

**Migration Advice**

Nothing to do unless the project adds a `knowledge/` folder. Then, as in go.ai:

- Copy go.ai's `scripts/knowledge.mjs`, add `"knowledge": "node scripts/knowledge.mjs"` to `package.json` and a `check-knowledge` step (`node scripts/knowledge.mjs check`) to `lint`.
- In `.claude/settings.json`, put `Bash(pnpm knowledge *)`, `Bash(*knowledge.mjs*)` and `Bash(pnpm run knowledge*)` under `ask`, and `Edit(./knowledge/**)` under `deny`.
- Register the hook under `PreToolUse` with the matcher `mcp__claude_ai_Figma__.*|WebSearch|WebFetch|Bash`.

# 2026-11-10

## `video` field: `options: { background: true }`

- A `video` field with `options: { background: true }` shows only its source and poster image in the Studio, with a note that it plays on a loop, muted, with no controls. Playback mode, loop, muted, controls, start and end time, chapters, title, structured data and Generate from source are hidden.
- `UniversalVideo` still reads loop, controls, start and end time, chapters, title and main content from the data in background mode. A hidden setting that already holds a value, or has a validation error, stays visible with a note to clear it. Playback mode stays hidden, since the `mode` prop overrides it, and privacy shows only when it is turned off.
- Validation rejects sources that can't play as a background video (Twitch and Spotify). The check is on the `video` type, so a field that sets its own `validation` replaces it.
- The option only changes the Studio. Render the video with `mode="background"`, as background sections already do. Fields without the option are unchanged, and no stored data changes.

**Migration Advice**

Add `background: true` to the `options` of each `video` field your sections render with `mode="background"`, such as hero, footer and section backgrounds. Then open documents that use those fields and clear any settings the Studio still shows under the source.

# 2026-11-09

## `universalLink` takes `components`

- `universalLink({ components })` sets Studio components on a link field, such as a `field` wrapper. Setting `components` on a link field directly replaced the link type's own, so the field lost the link plugin's picker and showed the plain object form. Through this option the picker stays, unless you pass your own `input`.

# 2026-10-31

## Agent rules move to `library/agent/`

- `agent/RULES.md` is the one agent rulebook for every project. `CLAUDE.md` is now a one-line import of it, so projects whose `CLAUDE.md` is a symlink to `library/CLAUDE.md` pick it up on this bump with no change.
- `agent/agents/reviewer.md` replaces each project's `.claude/agents/reviewer.md`. `agent/rules/figma.md` replaces `.claude/rules/figma.md`.
- `agent/hooks/`: `check-comments.mjs` (only comments added in the diff), `check-attribution.mjs` (no AI attribution in commits or PRs), `no-big-reads.mjs` (no whole reads of generated files). `check-compiler.mjs` runs the real React Compiler on changed files, with the build's `panicThreshold: "all_errors"`, so compiler errors show up after each edit instead of at build time. `agent/statusline.sh` warns at 40% context.
- CI: a new `agent-rules` job in `code-checks.yml` runs the comment and attribution checks on every PR.

**Migration Advice**

Copy the starter's `CLAUDE.md`, `.claude/settings.json`, the `.claude/agents` and `.claude/rules` symlinks, the `commit-msg` job in `lefthook.yml`, the `check:comments` script and `agentRules: false` in `next.config.ts`. Delete the project's `AGENTS.md`. Run `pnpm exec lefthook install` once so the new `commit-msg` hook is active. Add `library / agent-rules` to the repo's required checks once it has passed once.

# 2026-10-28

## UniversalVideo: `trigger="custom"`, steadier `useVideoScrollTrigger`, poster stays mounted

- `trigger="custom"` on `UniversalVideo` never creates the built-in in-view trigger and never autoplays. Only your own code plays it, through `playFromTrigger()` and `pauseFromTrigger()`. Use it with `useVideoScrollTrigger` and with carousels that pick the playing slide themselves. `trigger={false}` is not a substitute: in autoplay and background modes it also switches on the player's own autoplay, so every video starts playing at mount.
- `useVideoScrollTrigger` keeps its claim when the video's handle object changes (it changes when the player mounts), so the built-in trigger no longer replays a covered video in between. `start` and `end` also accept functions, as ScrollTrigger does, and are read again on every refresh. For example, a `start` function returning `bottom 600px` (the video's bottom edge) plays a sticky video as soon as any part of it is uncovered.
- The poster no longer unmounts after it fades out: it stays in the DOM with `visibility: hidden`. Removing the `<img>` made a parent that observes descendant sizes, such as `InfiniteSideScroll`, see a size change and rebuild its loop every time a video first played. Code that expected the poster `<img>` to disappear should check its computed `visibility` instead.

**Migration Advice**

If you use `useVideoScrollTrigger`, add `trigger="custom"` to the video so nothing can start it before the hook attaches. The previous advice to leave `trigger` at its default still works, but the video can briefly start before the hook claims it. Put `trigger="custom"` on videos driven by your own `playFromTrigger` calls instead of `trigger={false}`.

# 2026-10-27

## UniversalVideo replaces the seven video components

`library/videos/UniversalVideo.tsx` is one component for Mux, plain file and HLS URLs, YouTube, Vimeo, Wistia, Twitch, TikTok, Spotify and Cloudflare Stream. It renders a poster on the server and creates the player on the client, through the media-element packages pinned in `library/package.json` (`@mux/mux-video`, `hls-video-element` and the per-provider elements). It takes a Sanity `video` object, a `src`, or a Mux `playbackId`, and exposes compound parts, `useVideo()` and a ref handle. There are no blur placeholders anywhere: nothing shows while a poster loads. Read `docs/universal-video/SPEC.md` in the starter for the full API.

The old components stay as thin deprecated wrappers in `library/videos/compat/`, and the old files re-export from there, so existing imports keep working: `BackgroundVideo`, `CarouselBackgroundVideo`, `MuxVideo` (and `isPseudoEnded`), `BatterySaverVideo`, `LazyVideo` and `VideoEmbed`. `BackgroundVideoOriginal` is deleted (it had no importers). Behavior changes in the wrappers:

- `BackgroundVideo` and `CarouselBackgroundVideo`: `videoBlurUrl` and `videoDuration` are ignored. `ref` is still the container and `videoRef` the media element, set once the player has mounted. The 250 ms infinite play retry is gone (the video falls back to the poster), `onEnded` no longer fires on playback failure, the video pauses offscreen, and reduced motion and data saver are honored. The "video-as-poster" second `<mux-video>` is replaced by the poster rules in the spec. `safariOptimized` is an alias of `eager` on Safari. Background mode forces `muted`. Passing `play` counts as manual control, so the built-in in-view trigger steps aside; omit it to get play and pause by visibility.
- `MuxVideo`: callbacks receive a minimal `{ type, target, currentTarget }` object instead of a React synthetic event. `style`, `preload`, `playsInline` and `preloadTrackable` are ignored (a dev warning names them), and the `backBufferLength` hls config is not set. `autoPlayFallbackTime` still seeks and dispatches `ended` when autoplay is blocked, only inside the wrapper. The element has no intrinsic size any more, so size it with `className` or set an aspect ratio.
- `BatterySaverVideo`: the monkey-patched `play` is gone. A blocked autoplay shows the library play overlay with the label "Site paused by low power mode", which can be overridden through `labels.playOverlay`.
- `LazyVideo`: `<source>` children become `src`. Loading waits for `usePreloader().completed` and then follows `loadMargin` instead of a GSAP ScrollTrigger. `style` is ignored.
- `VideoEmbed`: no longer client-only (the poster and wrapper render on the server), `posterImage` and `thumbTime` now work, and Mux plays through `<mux-video>`. Only `video`, `controls`, `resetOnPlay`, `className`, `ref`, `playing`, `muted`, `loop`, `onReady`, `onPlay`, `onPause`, `onEnded`, `onError`, `onTimeUpdate` and `onProgress` are forwarded. Other react-player props are ignored with a dev warning.

**Migration Advice**

New code should use `UniversalVideo` directly. Sites that import the old components need no changes, but should check the behavior notes above, especially callers of `MuxVideo` that read React event fields, and callers of `BackgroundVideo` that pass `play` only to start playback. `@mux/mux-video-react` is no longer a library dependency; remove any direct imports of it in your own code. `react-player` is no longer used by the library, so a site that has no other use for it can drop it.

## Poster, loading and error behavior (UniversalVideo)

- Posters: a Mux video now requests its Mux thumbnail as the fallback poster in every mode (one extra image request for Mux autoplay and background videos), at `DEFAULT_MUX_POSTER_TIME` (0.04 s) unless `posterTime` or the editor's thumbnail time is set. In click mode the poster stays until play is requested. In autoplay and background modes with a native player it stays until a frame has been painted (`VideoState.framePainted`), so a preloaded paused first frame never replaces it. With provider (native) controls on a native video the poster steps aside once the player mounts so the controls are reachable. A dev-only warning fires once when an autoplay or background video has no poster at all.
- Spinner: the loading ring shows only while a play is wanted and nothing is painted, or while buffering, and never over a visible poster.
- Errors: a mounted player that presents no frame within 12 s of a play request moves to `error` ("The player did not start"; TikTok and Spotify are exempt). Media errors retry (up to twice) unless the load was aborted or the format is unsupported. While in `error`, the provider's own layer is hidden so only one error message shows.
- Controls placement: YouTube controls now overlay like every other source. `controlsPlacement="below"` is still available.
- Iframe providers get `autoplay` at mount only after a user click (and TikTok in autoplay and background modes); otherwise the in-view trigger decides, so they no longer start while off screen.
- Debug: `window.__UV_DEBUG = true` or the `debug` / `debugLabel` props log mount decisions, adapter events, commands and status changes with warnings for failures (`library/videos/debug.ts`).

## `useVideoScrollTrigger` and handle trigger methods

`library/videos/trigger/useVideoScrollTrigger.ts` drives a `UniversalVideo` (with `trigger={false}`) from a GSAP ScrollTrigger, for videos the built-in IntersectionObserver cannot judge, such as a video behind a sticky or pinned cover. Options: `handle`, `trigger` (element), `start`, `end`, `endTrigger`, `pauseWhenOut` (default true), `once` and `markers`. It is built on `useAnimation`. `UniversalVideoHandle` gains `playFromTrigger()` and `pauseFromTrigger()`, which write the trigger origin, so a manual play or pause still steps the trigger aside until `releaseManualControl()`. It pauses the video on creation when it starts out of range (`trigger={false}` leaves autoplay and background videos playing from mount). It does not use the `maxConcurrent` limiter.

**Migration Advice**

Existing GSAP code that calls `handle.play()` and `handle.pause()` keeps working (those are manual control). Switch to the hook if you want the trigger to yield to the user's own play and pause.

`useVideoScrollTrigger` now owns the trigger while it is attached: it calls the new `handle.claimTrigger()`, and the built-in in-view trigger (`useInViewTrigger`) stays idle for that video (no play, pause or `maxConcurrent` slot) until the claim is released on cleanup. Before, a video with the default trigger plus the hook was replayed by the IntersectionObserver right after the hook paused it under a cover. `trigger={false}` is no longer needed with the hook; leave `trigger` at its default (autoplay and background players then no longer start at mount either). Custom trigger code that calls `playFromTrigger`/`pauseFromTrigger` itself should call `claimTrigger()` and run the returned release function on cleanup.

## Sanity `video` type: new fields, `VideoField` and projection changes

The shared `video` type in `library/sanity/reusables.tsx` gains `cloudflare` as a `sourceType`, and the fields `thumbnail`, `mode`, `loop`, `muted`, `controls`, `startTime`, `endTime`, `chapters`, `title`, `mainContent`, `jsonLd` and `privacy`. `posterImage` now shows for every source, not only Mux. Field builders live in `library/sanity/video/videoFields.ts`, and the type uses a custom input (`VideoInput`) with a poster panel and a "Generate from source" button. URL validation now uses `parseVideoUrl()` from `library/videos/providers/parse.ts` instead of the `react-player` regexes. DASH (`.mpd`) URLs are rejected. The hand-written `VideoField` type in `library/sanity/assetMetadata.ts` now includes `VideoFieldAdditions`, and the `reform::video` projection adds `thumbTime`, `createdAt`, `staticRenditions` and `playbackPolicy` on `muxVideo.data`.

A video field can be marked as the hero (LCP) video with schema `options: { lcp: true }`. This only changes the Studio input; the section component must pass the same value as the `priority` prop. The option is typed by `library/sanity/video/lcpOption.ts`, which augments `ObjectOptions` in `@sanity/types`.

**Migration Advice**

Re-run `sanity schema extract` and typegen after taking this revision so `sanity.types.ts` picks up the new fields. Add `@sanity/types` to the site's `package.json` at the version `sanity` resolves (the starter uses `^6.20.0`); the `lcp` augmentation needs it to be resolvable from the site root. Add `options: { lcp: true }` to the video field of hero sections and pass `priority` to `UniversalVideo` there.

## Video lookup route and `VideoConfigProvider`

"Generate from source" and the poster panel call a same-origin route that the site provides. Create `app/(sanity)/api/video-lookup/route.ts` (see the starter) as a thin wrapper around `library/videos/server/lookup.ts`: a `GET` handler with `dynamic = "force-dynamic"` that rejects requests whose `sec-fetch-site` is not `same-origin`, parses the query with `parseLookupTarget`, and calls `runLookup` or `lookupCopy`. `library/videos/server/muxTokens.ts` signs Mux playback JWTs for signed playback IDs, using keys from the site's own environment.

`VideoConfigProvider` (`library/videos/config.tsx`) holds site-wide defaults: `analytics`, `maxConcurrent`, `lookupEndpoint` and `canTrack`. It is optional, since `UniversalVideo` falls back to defaults, but the starter renders it inside `app/components/Providers/index.tsx`.

**Migration Advice**

Add the route file and wrap the app in `VideoConfigProvider` (inside the existing client providers). Video analytics are off by default and only push to a `dataLayer` that already exists.

## SanityImage `noLqip` prop and `*.inline.svg` icons

`SanityImage` has a new `noLqip` prop that skips the low-quality blur placeholder entirely. `UniversalVideo` posters use it so a blur never shows.

The video controls import their icons as `*.inline.svg` React components. Every consuming site's Turbopack config must handle that suffix, as the starter's `next.config.ts` does with `turbopack.rules["*.inline.svg"]` and `@svgr/webpack` (`ssr: true`). Sites without that rule fail to build as soon as they import `UniversalVideo`.

**Migration Advice**

Add the `*.inline.svg` rule to `next.config.ts` if the site does not have it. Pass `noLqip` anywhere a blur placeholder must never appear.

# 2026-10-26

## Lighthouse workflow waits for the server, fails on 0 routes or a failed deploy, and masks secrets

`.github/workflows/lighthouse.yml` now starts the server in the background and polls it until it answers (up to 5 minutes) instead of sleeping 5 seconds, so `unlighthouse-ci` no longer scans 0 routes against a server that is still building. It fails the job when `ci-result.json` has 0 routes, and the check then reads "Lighthouse Failed". "Deploy preview" no longer has `continue-on-error`, so a failed deploy turns the job red (including PRs where `LIGHTHOUSE_PAT` is not available, such as Dependabot). A new first step masks every `SECRETS_JSON` value so secrets no longer show in step env logs. The checkout now uses `persist-credentials: false`, because the persisted `GITHUB_TOKEN` made the deploy action fail with "Repository not found" on `reformcollective/lighthouse` even with a valid `LIGHTHOUSE_PAT`.

**Migration Advice**

Bump the workflow SHA in the site's `call-lighthouse.yml` to pick this up.

## oxlint 1.89 needs oxlint-tsgolint 7.x, and oxfmt 0.74 reformats slightly

The shared `library/config/oxlint.ts` uses `defineConfig` and `jsPlugins` from `oxlint`. `oxlint` 1.89 declares a peer dependency on `oxlint-tsgolint` `>=7.0.2003`, so a site on the old 0.x `oxlint-tsgolint` gets a peer error. `oxfmt` 0.74 also formats a few constructs differently from 0.56, for example a lone `css` template passed to `f.responsive` is now hugged, and `package.json` key order can change.

**Migration Advice**

Sites that take `oxlint` ^1.89.0 must also take `oxlint-tsgolint` ^7.0.2005. Sites that take `oxfmt` ^0.74.0 should run the formatter once and commit the result separately, so the reformat is isolated from other changes.

## next-sanity 13.4 types `libraryFetch` data as stega-branded

`next-sanity` 13.4 types the `data` returned by `sanityFetch` as `StegaBranded` unless `stega` is the literal `false`. `libraryFetch` in `library/sanity/live.tsx` passes `stega` as a runtime value, so every caller's data became branded and failed to type-check. The runtime data is unchanged. `libraryFetch` now returns its result through a documented cast to `LibraryFetchResult<QueryString>`, so callers keep the clean TypeGen types they had before.

**Migration Advice**

Sites that take `next-sanity` ^13.4.0 need this library revision, otherwise `libraryFetch` callers get TS2322 errors. No call-site changes are needed. Callers that read strings for logic still need `stegaClean`, as before, since the data can contain stega characters when stega is on.

## sanity 6.20 needs `--force` on the dev schema watcher

`sanity schema extract --watch` in `sanity` 6.20 refuses to start when `schema.json` already exists, which it does after any earlier lint or typegen run ("Schema file already exists ... Pass `--force` to overwrite it"). `pnpm dev` then exits because the `sanity-schema:dev` service fails. The script lives in each site's own `package.json`, so the library cannot fix it for them.

**Migration Advice**

Sites that take `sanity` 6.20 or later should change the `sanity-schema:dev` wireit command to `sanity schema extract --watch --force`. The `sanity-typegen:check` command does not need the flag, because wireit clears its output first.

Separately, and not caused by this upgrade: `sanity schema extract --watch` only watches `sanity.config.*` and `schema*/**` by default. Sites whose schemas live under `sanity/schemas/` can optionally add `schemaExtraction: { watchPatterns: ["sanity/**/*.{ts,tsx}"] }` to `defineCliConfig` in `sanity.cli.ts` so schema edits are picked up (the starter does this).

## Next 16.4 no longer recognizes `experimental.viewTransition`

Next 16.4 dropped the `experimental.viewTransition` config key, so it was removed from the starter's `next.config.ts`. `library/ViewTransition.tsx` uses React's own `ViewTransition`, which ships in React 19.3.

**Migration Advice**

Sites on Next 16.4 must remove `experimental: { viewTransition: true }` from `next.config.ts` and need React 19.3 or later.

## @sanity/icons 5 has no named icon exports at its root

`@sanity/icons` 5 no longer exports named icons such as `CogIcon` from `"@sanity/icons"`. The root export is now a lazy icon-name map, and each icon lives at its own subpath, for example `@sanity/icons/Cog`. `library/sanity/reusables.tsx` and `library/link/staticLinkType.ts` now import from subpaths, which only exist in `@sanity/icons` 5. Version 4 was not checked.

A root named import still type-checks in most cases but fails when the code runs, so lint does not reliably catch it.

**Migration Advice**

Sites that take this library revision need `@sanity/icons` ^5.2.3 (`sanity` 6.20 already depends on it). Change your own root icon imports to subpaths, for example `import { CogIcon } from "@sanity/icons/Cog"`.

## vanilla-extract turbopack-plugin 0.1.4 breaks the vanilla split loader without a vite override

`@vanilla-extract/turbopack-plugin` 0.1.4 pulls `@vanilla-extract/compiler` onto vite 8.1.0, which cannot parse the library's JSX under tsconfig `jsx: preserve` ("Failed to parse source for import analysis") and breaks `vanilla-split-loader.ts`. The library floor stays at `^0.1.3`, but that range already admits 0.1.4, so any site whose lockfile resolves 0.1.4 or later hits this.

**Migration Advice**

Any site whose lockfile resolves `@vanilla-extract/turbopack-plugin` 0.1.4 or later must add `overrides: "@vanilla-extract/compiler>vite": 7.3.2` to their `pnpm-workspace.yaml` until the loader is made compatible.

Open issue and re-check notes: [KNOWN-ISSUES.md](KNOWN-ISSUES.md).

## Scrubbed video and scrubbed image sequence components

Adds `library/scrub` with two scroll-scrubbed components that draw to a canvas: `ScrubbedVideo` (an `.fsv` clip, decoded with WebCodecs and rendered with WebGL) and `ScrubbedImageSequence` (a numbered set of image frames, no extra dependency). Both are driven by a GSAP ScrollTrigger inside `useAnimation` and share one prop surface, so a section can swap between them. `createSequenceControl` (for handing frames between a timeline and scroll), `SettleMode` and the `springScrub` driver live alongside them. See `library/scrub/README.md`.

They exist because scrubbing a `<video>`'s `currentTime` stops repainting on Safari once the tab has been in the background.

`ScrubbedVideo` needs `@plutotcool/fsv`, declared as an **optional peer dependency** pinned to `0.5.1` (the package is v0 and its API is not stable). Projects that only use `ScrubbedImageSequence` need not install it. Note that it depends on `node-av` (ffmpeg bindings, installed through a lifecycle script) for its Node converter, which the browser renderer does not use. In a pnpm 11 project you will be asked to set `node-av` in `allowBuilds`; `false` is enough for `ScrubbedVideo`.

Compared with the copies that lived in `reform-go-ai`: callbacks (`onReady`, `onLoaded`, `onProgress`, `onPriorityLoaded`) and `progressCurve` may now be inline functions and no longer rebuild the animation or reload the clip, a resize no longer reloads frames, changing `scrubFrom`, `priority` or `controlRef` now takes effect, and `ScrubbedVideo` gains `onError`. `extend`, `readable` and `after` were not ported.

**Migration Advice**

Sites that take this library revision must either install the peer (`pnpm add --save-exact @plutotcool/fsv@0.5.1`) or exclude `library/scrub/ScrubbedVideo.tsx` from their `tsconfig.json`. Without one of these, lint fails with TS2307 (cannot find module `@plutotcool/fsv`), because `tsconfig.json` includes every `.tsx` file and `ScrubbedVideo.tsx` has a type import from the package. `@plutotcool/fsv` peers on `@types/node` ^25, so sites on `@types/node` 26 may see a peer warning. A site with its own copy of `FsvSequence` / `ScrubbableSequence` and `app/lib/{springScrub,settleFrame,sequenceControl}` can switch to `ScrubbedVideo` / `ScrubbedImageSequence` from `library/scrub/*` (named exports, imported by file; there is no barrel) and delete the local copies, unless it uses `extend`, `readable` or `after`, which have no equivalent yet.

To use `ScrubbedVideo`, install the peer: `pnpm add --save-exact @plutotcool/fsv@0.5.1`.

In the starter, `@plutotcool/fsv` is also a root devDependency only so `tsc` can typecheck `ScrubbedVideo`; for library consumers it stays an optional peer.

# 2026-09-23

## `useSectionTheme` tracks any fixed element, at any height

`useSectionTheme(ref)` used to read the section behind a 1px strip placed `ref`'s height down from the top of the viewport — the bottom edge of a header, assuming the header sits at the very top. It couldn't track anything else, and there was only ever one result: the shared theme read by `useHeaderMode`.

It now takes options:

```ts
useSectionTheme(ref, { offset?: number, shared?: boolean })
```

- `offset` places the strip as a percentage of the element's height from its top edge, measured from where the element actually is on screen. Defaults to `50`, the center.
- `shared` (default `true`) publishes to the shared theme, as before. Pass `false` and the hook returns its own theme without touching the shared one, so a second fixed element — a bar pinned to the bottom of the screen, say — can track the section behind it independently of the header.

The initial scan after a route change now checks the same strip, rather than "any part of the section is below the header".

**Migration Advice**

The default strip moved from the header's bottom edge to its center, so a header switches slightly earlier as a boundary scrolls up behind it. To keep the old behavior exactly, pass `{ offset: 100 }`. A better choice is usually the height of the header's text, so the switch lands where the text is.

# 2026-09-21

## Reversed marquees no longer flip forward on screen

`Marquee` pauses its loop while off screen and resumes it when it scrolls back in. That resume called `loop.play()`, and in GSAP `play()` always runs a timeline _forward_, clearing its reversed flag. `horizontalLoop`/`verticalLoop` implement `reversed` as `tl.reverse()`, and an `IntersectionObserver` fires as soon as it starts observing — so a marquee passed `reversed` reversed for a frame and then ran forward like every other row, for the whole life of the page.

It now calls `loop.resume()`, which resumes without touching direction. For a forward marquee the two are identical, so nothing changes unless you were passing `reversed`.

This only ever affected the automatic visibility resume. The wheel-stop handler already branched on `reversed` and picked `play()` or `reverse()` correctly, which is why a reversed marquee would snap back to its intended direction after you scrolled it by hand.

**Migration Advice**

None — this is a fix. If a project worked around it by re-calling `reverse()` from `onLoopChange`, that workaround is now redundant and will fight the observer; drop it.

# 2026-08-13

## Shared FAQ schema primitives

`library/sanity/reusables` now exports `faqItem` and `faqItems()`, so projects no longer hand-roll a question/answer array in every section that needs an FAQ.

`faqItem` is a factory returning a registered object type, which matters twice over. Sanity typegen emits a named export for every registered type, so registering it gives you a stable `FaqItem` in `sanity.types.ts` — components should type their props against that instead of reaching into a specific section's query result, which welds them to one project's section name and typegen output. And because registration happens in each project's own `sanity.config.ts`, the factory arguments are where a project decides what its editors can produce. **Changing the available marks never requires editing the library.**

`faqItems()` is a field factory returning the array field. It defaults to `name: "items"` and `of: [{ type: "faqItem" }]`, and accepts `name`, `title`, `description`, and `of` so a schema can rename the field, hold two FAQ fields at once, or supply a richer answer member type.

Called bare, `faqItem()` gives you the common set already switched on: bold and italic decorators, bulleted and numbered lists, and a link annotation, with block styles at `normal` only. All of these already have renderers in `library/sanity/PortableText`, so they display correctly with no component code — and because those defaults live in the `library` cascade layer, an unlayered project rule restyles them without needing a `components` override.

Pass `styles`, `lists`, `decorators`, or `annotations` to change that surface for your project:

```ts
faqItem({ lists: [] }) // no list treatment in the design
faqItem({ decorators: [], lists: [] }) // plain paragraphs and links only
faqItem({ annotations: [] }) // no links in answers
faqItem({ decorators: [{ title: "Italic", value: "em" }] }) // italic, no bold
faqItem({ annotations: [faqLink, myTooltip] }) // keep the default link, add your own
```

Each option **replaces** its default list rather than merging with it, and there is no per-mark removal. So an empty array removes a whole category, but dropping a single mark means passing the ones you are keeping — as in the italic-only line above. The exception is `styles`, where Sanity re-inserts `normal` whenever it is missing, so `styles: []` still leaves you with `normal`.

`faqLink` is exported so you can keep the default link annotation while replacing the rest.

Note the asymmetry when trimming: schema richness is additive-safe and subtractive-painful. Adding a decorator later is backward compatible. Removing one after content exists does not rewrite that content — the mark stays in the stored portable text and still renders, since the renderers in `library/sanity/PortableText` are unconditional. What you lose is the Studio control, leaving spans carrying a mark editors can no longer apply or clear. So trim at scaffold time, **before** editors start authoring — not after.

Nothing visual ships here. The accordion component itself stays in the project, where it can be restyled per design; `@base-ui/react` remains a project dependency and is intentionally not added to `library/package.json`.

**Migration Advice**

This is additive — existing schemas are unaffected. To use it, register `faqItem` in your project's Sanity config alongside `video` and `youtube`:

```ts
// sanity.config.ts
import { faqItem, video, youtube } from "library/sanity/reusables"

schema: {
	types: [youtube, video, faqItem() /* ... */]
}
```

Note `faqItem()` is called — it is a factory, and this call site is where you tune what editors can write.

`faqItem` **must** be registered before you use `faqItems()`, or the Studio will error on an unknown type.


# 2026-06-10

## Site URL moved to the compile-time API

`library/siteURL` now resolves deployment URLs through `compileTime`, so app code can import `siteURL` directly without carrying a runtime environment check into the browser bundle.

**Migration Advice**

Remove site url determining code from your next config, it isn't used anymore.


# 2026-06-07

## Upgraded to next-sanity 13

`next-sanity` has been upgraded to version 13

Published content revalidation now runs through `library/sanity/liveProxy`. The
proxy keeps a server-owned Sanity Live Content API subscription alive, posts
exact sync-tag invalidations through `/api/live`, refreshes connected browsers,
and broad-revalidates on startup when missed publish events are possible.

Draft mode still renders upstream `SanityLive` so draft previews keep using the
stock next-sanity live behavior.

**Migration Advice**

Rename layout imports/usages from `SanityLive` to `SanityRuntime`:

```tsx
import SanityRuntime, { sanityFetch } from "sanity/lib/live"
```

Keep re-exporting `library/sanity/liveProxy` from `app/(sanity)/api/live/route.ts`.

Include `reformLiveStateType` from `library/sanity/liveState` in the project's Sanity schema types.

## Sanity link field 1.6 preview

The preview `sanity-plugin-link-field` 1.6 tarball is now vendored at `library/vendor/sanity-plugin-link-field-1.6-preview.tgz`. This preview build repairs link objects whose destination field exists but whose `type` value is missing, so projects should prefer the plugin fix over app-level normalizer workarounds.

**Migration Advice**

Update `sanity-plugin-link-field` to the vendored version at `library/vendor/sanity-plugin-link-field-1.6-preview.tgz`.

## config and script updates

`library/config` now includes shared TypeScript helpers for Oxlint and Oxfmt config.

The starter has also migrated to smarter typegen scripts. AGENTS.md reflects this, so you'll want to pull those from the starter.

**Migration Advice**

Create root-level `oxlint.config.ts` and `oxfmt.config.ts` files that re-export `library/config/oxlint.ts` and `library/config/oxfmt.ts`.

Copy the wireit scripts from the starter. Reference commit: https://github.com/reformcollective/reform-next-starter/commit/648ab8a

## `useHMR` refactor

- `useHMR` now requires `HMRProvider`.
- `"beforeReload"` and `"afterReload"` event types are removed — use `"beforeRefresh"` and `"afterRefresh"` for both cases.
- `useHMR` may fire multiple `afterRefresh` events for each `beforeRefresh`.
- `SteadyHotScroll` moved to `library/SteadyHotScroll`.

# 2026-06-04

## Sanity query size optimizations

Sanity has a 300KB request body limit. To help keep queries below that size, asset metadata projections now use groq functions.

`library/sanity/assetMetadata` now exports `assetMetadataFunctions`, which defines `reform::image`, `reform::images`, `reform::video`, `reform::videos`, `reform::link`, and `reform::links` for use in groq queries.

`libraryFetch` now also warns when a GROQ query passed to `sanityFetch` exceeds 200kb.

**Migration Advice**

Prepend `assetMetadataFunctions` to any query that uses asset functions and update your query to use groq functions directly.

Before:

```ts
import { imageField, linkField, videoField } from "library/sanity/assetMetadata"

const pageQuery = defineQuery(`
	*[_type == "page"][0] {
		${imageField("myImageField")}
		${videoField("myVideoField")}
		${linkField("myLinkField")}

		myImageListField[] {
			...,
			"data": {
				"lqip": asset->metadata.lqip,
				"url": asset->url
			}
		}
	}
`)
```

After:

```ts
import { assetMetadataFunctions } from "library/sanity/assetMetadata"

const pageQuery = defineQuery(`
	${assetMetadataFunctions}

	*[_type == "page"][0] {
		"myImageField": reform::image(myImageField),
		"myVideoField": reform::video(myVideoField),
		"myLinkField": reform::link(myLinkField),

		"myImageListField": reform::images(myImageListField),
		"myVideoListField": reform::videos(myVideoListField),
		"myLinkListField": reform::links(myLinkListField),

		richTextField[] {
			...,
			_type == "inlineImage" => reform::image(@)
		}
	}
`)
```

# 2026-05-20

## Link fields support SMS and document downloads

The shared link resolver and GROQ projection now support the `sms` and `document` link types from `sanity-plugin-link-field` PR 35. `document` links resolve to the uploaded Sanity file asset URL and pass a `download` attribute through `library/link`.

Projects can use the packed PR build at `library/vendor/sanity-plugin-link-field-pr35-91e3ddb.tgz` until upstream publishes a release.

# 2026-05-12

## CI now validates `pnpm test`

The reusable code checks workflow now runs `pnpm test` before building. In starter projects, this exercises the root Wireit `test` target and runs the library test script through `./library:test`.

# 2026-05-08

## Consolidated Sanity live helpers

Sanity live/draft runtime helpers now use a single public entrypoint: `library/sanity/live`.

The old helper-specific imports have been removed:

- `library/sanity/reusableFetch`
- `library/sanity/reusableFetchClient`
- `library/sanity/SanityLiveProxy`
- `library/sanity/SanityPreviewStatusToast`
- `library/sanity/SanityVisualEditingOverlay`
- `library/sanity/FirefoxFix`

`library/sanity/liveProxy` and `library/sanity/disableDraftMode` are still separate because they are route/server helpers.

**Migration Advice**

```ts
// before
import {
	LibraryLive as SanityLive,
	libraryFetch as sanityFetch,
} from "library/sanity/reusableFetch"

// after
import {
	LibraryLive as SanityLive,
	libraryFetch as sanityFetch,
} from "library/sanity/live"
```

Remove any direct imports of `FirefoxFix`, `SanityLiveProxy`, `SanityPreviewStatusToast`, or `SanityVisualEditingOverlay`; those are now internal to `LibraryLive`.

# 2026-05-07

## Image object fit and position are CSS-only

`StaticImage`, `SanityImage`, and `UniversalImage` no longer accept `objectFit` or `objectPosition` props. Set `object-fit` and `object-position` in CSS instead.

`SanityImage` hotspot positioning now reads the rendered `object-fit` value at runtime and only computes hotspot offsets when the computed fit is `cover`. The computed hotspot `object-position` is applied in the library CSS layer, so caller `object-position` CSS overrides it through the cascade.

`SanityImage` now accepts a `quality` prop for Sanity CDN image quality, matching the existing `StaticImage` quality API.

**Migration Advice**

```tsx
// before
;<UniversalImage src={image} objectFit="contain" objectPosition="top center" />

// after
const Image = styled(UniversalImage, [
	f.responsive(css`
    object-fit: contain;
    object-position: top center;
  `),
])
```

# 2026-05-05

## Removed styled utility alias exports

`library/styled` no longer exports the named aliases `fresponsive`, `ftablet`, `fmobile`, or `unresponsive`.

Use the `f` utility object instead.

**Migration Advice**

```ts
// before
import { css, fresponsive, styled, unresponsive } from "library/styled"

fresponsive(css`
  padding: 20px;
`)

unresponsive(css`
  position: fixed;
`)

// after
import { css, f, styled } from "library/styled"

f.responsive(css`
  padding: 20px;
`)

f.unresponsive(css`
  position: fixed;
`)
```

# 2026-05-04

## `compileTime` is now exported from `library/compile-time`

`compileTime` has moved out of `library/styled` because it is not part of the styled API. Import it from `library/compile-time` instead.

The vanilla splitter now requires every `compileTime(...)` call to be awaited. This keeps sync and async build-time values using the same call shape, and prevents async values from being emitted into the bundle before they resolve.

```ts
import { compileTime } from "library/compile-time"

export const syncValue = await compileTime(() => "serialized at build time")
export const asyncValue = await compileTime(async () => {
	return await fetchBuildTimeValue()
})
```

`compileTime` still returns the callback result directly. The required `await` is intentional because awaiting a non-Promise value is a no-op, while awaiting a Promise ensures it resolves before bundling continues.

**Migration Advice**

```ts
// before
import { compileTime, css } from "library/styled"

const value = compileTime(() => "build-time value")

// after
import { compileTime } from "library/compile-time"
import { css } from "library/styled"

const value = await compileTime(() => "build-time value")
```

## Sanity data attribute helper now uses serializable context

`createSanityDataAttribute` has been replaced by `getSanityDataAttribute`.

**Migration Advice**

Attribute context includes document id, type, and a path to the relevant section on the page:

```tsx
const sectionContext = {
	sanityDataAttribute: {
		documentId: relevantPage._id,
		documentType: relevantPage._type,
		pathPrefix: `sections[${index}]`,
	},
}
```

Then update section call sites:

```tsx
import { getSanityDataAttribute } from "library/sanity/getSanityDataAttribute"

;<div data-sanity={getSanityDataAttribute(sanityDataAttribute, "title")} />
```

# 2026-05-01

## Simpler slug resolvers

The library now expects each project `sanity/lib/slug-resolver.ts` to export two project-specific route representations:

- `documentPaths`: JavaScript document-to-path/title rules for already-fetched Sanity documents
- `documentPathProjection`: a GROQ expression that resolves paths at query time

Shared document helper plumbing now lives in `library/sanity/document-helpers`. Project slug resolver files define route behavior, while document helpers provide linkable type extraction, production URL creation, and Presentation location resolution.

**Migration Advice**

Update `sanity/lib/slug-resolver.ts` to this shape:

```ts
import { defineDocumentPaths } from "library/sanity/define-document-paths"

export const documentPaths = defineDocumentPaths({
	page: (document) => ({
		path:
			document.slug?.current === "home" ? "/" : `/${document.slug?.current}`,
		title: document.title ?? "Untitled Page",
	}),
})

export const documentPathProjection = <T>(document: T) =>
	`
	select(
	  !defined(${document}) => null,
		${document}._type == "page" => select(
			${document}.slug.current == "home" => "/",
			"/" + ${document}.slug.current
		)
	)
` as const
```

Update sanity config to import utilities from `library/sanity/document-helpers`

# 2026-04-30

## removed `fetchAssetMeta` / `enrichAssets`

`fetchAssetMeta` and the `enrichAssets` option on `libraryFetch` / `sanityFetch` have been removed. Asset, video, and link metadata should be resolved inline with `assetMetadataFunctions` and direct `reform::image`, `reform::video`, or `reform::link` calls.

**Migration Advice**

See 2026-04-13

# 2026-04-29

## `useHMR` event types renamed; `useSteadyHotScroll` replaced by `SteadyHotScroll`

`useHMR` no longer uses a WebSocket — it hooks into Next.js's internal dispatcher. The event type strings changed and two new types were added:

| Before        | After                    |
| ------------- | ------------------------ |
| `"prebuild"`  | `"beforeRefresh"`        |
| `"postbuild"` | `"afterRefresh"`         |
| —             | `"beforeReload"` _(new)_ |
| —             | `"afterReload"` _(new)_  |

`useSteadyHotScroll` is no longer exported. Use the `SteadyHotScroll` component instead:

```tsx
// before
useSteadyHotScroll()

// after
<SteadyHotScroll />
```

**Migration Advice**

Update any `useHMR` call sites to use the new event type strings. Replace any `useSteadyHotScroll()` hook calls with a rendered `<SteadyHotScroll />` component (imported from `library/useHMR`).

Note that `SteadyHotScroll` MUST be _below_ ScreenContext to work.

# 2026-04-21

## Live proxy now requires POST to be exported

`liveProxy.ts` now exports both `GET` (SSE) and `POST` (revalidation). The POST handler is how the proxy revalidates the Next.js Data Cache in a proper request context — without it, tag revalidation silently does nothing.

**Migration Advice**

If your `app/(sanity)/api/live/route.ts` explicitly forwards only `GET`:

```ts
// before
export { GET } from "library/sanity/liveProxy"
```

Change it to re-export everything:

```ts
// after
export * from "library/sanity/liveProxy"
```

# 2026-04-17

## Removed extra built-in `f.*` utilities

The default `f` utility surface is now limited to:

- `f.responsive`
- `f.unresponsive`
- `f.fullWidth`
- `f.desktop`
- `f.tablet`
- `f.mobile`
- `f.large`
- `f.small`

The older built-ins `f.scaledResponsive`, `f.allFullWidth`, `f.allDesktop`, `f.allTablet`, and `f.allMobile` are no longer provided by default.

If you want additional utilities, add them in `app/libraryConfig.ts` under `utilities`. These custom utilities are merged into the default `f` set.

**Migration Advice**

If you were using the removed built-ins, paste this into `app/libraryConfig.ts` to restore the previous behavior:

```ts
import { defineLibraryConfig } from "library/defaultConfig"

const tabletBreakpoint = "largeMobile" as const

const tabletRule =
	tabletBreakpoint === "tablet"
		? { breakpoint: "tablet", designSize: "tablet", output: "fluid" }
		: { breakpoint: "tablet", designSize: "mobile", output: "pixel" }

export default defineLibraryConfig({
	tabletBreakpoint,
	utilities: {
		scaledResponsive: [
			{ breakpoint: "mobile", designSize: "mobile", output: "fluid" },
			tabletRule,
			{ breakpoint: "desktop", designSize: "desktop", output: "fluid" },
			{ breakpoint: "fullWidth", designSize: "desktop", output: "fluid" },
		],
		allFullWidth: [
			{
				breakpoint: "mobile",
				designSize: "desktop",
				output: "scaleFullyConfig",
			},
			{
				breakpoint: "tablet",
				designSize: "desktop",
				output: "scaleFullyConfig",
			},
			{
				breakpoint: "desktop",
				designSize: "desktop",
				output: "scaleFullyConfig",
			},
			{
				breakpoint: "fullWidth",
				designSize: "desktop",
				output: "scaleFullyConfig",
			},
		],
		allDesktop: [
			{ breakpoint: "mobile", designSize: "desktop", output: "fluid" },
			{ breakpoint: "tablet", designSize: "desktop", output: "fluid" },
			{ breakpoint: "desktop", designSize: "desktop", output: "fluid" },
			{ breakpoint: "fullWidth", designSize: "desktop", output: "fluid" },
		],
		allTablet: [
			{ ...tabletRule, breakpoint: "mobile" },
			{ ...tabletRule, breakpoint: "tablet" },
			{ ...tabletRule, breakpoint: "desktop" },
			{ ...tabletRule, breakpoint: "fullWidth" },
		],
		allMobile: [
			{ breakpoint: "mobile", designSize: "mobile", output: "fluid" },
			{ breakpoint: "tablet", designSize: "mobile", output: "fluid" },
			{ breakpoint: "desktop", designSize: "mobile", output: "fluid" },
			{ breakpoint: "fullWidth", designSize: "mobile", output: "fluid" },
		],
	},
})
```

# 2026-04-16

## Removed legacy styled system

The legacy `restyle`-based styled system has been removed.

`library/styled` is now the canonical entrypoint for the current alpha styled system. `library/styled/alpha` still exists as a temporary compatibility shim, but the old `library/styled/index.tsx` implementation and its dual-system config hooks are gone.

**Migration Advice**

- Remove any app/library config that selects or references the old styling system (`stylingSystem`, `restyle`, or related legacy wiring).
- Treat `library/styled` as the supported import path going forward.
- If you still import `library/styled/alpha`, it will continue to work for now, but you should migrate those imports to `library/styled`.

# 2026-04-13

## `enrichAssets` now opt-in; `fetchAssetMeta` deprecated

`libraryFetch` / `sanityFetch` previously called `fetchAssetMeta` after every query, recursively enriching image refs with LQIP/aspect-ratio data, Mux video refs with playback metadata, and link objects with a resolved `internalSlug`. This happened automatically with no action required.

That behaviour is now **opt-in**. The `enrichAssets` option defaults to `false`. Calls that relied on automatic enrichment will silently receive un-enriched data unless migrated.

**Why**

Post-query enrichment fired N+1 Sanity API calls per render (one per asset ref) and added a lot of render latency, sometimes up to several seconds. Inline GROQ projections resolve the same data in a single round-trip, which is much faster.

**Migration Advice**

For a quick fix, just enable asset enrichment on all your queries.

Long term, replace post-query enrichment with inline GROQ projections in your query. The patterns below cover all enriched field types:

```groq
# Image — adds lqip and aspectRatio under a `data` key
customImage {
  ...,
  "data": {
    "lqip": asset->metadata.lqip,
    "aspectRatio": asset->metadata.dimensions.aspectRatio
  }
}

# Mux video — adds playback metadata under a `data` key
muxVideo {
  ...,
  "data": {
    "playbackId": asset->playbackId,
    "videoThumbnailUrl": "https://image.mux.com/" + asset->playbackId + "/thumbnail.jpg",
    "videoBlurUrl": "https://image.mux.com/" + asset->playbackId + "/thumbnail.webp?time=0&width=32",
    "videoAspectRatio": select(
      defined(asset->data.aspect_ratio) =>
        string::split(asset->data.aspect_ratio, ":")[0] + "/" + string::split(asset->data.aspect_ratio, ":")[1]
    ),
    "videoDuration": asset->data.duration
  }
}

# Link — adds resolved internalSlug
link {
  ...,
  "internalSlug": select(
    type != "internal" => null,
    !defined(internalLink) => null,
    internalLink->._type == "page" => select(
      internalLink->slug.current == "home" => "/",
      internalLink->slug.current
    ),
    internalLink->._type == "product" => "/products/" + internalLink->store.slug.current,
    internalLink->._type == "collection" => "/collections/" + internalLink->store.slug.current
  )
}
```

Once migrated, remove any explicit `enrichAssets: true` from your `sanityFetch` calls. If you cannot migrate a call-site immediately, pass `enrichAssets: true` to preserve the old behaviour — but note that `fetchAssetMeta` is now `@deprecated` and will be removed in a future release.

Note: `CMSLink.internalSlug` has been widened from `string | undefined` to `string | null | undefined` to match the `null` that GROQ `select()` returns on the fallback path.

Note: any app-level helper types still derived from `DeepAssetMeta<Page>` / asset-meta-enriched schema types should be migrated to the actual query result type. In particular, `GetSectionType` should be generated from the real `PageQueryResult["sections"]` union rather than schema-side asset-meta types; otherwise nullability and enriched-field shapes will be too optimistic after the `fetchAssetMeta` deprecation.

## `isRouteDefined` helper — use instead of `!!link`

A new `isRouteDefined(link)` export is available from `library/link`.

**Why**

`sanity-plugin-link-field` writes an `initialValue` of `{ type: "internal", toNewTab: false }` into every link field when a section is first created in Studio. This means the link field is **never** `null` or `undefined` in the database — it always contains at least a partial object, even when the editor has not selected any destination.

As a result, `!!link` is always `true` for these fields and is an unreliable guard for "does this section link anywhere?". Previously, `fetchAssetMeta` resolved an `internalSlug` onto the link object, but that enrichment did not change the object's truthiness or null out links with no destination — the check was subtly broken in both the old and new systems.

`isRouteDefined` fixes this by running the value through `resolveRoute` and checking whether a URL was produced:

```ts
import { isRouteDefined } from "library/link"

// ✓
const hasLink = isRouteDefined(link)

// ✗ — always true; the link object exists even with no destination selected
const hasLink = !!link
```

# 2026-04-07

## Use published vanilla-extract packages

The library now targets the published npm releases of vanilla-extract rather than PR builds.

**Migration Advice**

Remove any `@vanilla-extract/*` overrides and update to the latest published packages.

# 2026-03-24

## `window.lenis` renamed to `window.lenisInstance`

`lenis@1.3.18` introduced a breaking change: `window.lenis` is now a package-owned metadata object (`{ version?, horizontal?, snap? }`) rather than the Lenis scroll instance. This conflicts with the library's `window.lenis?: Lenis` declaration and causes TypeScript errors if you're on `lenis >= 1.3.18`.

**Migration Advice**

Replace all usages of `window.lenis` with `window.lenisInstance` in your project.

# 2026-02-10

## Component.toString returns className with leading period

`Component.toString` now returns the className with a period to align with styled-components, e.g. `".generated-class"`.

**Migration Advice**

Audit your codebases for usage of `toString` or template literals like `` `${MyComponent}` `` to ensure you don't have any usage in the previous format.

## Removed `within` block

The styled API no longer supports the `within` option for scoped child selectors. Use arbitrary selectors inside **string/template styles only** (e.g. `css\`...\``or string entries in`base`/variant arrays).

**Migration Advice**

Replace `within` blocks with selector syntax inside string or template style blocks. Object-style rules only accept vanilla-extract style (camelCase CSS properties); for any descendant or arbitrary selectors, use string/template styles:

```ts
// before (within is removed)
within: {
  "& > *": { marginBottom: 10 },
  "svg": { fill: "currentColor" },
}

// after — use string/template styles only for selectors
base: [
  { display: "grid" },
  css`
    & > * {
      margin-bottom: 10px;
    }
    svg {
      fill: currentColor;
    }
  `,
]
```

# 2026-01-12

## Removed outdated patches

Removed patches that are unsafe or no longer needed.

**Migration Advice**

You should update the respective packages to their production versions

# 2026-01-05

## Sanity Version Requirements

The library now strictly enforces Sanity v5 and Next-Sanity v12.
The library now enforces `useCdn: true`
The `stega` option has been removed and replaced with `disableStega`.

**Migration Advice**
Upgrade your project's Sanity dependencies:

```bash
pnpm add next-sanity@latest sanity@latest
```

# 2025-12-18

## Experimental React Features (`useEffectEvent`)

The library's `useHMR` hook now uses the experimental `useEffectEvent` API. While this is available in React 19, it may require additional type declarations or configuration if your environment doesn't recognize it yet.

**Migration Advice**
Ensure you are on React 19. If you still see type errors, you may need a specific version of `@types/react`.

# 2025-12-17

## Package Version Overrides

The library now requires specific builds of `@vanilla-extract` to support the "split" loading system in Turbopack. These versions are not yet on the main npm registry and must be overridden in your root `package.json`.

**Migration Advice**
Add the following overrides to your root `package.json`:

```json
"pnpm": {
  "overrides": {
    "@vanilla-extract/compiler": "https://pkg.pr.new/RJWadley/vanilla-extract/@vanilla-extract/compiler@edaedbb",
    "@vanilla-extract/css": "https://pkg.pr.new/RJWadley/vanilla-extract/@vanilla-extract/css@edaedbb",
    "@vanilla-extract/integration": "https://pkg.pr.new/RJWadley/vanilla-extract/@vanilla-extract/integration@edaedbb",
    "@vanilla-extract/next-plugin": "https://pkg.pr.new/RJWadley/vanilla-extract/@vanilla-extract/next-plugin@edaedbb",
    "@vanilla-extract/turbopack-plugin": "https://pkg.pr.new/RJWadley/vanilla-extract/@vanilla-extract/turbopack-plugin@edaedbb",
    "@vanilla-extract/webpack-plugin": "https://pkg.pr.new/RJWadley/vanilla-extract/@vanilla-extract/webpack-plugin@edaedbb"
  }
}
```

# 2025-12-12

## Slug Resolvers (`resolveLink`)

The library now requires a link resolver at `sanity/lib/slug-resolver.ts` to handle internal routing logic inside `UniversalLink`.

**Migration Advice**

For older projects, you can use a simple pass-through:

```typescript
export const resolveLink = (item: any) => item?.slug?.current || "/"
```

# 2025-12-11

## TSConfig Paths (`baseUrl` removal)

The library moved away from `baseUrl: "app"` to the modern `"*": ["./*"]` mapping. In the latest version, the library imports your config as `import "app/libraryConfig"`. The library also has moved from `app/library` to `library`.

**Migration Advice**
You should move the library from `app/library` to `library`.

In a perfect world, you would copy the starter's tsconfig. This will require you to update import paths throughout your app, which is likely best handled by a coding agent or find-and-replace.

If this is too large an undertaking, or if several people are working in tandem such that updating all paths is not feasable, you can add paths to your tsconfig as needed by the library:

```json
"paths": {
  "app/*": ["./app/*"]
}
```

# 2025-12-03

## Workflow Input Changes (`runOnGithubActions`)

The library's CI workflows now require the `runOnGithubActions` input. This boolean controls which runner to use (GitHub Actions' `ubuntu-latest` vs Blacksmith's `blacksmith-4vcpu-ubuntu-2204`).

The input `isSanity` has also been removed.

**Migration Advice**
Update your workflow callers to pass the new input:

```yaml
with:
  runOnGithubActions: false # use Blacksmith runners
```

# 2025-11-25

## `BackgroundVideo` File Move

The `BackgroundVideo` component was moved from the `sanity/` directory to a new `videos/` directory within the library.

**Migration Advice**
Update any imports in your project:

```typescript
// Old
import { BackgroundVideo } from "library/sanity/BackgroundVideo"
// New
import { BackgroundVideo } from "library/videos/BackgroundVideo"
```

# 2025-10-10

## Next.js 16 & `withVanillaSplit`

Introduced the `withVanillaSplit` Next.js plugin to support the newer styling system. This plugin and the newer styling system rely on Turbopack features only available in **Next.js 16 or greater**. You'll also need to install `@vanilla-extract/css`

**Migration Advice**
Upgrade to Next.js 16 and wrap your `next.config.ts`:

```typescript
import { withVanillaSplit } from "library/vanilla/withVanillaSplit"
export default withVanillaSplit(nextConfig)
```

# 2025-08-20

## Fetching API Renames

To avoid naming conflicts with Sanity's official exports, the library renamed its core fetching utilities.

- `sanityFetch` → `libraryFetch`
- `SanityLive` → `LibraryLive`

**Migration Advice**
The simplest path is to update your `sanity/lib/live.ts` to act as a bridge so you don't have to rename every usage in your app:

```typescript
export {
	libraryFetch as sanityFetch,
	LibraryLive as SanityLive,
} from "library/sanity/reusableFetch"
```

## Grid API Change

### Grid Detail

`makeResponsiveGrid` now requires `sourceDesignWidth` (number) instead of the `scaleFully` (boolean) toggle. It uses this to calculate the max-width of the grid container.

**Migration Advice**
Replace the scalefully option with the corresponding source design sizes in your `layout.tsx` file.

# 2025-06-09

## `SanityLive` Prop Removal

`SanityLive` changed from accepting configuration props to using internal hooks (`useDraftModeEnvironment`, `useIsPresentationTool`) to determine its state.

**Migration Advice**
Remove any props passed to `<SanityLive />` in your `layout.tsx`.
