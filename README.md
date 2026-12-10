# Games — Joker web app

Frontend for **Joker** (ჯოკერი), the Georgian four-player trick-taking card game.
Play online with friends in a private room or against bots. Built phone-first: portrait and
landscape, touch controls, safe-area insets, installable to the home screen. Georgian and English UI.

Backend (rules engine, rooms, bots): [LevanJokhadze/GamesBack](https://github.com/LevanJokhadze/GamesBack).

Stack: Vite + React + TypeScript, served as static assets on **Cloudflare Workers**. Card art is
drawn with CSS and inline SVG (the jokers are an original jester drawing, `src/components/JokerArt.tsx`).

## Features

- Registration: nickname, first name, last name and photo are all required (the photo is cropped
  to a square on the phone). "Sign in on another device" gives a private link for your other phones.
- Global leaderboard with chess Elo, your match history, and a summary of every match
  (places, rating changes and the full score sheet).
- Themes: table (green felt, ocean, burgundy, night, wood), card back (red, navy, emerald,
  black & gold) and card faces (classic or four colours). Saved on the device.
- Play in pairs: partners sit opposite, team totals decide the winner.
- Home: play with bots in one tap, create a room for friends, or join with a 5-letter code.
- Lobby: share link (uses the phone's share sheet), seats, add/remove bots, game type and khishti penalty.
- Table: opponents around the table, trick in the centre, your hand fanned to fit any width.
  Tap a card to pick it and tap again to play (single click on desktop). Unplayable cards are dimmed.
- Bidding pad (the dealer's forbidden number is crossed out), trump picker for 9-card deals,
  joker dialog (high/low, and the suit when leading), an always-visible score strip (names and points, or team totals in pairs) that opens the
  full scoreboard by pulka, rules sheet. Game over shows everyone's rating change.
- Reconnects automatically; if you drop out a bot plays your turn after a short wait.
- **Bura** (5 cards, 2 against 2): pick Joker or Bura on the home screen or in the lobby.
  Tap the cards you want (1–5 of one suit to lead, or exactly as many as were led) and press Play.
  Raise (davi, se, chari, panji, shashi), agree with your partner or answer the other team,
  show a bura (5 trumps) or a malyutka (5 of one suit) with one button. Cards that don't beat
  are shown face down to the others. The strip shows the match score to 11; tap it for every
  round. Rules: `src/components/Rules.tsx` / `buraRules` in `src/i18n.ts`, table: `src/components/BuraTable.tsx`.
  Needs the GamesBack version with Bura (merge both together).
- **Poker** (no-limit Texas Hold'em cash table, 2-9 seats, play chips, not rated): third choice on the home
  screen and in the lobby (table size and blinds there). Friends who open the room link mid-game sit down
  at a free seat or in a bot's place; the ☰ menu shows everyone's chips won/lost, stand up, and (host) end
  the game. Portrait phones use a seat layout that keeps the board clear; landscape puts your cards and
  buttons on the right. Table: `src/components/PokerTable.tsx`, rules: `pokerRules` in `src/i18n.ts`.
  Needs the GamesBack version with poker (merge both together).
- **Backgammon** (2 players, match to 1/3/5/7/11 points, default 5, rated): fourth choice on the home screen
  and in the lobby. Doubling cube, gammons and backgammons, Crawford rule. Tap a checker, then where it goes
  (a checker with only one place to go moves at once); Undo until Done. The board is an SVG that fits the
  space it has: longer points on a phone held upright, board left and players right when it is held sideways.
  Table: `src/components/BackgammonTable.tsx`, rules: `bgRules` in `src/i18n.ts`.
  Needs the GamesBack version with backgammon (merge both together).
- **Mafia** (6-12 players, voice, not rated): fourth choice on the home screen and in the lobby (number of
  players there). Dark red theme for the whole room (`data-game="mafia"` on `<html>`). The table shows the
  phase and its clock, every player as a tile (speaker, fouls, candidates, your mafia family, your night
  checks), and what you can do right now. The mic opens by itself on your turn and is blocked otherwise;
  pressing talk or B out of turn asks whether to take a foul (15 s of mic). Night 1 flips your role card.
  Table: `src/components/MafiaTable.tsx`, strings: `src/mafia-i18n.ts`, rules: `mafiaRules` in `src/i18n.ts`.
  Needs the GamesBack version with Mafia (merge both together).
  The room is 3D (`src/components/MafiaScene.tsx`, three.js, loaded only in Mafia rooms): a round table under
  one lamp, a figure on every chair, a card in front of each player (yours face up at the near edge). Name
  plates are HTML laid over the figures; tap a plate or a figure to pick. Night dims the lamp to red and bows
  the heads of everyone not awake. Without WebGL the plates show as a plain grid.
  Sound (`src/mafia-audio.ts`): an original theme made for this game (`public/sounds/mafia/theme-day.m4a`,
  `theme-night.m4a`, synthesized, no outside music) with its own 🎵 switch, softer while someone talks; the
  narrator's line for each phase in Georgian and English (`public/sounds/mafia/{ka,en}/*.m4a`, made with the
  open Piper voices ka_GE-natia and en_GB-alan). Replace any line by dropping in a file with the same name.
- **Chip Joker** (`src/components/ChipsTable.tsx`, room game `chips`): Joker played for play chips, 4 players,
  40 cards with 4 jokers. Bids go into a pot (bid x stake x 10), made bids take bid/10 of it, the rest freezes in
  the bank; khishti pays a 20/30/50% pot commission. After the pulkas the two richest play a 20-card final for the
  bank, with an all-in trick declaration. Pot and bank always on screen, deal results, a deals sheet, rules book in
  Georgian and English (`chipsRules` in `src/i18n.ts`). Not rated.
- **Score sheet for games played in person** (`#/sheet/new`, `src/components/Sheet.tsx`): pick the
  four players from registered accounts (search or "you've played with"), seating order, who deals
  first, game type, khishti and pairs. Each deal: tap what everyone said (dealer's forbidden number
  crossed out, შეტენვა/წაგლეჯვა shown), then what everyone took (the fourth fills in by itself).
  Tap any deal in the table to correct it. The other players follow the sheet live on their own
  phones, and the game counts for rating and history once all four confirm it.

## Development

```bash
npm install
npm run dev     # http://localhost:5173
```

Run the backend next to it (`npm run dev` in GamesBack, port 8787). When the site is opened on
`localhost` or a LAN IP, it talks to port 8787 on the same host, so you can test from a phone on
the same Wi-Fi with `http://<your-computer-ip>:5173`.

## Configuration

| Variable | Meaning |
| --- | --- |
| `VITE_API_URL` | URL of the GamesBack server (production default in `.env.production`: the Railway service), e.g. `https://joker-api.example.com`. Build-time. If empty, the site calls its own origin (use this when the API is routed under the same hostname at `/api/*`). |

Copy `.env.example` to `.env.local` to set it locally.

## Deploy to Cloudflare Workers

1. Deploy GamesBack first and note its URL.
2. `npm install` and `npx wrangler login` (or set `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).
3. Build with the API URL and deploy:
   ```bash
   VITE_API_URL=https://joker-api.example.com npm run deploy
   ```
   This builds to `dist/` and uploads it as a static-assets Worker named `joker-frontend`
   (`wrangler.jsonc`), with single-page-app fallback.
4. Custom subdomain: `routes` in `wrangler.jsonc` is set to `joker.lane.ge`; change it for another domain, e.g.
   `{ "pattern": "joker.example.com", "custom_domain": true }`, and deploy again. Or add it in the
   dashboard under Workers & Pages → joker-frontend → Settings → Domains & Routes.
5. Add that origin to `ALLOWED_ORIGINS` in GamesBack and redeploy the backend.

Using Workers Builds (Git integration) instead: set the build command to `npm run build`, the deploy
command to `npx wrangler deploy`, and add `VITE_API_URL` as a build variable.
