# Pilgrimage

## Rules

- **Reuse existing UI and design patterns.** Before adding or changing UI,
  inspect the application for existing components and patterns. Reuse its
  buttons, cards, fonts, styling, layouts, and interactions wherever an
  equivalent already exists. Do not generate replacement UI, duplicate
  components, or introduce new patterns for an existing purpose. Extend the
  shared component when needed, keeping it consistent with the application.

- **Use the existing test environment.** Validate changes through the
  repository's existing test setup and application workflows. Do not create
  new test environments, standalone demo apps, or parallel testing setups.

- **Ask for build time when adding a building.** Before assigning construction
  timing to a new building, ask the user how long it should take unless they
  have already specified a duration. State the timing basis: uninterrupted work
  by a full crew of ordinary settlers at 1× game speed. Apply the agreed duration
  to gameplay and the playground's build-time estimates through the shared
  construction calculation.

- **All visual testing belongs in the shared playground.** `/assets` and
  `AssetPlayground` host characters, animals, buildings, maps, paths and placement. Use `AssetEditorFrame`, `AssetEditorWorkspace`, and the same
  property sections, tuners, resizable sidebars, mobile drawers and preview stage as the character
  and building editors. `PLAYGROUND_TOOLS` in `lib/asset-playground.ts` owns the
  tool selector. Add scenarios and presets inside these tools; do not create
  separate test pages, lab frames, navigation or per-case control panels. Keep
  drafts when switching tools and pause hidden simulations and previews. Drive
  deterministic game checks through the existing `DebugHandle` and benchmark
  scripts. Use the shared left sidebar for entity and scenario selection, the canvas
  for previews, and right-side disclosure sections for properties. Use Base UI
  through the shared chrome controls for buttons, dropdowns, checkboxes, sliders,
  dialogs and tooltips. Keep view choices in the canvas header and animation
  playback in its footer. Characters and buildings open to blank isometric staging maps with assets at game scale;
  animate character sequences in place, pausing offscreen and for reduced motion. Put explanations in the shared help tooltips; keep labels,
  values and live status visible. Stack labels above fields and tuners with
  consistent spacing; keep checkbox labels inline. Avoid nested cards and
  repeated borders.
  Game tuning, tree editing, texture catalogues and sprite pipeline inspection
  belong here too. Use `AssetEditorContent` for tools without a preview sidebar.
  All non-game pages share `WorkspaceFrame` navigation and surfaces; reference
  documents use `WorkspaceDocument` for section navigation. Do not add separate
  page chrome for a new tool or reference page. All panels and help use the
  existing olive workspace tokens. Scene canvases use `TERRAIN.grass.color` and the isometric tile grid. Documents, forms, catalogues and pipeline inspection use the themed chrome surface. Use the game wheel response and drag panning in asset previews; do not add zoom controls. Document navigation uses smooth anchor scrolling with scroll-synchronized selection; scrollbars appear only while scrolling and use theme colors.
  Reserve UnifrakturCook for panel and page titles, document headings, loading splash titles and the homepage wordmark. Use Geist for all list rows (including entity names), navigation, controls, body text, HUD and canvas labels; never apply the display face to list items. Preview controls belong in the common
  canvas dock via `AssetEditorCanvasControls`, never on separate coloured bands.
  Redirect retired URLs to the matching playground tool, preserving
  their shared settings.

- **Generated assets must fit the late Dark Ages to early Middle Ages.**
  Apply this to characters, clothing, accessories, instruments, tools,
  buildings, vehicles, and other authored or generated artwork. Check materials,
  construction, and silhouettes against the intended period and region; broad
  medieval or fantasy references do not establish era accuracy. If a requested
  asset or feature is clearly far outside this timeframe, explain the mismatch
  and ask the user whether they want an intentional exception before creating
  or implementing it. An exception already explicitly approved by the user
  remains authorized and does not need to be confirmed again.

- **Pixels must be uniform throughout the app.** Use the character's apparent
  pixel size as the reference for trees, scenery, edges, selection outlines,
  shadows, and effects, regardless of whether artwork is procedural, generated,
  or a static asset. Match visual pixel size through asset/material settings and
  outline sampling in the existing renderer. Do not replace render passes or
  increase unbounded render-target sizes to enforce this visual rule. Check the
  result beside a character at the same zoom, including selection and overlap.

