# DKV pulse MVP

Live MVP:

https://bongo-seakhoa.github.io/dkv-pulse-mvp/

This folder contains a minimum working browser MVP for the group idea:

> Workers register intent to travel by origin stop, industrial destination, date, and time. DKV sees aggregated demand clusters early enough to validate demand and add capacity with one-day notice where thresholds are met.

## How To Open

Open `index.html` in a browser. No build step is required.

The MVP is client-side only:

- Intent requests are stored in browser `localStorage`.
- The dashboard aggregates local demo data and submitted requests.
- The map draws selected corridors along the road network through OSRM where available, with a local Debrecen corridor fallback if routing is unavailable.
- CSV export creates a downloadable request log for handoff.
- No credentials, API keys, or personal travel tracking are included.

## What It Demonstrates

- Worker-facing mobile intent logging.
- DKV-facing demand anticipation dashboard.
- Road-following route display for the selected origin-to-industrial-zone corridor.
- Threshold logic:
  - `12+` passenger intents: employer validation.
  - `25+` passenger intents: dispatch watch.
  - `45+` passenger intents: extra-bus candidate.
- One-day-notice guardrail: same-day requests are monitoring only.
- Privacy logic: the product concept should use aggregated/k-anonymous clusters, not individual worker tracking.

## Why It Fits The Hackathon

The main analysis warns that low bus-stop usage is not necessarily low demand. It may be weak public-transport usefulness. This MVP gives DKV a way to observe latent demand before workers choose cars.

The app is not a production dispatch system. It is a working prototype for the final pitch and a product direction for the next phase.
