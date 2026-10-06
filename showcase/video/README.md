# Aura Store: the film

A 48-second product film, built in code from real captures of the running app. No screen in it is mocked up: every UI shot is a screenshot or a full-page capture from `showcase/screenshots`, and the hero art (sky, angel, peaks, clouds, the garments) is the site's own. Command Center figures are demo data, and the film says so on screen.

| File | What it is |
|---|---|
| `aura-store-film.mp4` | The promo film: 1920 × 1080, 30 fps, 48 s, with sound |
| `aura-store-film-poster.jpg` | Its cover frame |
| `aura-store-film-preview.webp` | An 11-second silent loop cut from the film (960 × 540, 15 fps), shown in the repository README |

## Storyboard

130 bpm, so one beat is 0.46 s. Every cut and accent lands on a beat.

| Time | Beats | Scene | What happens |
|---|---|---|---|
| 0:00 | 0-8 | Hook | "Aura Store · 2026" types on; AURA STORE springs up letter by letter; "Define your aura."; everything pushes into camera |
| 0:03.7 | 8-16 | Hero reveal | The real home page full frame, slow push-in, clouds drifting in front at two speeds, a light sweep; then the camera pulls back and it settles into a browser window |
| 0:07.4 | 16-28 | The storefront (the drop) | The home page scrolls inside the browser with speed ramps that hold on the garment row and the featured pieces |
| 0:12.9 | 28-38 | Find it fast | Push into instant search ("leather"), cut to the shop filtered to jackets |
| 0:17.5 | 38-48 | Piece to bag | Push to Add to bag, cursor click, the bag drawer slides in |
| 0:22.2 | 48-58 | The Command Center | The overview lands; the KPI row and the revenue chart lift out of the screen in depth |
| 0:26.8 | 58-72 | Montage | Analytics, inventory, orders, an order, customers, promotions, the product editor: one cut every two beats |
| 0:33.2 | 72-82 | The stack | React 18, Vite 5, Motion, TanStack Query, React Router 6, PHP 8.2, MariaDB, PHPMailer, FastAPI + Groq, one per beat with its job |
| 0:37.8 | 82-92 | Every screen | One device frame springs from desktop to tablet to phone, each showing the real capture |
| 0:42.5 | 92-98 | Final hero | The angel rises out of the peaks behind the red word, the garments drift past, RESTLESS AURA returns |
| 0:45.2 | 98-104 | End card | AURA STORE, "A streetwear store and its Command Center.", the stack, Mouhib Hamzaoui · github.com/HMMOUHIB |

The full shot list with sounds per cut is `showcase/tools/promo/docs/shotlist.md`.

## Motion language

- **Springs, not tweens.** Titles land letter by letter on a bouncy spring; screens and cameras move on gentle or snappy springs, so interrupted moves stay physical.
- **Already moving on the cut.** Each scene's title and device are mid-flight on its first frame, so the hit never lands on an empty frame.
- **Depth from real layers.** Clouds in front of the hero, panels lifting out of the Command Center screen, a soft floor shadow under every device.
- **Match cuts.** The full-frame hero becomes the browser window; the desktop frame becomes the tablet, then the phone; the final hero returns to the art the film opened on.
- **One accent.** Signal red, as on the site (the dot, the word, the buttons); everything else is the teal night sky, silver type and grain.
- **Motion blur.** Three sub-frame samples per frame.

## Sound

Synthesized in code, no samples: a D minor house bed with a 16-beat intro and the drop on the storefront, plus effects placed on the same beat grid as the picture. Typing under the hook and the search, a thud and pops as the title lands, impacts on each section (hero, drop, Command Center, end card), whooshes on camera moves and scrolls, clicks on the cursor and on every montage cut, rising blips under the stack, a swell and crash into the final hero, a bell on the logo. Mastered to -14 LUFS integrated, -1 dBTP.

## Rebuild

The film is `showcase/tools/promo/` (a canvas film: `film.js` paints any frame from its time). It is rendered with the motion-reel pipeline (Playwright, ffmpeg, uv):

```sh
# from a folder that contains promo/ and a node_modules with playwright
node <motion-reel>/scripts/render.mjs --film promo --format 16x9 --video-only --fps 30
node <motion-reel>/scripts/sfx.mjs promo && node <motion-reel>/scripts/mix.mjs promo
```

Screens come from `showcase/screenshots`; re-run `capture`, `parts` and `film-shots` in `showcase/tools` after a UI change, then copy the new captures into `promo/assets`.