- **All new walking characters use the shared leg rig and ground contacts.**
  Follow [assets/WALKING.md](assets/WALKING.md) for stride calculation, knee
  posture, movement timing, and validation. Travelers, monks, new outfits and
  carrying poses must use the same distance-driven walk and planted-foot logic.
  Derive travel speed from the rendered rig's stride and scale; do not copy a
  magic speed or stride from another character. Regenerate every affected
  character family after rig changes, using fresh asset versions. Keep action
  frame counts and timing from the selected asset's metadata.

- **Every animated character exposes an editable rig.** People, animals (including birds), outfits and future character families must show a **Show rig** option in the shared asset playground. Use the global `CharacterAnimationDock`, `CharacterRigInspector` and `JointOverlay` components: the same bottom direction previews, numbered keyframe timeline, key markers and pose controls for every family; never build a separate rigging UI for a new species. Expose frame scrubbing, pose keys and editable gait/action timing, with saved per-character settings and portable import/export. The preview and game must use those settings through the same rig; retain fixed bone lengths and planted-foot contacts when editing.

- **Property panels are opt-in development tools.** For a branch that needs the
  World tuning sidebar, set `NEXT_PUBLIC_PROPERTY_PANELS=1` in that workspace's
  gitignored `.env.local` and restart `npm run dev` (or run
  `NEXT_PUBLIC_PROPERTY_PANELS=1 npm run dev`). Leave it unset elsewhere.
  Production builds always omit the sidebar, even with the flag set. Keep player
  controls such as settlement building available without the tuning sidebar.
  Traffic density is the exception: keep its compact control visible in production.

- **Releases and documentation have shared ownership rules.** Follow
  [docs/releases.md](docs/releases.md). The post-merge GitHub Action owns version
  increments and changelog entries; feature workspaces must leave those fields
  alone. Batch game-doc and GitHub documentation reviews about every ten releases
  in one dedicated workspace, using the generated review checklist.

- **Local dev tabs are named after the git branch.** Every locally running dev
  version of this app must set its browser tab title to the current branch name,
  so several Conductor workspaces running side by side stay tellable apart. The
  branch is resolved once at dev-server boot in `next.config.mjs`
  (`NEXT_PUBLIC_GIT_BRANCH`, empty outside `next dev`) and applied as the root
  `metadata.title` in `app/layout.tsx`, where the title template overrides every
  per-page title. Production titles are unchanged. Keep this wired up when
  touching either file or adding new routes with their own metadata.

- **Link Paper frames wherever they are used.** UI work in this repo is
  designed in Paper (https://app.paper.design). Whenever a Paper frame is
  created for a screen or component, include a link to that frame in every
  place the work lands: the PR description, the commit message, the PR's note
  in the shared context folder, and a `@see` line in the doc comment of the
  component it describes. A frame link
  looks like `https://app.paper.design/file/<file-id>/<page-id>`; the game UI
  lives on the "UI" page of the "Creative cloud" file. Agents
  read Paper frames through the Paper MCP server, never by scraping the web
  app, which is client-rendered and needs a login. The server is local to the
  Paper Desktop app (`http://127.0.0.1:29979/mcp`, HTTP transport) and starts
  when a file is open there; register it once with
  `claude mcp add paper --transport http http://127.0.0.1:29979/mcp --scope user`
  or install the `paper-desktop` plugin from the `paper-design/agent-plugins`
  marketplace.

- **Keep all project context in the shared Obsidian folder.** Durable context
  for Pilgrimage lives in Tom's Obsidian vault at
  `~/Library/CloudStorage/GoogleDrive-*/My Drive/Obsidian/Global Context/Pilgrimage`
  (resolve the glob; only one Google Drive account has this folder). Read its
  root note, `Pilgrimage.md`, before non-trivial work; it explains how the
  folder is organised and how notes are written. Write back anything a future
  agent would need: Tom's decisions, research, external integrations, build and
  test quirks, debugging recipes. Put it in the matching subfolder
  (`Background/`, `Research/`, `External Integrations/`, `Build Process/`) and
  update an existing note rather than adding a duplicate. Do not leave it only
  in a chat, a workspace's `.context/` folder (lost when the workspace is
  archived) or one harness's private memory. **Every pull request gets a note**
  in `Pull Requests/`, named `PR <number> - <title>` from
  `Templates/PR note template.md`, created when the PR is opened: the PR link
  and branch, links to every Paper frame used, a brief description of what
  changed and why, and notes on decisions and follow-ups. Add the merge date and
  release version after it merges, and list it in `Pull Requests/Pull Requests.md`.
  The repo remains the source of truth for code and rules; notes summarise and
  link to repo files instead of copying them. The repository is public: never
  write the vault's absolute path (it contains an account email) or any
  secret into the repo or the vault.
