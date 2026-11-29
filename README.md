# Tester recruitment page

Static site, no build step: `index.html`, `styles.css`, `script.js`.

## 1. Set the campaign

Edit `CONFIG` at the top of `script.js`:

| Key | What it does |
|---|---|
| `appName`, `studio` | Name in nav, hero, intro credit, footer |
| `poolAmount`, `currency`, `locale` | Reward pool (for example `50000`, `"INR"`, `"en-IN"`) |
| `totalSlots` | Tester seats (15) |
| `claimedSlots` | Seats already taken. Update by hand as people join |
| `testDays` | Test length shown in the plan, form and FAQ |
| `signupDeadline` | Countdown target |
| `formEndpoint` | URL that receives sign-ups as a JSON POST (Formspree, Getform, Google Apps Script). Empty means demo mode: nothing is sent |

Per-tester share = `poolAmount / totalSlots`, calculated automatically.

## 2. Add your images

Put them in `images/` with these names. A missing image falls back to a gradient.

| File | Where | Shape |
|---|---|---|
| `hero.jpg` | Full-screen hero | 16:9 landscape, subject on the right (text sits on the left) |
| `mission-1.jpg` | Mission 01 card | 4:5 portrait |
| `mission-2.jpg` | Mission 02 card | 4:5 portrait |
| `mission-3.jpg` | Mission 03 card | 4:5 portrait |
| `score.jpg` | Reward pool background (shown dimmed) | 16:9 |
| `join.jpg` | Sign-up background (shown dimmed) | 16:9 |

Using `.png` or `.webp`? Change the paths at the top of `styles.css`.

### ChatGPT prompts

Use the same style line on every image so they match:

> Style: cinematic crime-thriller key art, neon sunset palette (hot pink, orange, gold, teal), painted realism, dramatic rim light, film grain, no text, no logos.

- **hero**: Wide shot of a coastal city skyline at sunset, palm trees, a lone figure holding a glowing phone on the right third, empty dark sky on the left for text.
- **mission-1**: Close-up of hands holding a phone in a neon-lit car at night, screen glow on the face.
- **mission-2**: A phone screen cracking into glowing pink shards, debris frozen mid-air.
- **mission-3**: A desk at night with a notebook, coffee and a phone, a city view through blinds.
- **score**: An open briefcase full of glowing gold coins, warm light.
- **join**: Silhouettes of a crew of five standing in front of a sunset, seen from behind.

## 3. Scroll story (top of page)

The first section is pinned while you scroll, and the scroll position seeks `images/story-scrub.mp4`. The browser decodes the video on the GPU, so scrubbing costs almost no CPU, and the script only runs while the page is moving.

`story-scrub.mp4` is made from the original `images/story.mp4` (640x360): each frame upscaled 4x with the Real-ESRGAN general v3 model and resized to 1920x1080, then 48 fps (in-between frames added by motion interpolation, for smooth scrubbing) with a keyframe every 6 frames so seeking is instant. When scrolling stops, the page settles on the nearest original frame, because the in-between frames are blends and less sharp. The page loads it whole into memory first, so seeking works on any server.

- Desktop: the video fills the screen; on the last shot it slides right so the text has room.
- Phones: the video is twice the screen width and the camera follows the coin (`PHONE_X` in `script.js`).
- Text lines are the `.beat` elements in `index.html`; `data-in` / `data-out` are scroll progress 0..1, timed to the video.

### Changing the video

Use the highest resolution you can export (1920x1080 or more); the current source is only 640x360, which limits sharpness. Then:

```bash
cp new-video.mp4 images/story.mp4
ffmpeg -i images/story.mp4 -an -vf "minterpolate=fps=48:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,hqdn3d=1.5:1.5:3:3,scale=1600:900:flags=lanczos,cas=0.5,format=yuv420p" -c:v libx264 -preset slow -crf 19 -g 6 -keyint_min 6 -sc_threshold 0 -movflags +faststart images/story-scrub.mp4
ffmpeg -i images/story-scrub.mp4 -frames:v 1 -q:v 3 images/story-poster.jpg
```

For a 1080p or 4K source, drop `hqdn3d` and `cas`, and set `scale=1920:1080`. If the new video's timing differs, adjust the `.beat` timings and `CHAPTERS` / `PHONE_X` in `script.js`.

## 4. Preview and publish

```bash
python -m http.server 5507
```

Open http://127.0.0.1:5507. To publish, upload the folder to any static host (Netlify, Vercel, GitHub Pages, Firebase Hosting).
