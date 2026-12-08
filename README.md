# Courseware Studio

A local web app that turns the three ROBOOST knowledge tracks into cobot teaching materials for a 7-week course (one day a week, 4 hours a day, week 7 is the 240-minute exam).

## Start it

Run these from this folder (`ROBOOST/10_courseware_studio`):

```powershell
npm install
```

```powershell
copy .env.example .env
```

Open `.env` in Notepad and paste your own API keys. You can leave any of them empty.

```powershell
npm start
```

Then open http://localhost:5178. Without keys, pick the AI "mock" to test the whole flow and the exports.

## How it works

- **Knowledge base** (`knowledge/`): Track 1 core, a swappable machine module (`track1/machines/*.md`, section 1.4), the practice bank, Track 2 blueprint, Track 3 rules, and a swappable visual identity (`track3/identity/*.json`, section 3.2).
- **Week plan** (`knowledge/curriculum.json`): what each week covers, its goals, practice-bank items and the 240-minute schedule. The AI is told what earlier weeks covered and what it must not teach yet.
- **AI team** (pipeline):
  - Research: Gemini with Google Search. Its notes are used for industry context only, never for machine facts.
  - Draft: any provider (Gemini, Mistral, OpenAI or mock).
  - Check: a second AI checks the draft against Track 1 and the week plan.
  - Humanizer: a third pass applies the humanizer writing rules.
  - Images: Gemini or OpenAI, for concept drawings only. Prompts that ask for screens, buttons, wiring or safety parts are blocked (Track 3, 3.5), and those spots become `VERIFIED_ASSET` placeholders for real photos.
- **Markers in the output:**
  - `[REVIEW: ...]`: a fact the teacher must check, because it is not in Track 1.
  - `[VERIFIED_ASSET: ...]`: a real photo is needed.
  - `[AI_IMAGE: ...]`: a concept drawing.
  - `---DOCENT---`: splits the student part from the teacher part.
- **Exports:** Word (Track 3 layout: dark blue header bar, grey TIP box, red SAFETY box, footer with page numbers) and PowerPoint (16:9, speaker notes, photo placeholders).
- Every result is also saved in `output/`.

## Swap the robot or the school

- New robot: in the **Knowledge base** tab, paste a new 1.4 module (follow the protocol in 1.6) and save it under a new id. Then pick it under "Machine".
- New school style: copy `knowledge/track3/identity/smeot.json`, change the name and colours, and restart.

## Model ids

The defaults in `.env.example` come from the provider docs as of Nov 2026, and some could not be checked. If a call fails with "model not found", list your models (`GET /v1beta/models` for Gemini, `GET /v1/models` for Mistral and OpenAI) and change the id in `.env`.

## Test

```powershell
npm test
```

This runs the whole pipeline offline with the mock and writes `output/smoke_test.docx` and `output/smoke_test.pptx`.
