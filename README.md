# 🏏 Cricket Auction Game

Multiplayer cricket auction game — friends-only rooms (no AI), or solo vs bots. Built for live classroom play.

**▶ Live game:** https://game-iwt.vercel.app

## Leagues & rules

| League | Purse / cap | Teams | Squad | Overseas max |
|---|---|---|---|---|
| IPL Mega | ₹120 cr | 10 | 18–25 | 8 |
| IPL Mini | ₹35 cr + 8 retained per team | 10 | 15–18 | 8 |
| WPL | ₹15 cr | 5 | 15–18 | 6 |
| BBL | A$3.18m cap | 8 | 15–18 | 3 |
| WBBL | A$772k cap | 8 | 15 | 5 |

Real franchises and real players with roles, nationality, base prices and ratings.
Standard auction flow: marquee sets first, hammer timer, standard bid increments,
jump bids, pass, purse/squad/overseas limits enforced server-side, an accelerated
round for unsold players, and final standings with squad scores.
BBL/WBBL sign players directly in real life, so those two are auction adaptations
of their real salary caps and squad limits.

## How to play

1. Open the live link, enter your name, pick a league (and Mega/Mini for IPL) and your team.
2. **Solo:** "Play solo vs bots" starts instantly.
3. **With friends/class:** "Create friends-only room" → share the 6-letter room code or invite link.
   Everyone joins and picks a different team; the host starts once at least 2 players
   have picked. **No AI/bots in rooms** — the auction happens only between the teams
   picked by people in the room; unpicked teams sit out and get no players.
4. Bid with the Bid / Jump bid buttons before the hammer timer runs out, or Pass.
   Host can pause/resume/end.

## Tech

Vanilla HTML/CSS/JS front end + one Vercel serverless function (`api/game.js`).
Room state is persisted in a private Vercel Blob store (one JSON blob per room,
ETag-conditional writes with retry), so classmates joining from different
phones all reach the same room even across serverless instances and cold
starts. Per-player secret tokens mean nobody can bid as another team.
One dependency (`@vercel/blob`) and no build step; the function needs
`BLOB_READ_WRITE_TOKEN` (created automatically when the Blob store is linked
to the Vercel project). Without it, rooms fall back to in-memory for local dev.

## Run locally

```bash
npx vercel dev   # serves the site + /api/game
```

## Deploy

Push to GitHub and import the repo in Vercel (framework preset: Other, no build
command), or deploy the files directly with the Vercel CLI/MCP `create_deployment`.
