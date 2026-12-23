<p align="center"><img src="assets/banner.png" alt="motion-killer: one prompt, finished video" width="100%"></p>

<p align="center">
  <img src="https://img.shields.io/badge/Agent%20Skill-1-E10600?style=flat-square" alt="Agent Skill">
  <img src="https://img.shields.io/badge/Claude%20Code-Opus%205.6-111111?style=flat-square" alt="Claude Code: Opus 5.6">
  <img src="https://img.shields.io/badge/ChatGPT%20Codex-Astra%206.3-111111?style=flat-square" alt="ChatGPT Codex: Astra 6.3">
  <img src="https://img.shields.io/badge/GPU-not%20required-F4F1EA?style=flat-square" alt="GPU: not required">
  <img src="https://img.shields.io/badge/audio-original%2C%20--14%20LUFS-E10600?style=flat-square" alt="audio: original, -14 LUFS">
  <img src="https://img.shields.io/badge/license-MIT-444444?style=flat-square" alt="license: MIT">
</p>

<p align="center"><b>Your next motion designer is a prompt.</b><br>
You write one message, and Opus 5.6 or Astra 6.3 writes the brief, designs the frames, animates them on the beat, adds the sound, renders a 1080p 60 fps MP4 and checks it before you see it.</p>

<p align="center"><img src="assets/demo.gif" alt="A video made with motion-killer" width="432"></p>

<p align="center"><sub>Made from one prompt: "a video with the 10 best motion repos for Opus 5.6, warm orange design, one card per repo, cut to the music".</sub></p>

---

## 🔪 What it kills

| The old way | With motion-killer |
|---|---|
| Brief, storyboard, After Effects, sound, export, revisions | One prompt and one "looks good" |
| Screen recording that drops frames | Frame-by-frame capture, every frame exact |
| Stock music and licence headaches | 56 effects and 4 music beds synthesized on your machine |
| "It's done" before anyone checked it | Automatic QA: fonts, overlaps, loudness, fps, frozen and flashing frames |
| A GPU workstation | Any laptop or cloud box with 4 CPU cores |

---

## 🚀 Install

### Let your agent do it

Paste this into Claude Code or Codex:

```text
Clone https://github.com/w1nklerr/motion-killer into a temporary folder, read skills/motion-killer/SKILL.md and tell me in 3 lines what it does.
Then copy skills/motion-killer into my skills folder (~/.claude/skills/ for Claude Code, ~/.agents/skills/ for Codex), never over a skill I already have.
```

### Or two commands

**Claude Code (Opus 5.6)**

```bash
git clone --depth 1 https://github.com/w1nklerr/motion-killer.git /tmp/motion-killer
```

```bash
mkdir -p ~/.claude/skills && cp -rn /tmp/motion-killer/skills/motion-killer ~/.claude/skills/
```

**ChatGPT Codex (Astra 6.3)**

```bash
git clone --depth 1 https://github.com/w1nklerr/motion-killer.git /tmp/motion-killer
```

```bash
mkdir -p ~/.agents/skills && cp -rn /tmp/motion-killer/skills/motion-killer ~/.agents/skills/
```

> [!NOTE]
> If Codex doesn't list the skill after a restart, your version may still read `~/.codex/skills/`: copy it there instead. For one project only, use `.claude/skills/` or `.agents/skills/` inside that project.

**Requirements:** Node 20+, Python 3 and a machine that can run Chromium. The first time you ask for a video, the skill copies its workspace into your folder and runs `setup.sh`, which installs FFmpeg, numpy, the npm packages and Playwright Chromium from official sources.

---

## 💬 Use it

```text
Use motion-killer: a 15 second vertical promo for my habit tracker app, dark with a lime accent, three features, end on the App Store button.
```

```text
Use motion-killer: the 10 most starred AI agent repos this month as cards, one per beat, warm paper look.
```

```text
Use motion-killer: show how a neural network learns, explainer style, 1920x1080, 30 seconds.
```

1. The first time, the agent sets up the workspace and tells you which tools really work.
2. It writes the brief, checks the facts it puts on screen and looks at stills before rendering anything.
3. You get a half-resolution preview with a contact sheet. Reply with changes or "go".
4. The final renders in full quality and only arrives once every check passes.

---

## 🧰 Templates

<p align="center"><img src="assets/templates.png" alt="The repo-cards, code-to-render and blank templates" width="100%"></p>

| Template | Best for |
|---|---|
| `repo-cards` | Lists of repos, tools, products or tips: a card deck with art for every item, tabs, a counter and a final grid |
| `code-to-render` | "Watch it get built": code types over a ghost of the result, a scan line reveals the render and a lens shows the code underneath |
| `blank` | Everything else: a GSAP timeline with a Three.js scene, counters and an SVG chart to start from |

The agent picks one from your prompt, then replaces every text, colour and piece of art. Templates are starting points, not the look of every video.

---

## ⚙️ How it works

```text
prompt → brief.md → template → GSAP timeline (+ Three.js, Canvas, SVG) → stills → sound cues on the same timeline
       → browser QA → mix to -14 LUFS → frame-by-frame Chromium capture → H.264 + AAC → media QA → your MP4
```

- **One timeline drives everything.** The page exposes `seek(t)`, so every frame is rendered exactly, however slow the machine.
- **Sound is placed where motion happens.** Each cue sits on the timeline next to the animation it belongs to, with ducking under the big hits.
- **Every render is a new version.** `preview_v01`, `preview_v02`, `final_v01`… nothing gets overwritten.

---

## ❓ FAQ

<details>
<summary><b>Does it really replace a motion designer?</b></summary>

For short promos, lists, explainers, kinetic type and UI animation, it does the whole job from one prompt. For character animation or a brand film with a shot-by-shot creative director, treat it as a very fast first draft.
</details>

<details>
<summary><b>Do I need a GPU?</b></summary>

No. On 4 CPU cores a 20 second 1080x1350 video at 60 fps renders in about 2 minutes, and a preview in about 1.
</details>

<details>
<summary><b>Can I publish the sound?</b></summary>

Yes. Every effect and music bed is synthesized locally by `gen_sfx.py`. If you bring your own licensed track, the agent measures its tempo, cuts to it and puts the credit on screen.
</details>

<details>
<summary><b>Which agents does it work with?</b></summary>

Any agent that reads Agent Skills (`SKILL.md`) and can run shell commands: Claude Code with Opus 5.6 and ChatGPT Codex with Astra 6.3 are the ones it was built for. A model that can watch video also watches the preview; the contact sheet and the automatic checks work everywhere.
</details>

<details>
<summary><b>Is it official?</b></summary>

No. It's a community project, not affiliated with or endorsed by Anthropic or OpenAI.
</details>

---

## 🙏 Credits and license

Released under the [MIT license](LICENSE). The workspace installs these from npm under their own licences: [GSAP](https://github.com/greensock/GSAP) (GreenSock standard license), [three.js](https://github.com/mrdoob/three.js) (MIT), [Vite](https://github.com/vitejs/vite) (MIT), [Playwright](https://github.com/microsoft/playwright) (Apache-2.0) and fonts from [Fontsource](https://github.com/fontsource/fontsource) (SIL Open Font License). FFmpeg is installed from your system's package manager.

⭐ If it saved you a day in After Effects, star the repo so others can find it.
