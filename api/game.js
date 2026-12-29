// Multiplayer room state for the Cricket Auction Game.
// Rooms are persisted in a private Vercel Blob store (one JSON blob per room)
// so any serverless instance can serve any request — classmates joining from
// different phones/instances all see the same room. Writes use ETag
// conditional puts (ifMatch) with retry, so concurrent bids/polls cannot
// silently overwrite each other. In-memory Map is only a local-dev fallback
// when BLOB_READ_WRITE_TOKEN is absent.
const crypto = require("crypto");
const { LEAGUES } = require("../data.js");

const rooms = (global.__auctionRooms = global.__auctionRooms || new Map());
const LOT_MS = 15000, EXTEND_MS = 7000;

const uid = () => crypto.randomBytes(8).toString("hex");
const token = () => crypto.randomBytes(18).toString("hex");
function roomCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

// ---- Persistent room store (private Vercel Blob, one JSON blob per room) ----
let _blob = null;
function blobSdk() { if (!_blob) _blob = require("@vercel/blob"); return _blob; }
const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const roomPath = code => "rooms/" + code + ".json";
function serializeRoom(room) {
  const { league, ...rest } = room; // league data is static; rehydrate on load
  return JSON.stringify({ ...rest, version: (room.version || 0) + 1, updatedAt: Date.now() });
}
function deserializeRoom(text) {
  const room = JSON.parse(text);
  room.league = LEAGUES[room.leagueId];
  if (!room.league) throw new Error("Room data is corrupted");
  return room;
}
// Returns { room, etag } or null when the room does not exist.
const roomCache = (global.__auctionRoomCache = global.__auctionRoomCache || new Map());
async function loadRoom(code) {
  if (!hasBlob()) { const room = rooms.get(code); return room ? { room, etag: null } : null; }
  const { get, head } = blobSdk();
  // Fast path for polls: one head() to check the ETag; if unchanged since we
  // last loaded/saved this room on this instance, reuse the cached copy
  // instead of downloading the whole room JSON again.
  let etag = null;
  try { etag = (await head(roomPath(code))).etag; } catch (e) { if (/not.?found/i.test(e.message || "")) return null; }
  const cached = roomCache.get(code);
  if (etag && cached && cached.etag === etag) {
    const room = deserializeRoom(cached.text);
    return { room, etag };
  }
  let result;
  try { result = await get(roomPath(code), { access: "private", useCache: false }); }
  catch (e) { if (/not.?found/i.test(e.message || "")) return null; throw e; }
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const text = await new Response(result.stream).text();
  if (etag) roomCache.set(code, { etag, text });
  return { room: deserializeRoom(text), etag };
}
// Saves room. With etag, the write only succeeds if nobody else wrote since
// we loaded (throws BlobPreconditionFailedError otherwise). Without etag and
// with createOnly, fails if the room already exists.
async function saveRoom(room, etag, createOnly) {
  room.version = (room.version || 0) + 1; room.updatedAt = Date.now();
  if (!hasBlob()) { rooms.set(room.code, room); return; }
  const { put } = blobSdk();
  const { league, ...rest } = room;
  const putResult = await put(roomPath(room.code), JSON.stringify(rest), {
    access: "private", addRandomSuffix: false, allowOverwrite: !createOnly,
    contentType: "application/json", cacheControlMaxAge: 60,
    ...(etag ? { ifMatch: etag } : {})
  });
  // Cache what we just wrote; its ETag comes from the put result when present.
  try { roomCache.set(room.code, { etag: putResult && putResult.etag ? putResult.etag : null, text: JSON.stringify(rest) }); } catch (e) { roomCache.delete(room.code); }
}
const isConflict = e => e && (e.name === "BlobPreconditionFailedError" || /precondition|already exists/i.test(e.message || ""));
// Snapshot of meaningful state (ignores bot scheduling jitter) to decide
// whether a poll that ticked bots actually changed anything worth saving.
function snapshot(room) {
  const { league, botNextAt, version, updatedAt, ...rest } = room;
  return JSON.stringify(rest);
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function increment(league, bid) {
  if (league.currency === "inr") { // lakh
    if (bid < 100) return 5; if (bid < 200) return 10; if (bid < 500) return 20; if (bid < 1000) return 25; return 50;
  }
  if (bid < 100000) return 5000; if (bid < 300000) return 10000; return 25000;
}
function rulesFor(league, format) {
  if (league.id === "ipl" && format === "mini")
    return { purse: league.miniPurse, squadMin: 15, squadMax: 18, overseasMax: league.overseasMax };
  return { purse: league.purse, squadMin: league.squadMin, squadMax: league.squadMax, overseasMax: league.overseasMax };
}
function overseasCount(room, team) {
  const home = room.league.home;
  return team.squad.filter(s => s.c !== home).length;
}
function canBid(room, team, player, amount) {
  const r = room.rules;
  if (team.squad.length >= r.squadMax) return "Squad is full";
  if (player.c !== room.league.home && overseasCount(room, team) >= r.overseasMax) return "Overseas limit reached";
  const slotsAfter = Math.max(0, r.squadMin - team.squad.length - 1);
  const reserve = Math.min(slotsAfter, 3) * room.league.minBase; // keep some purse back, but never trap a team out of filling its squad
  if (amount > team.purse - reserve) return "Not enough purse (keeping enough to complete a minimum squad)";
  return null;
}
function log(room, msg) { room.log.unshift({ t: Date.now(), msg }); room.log = room.log.slice(0, 60); }
function feed(room, entry) { room.bidFeed = room.bidFeed || []; room.bidFeed.unshift({ t: Date.now(), ...entry }); room.bidFeed = room.bidFeed.slice(0, 40); }
// Teams actually in the auction. Solo: every team (you + bots). Multiplayer
// room: ONLY teams picked by humans who joined — no AI, unselected teams
// never bid and never receive players.
function activeTeams(room) { return room.solo ? room.teams : room.teams.filter(t => t.ownerId); }
function isActive(room, team) { return room.solo || !!team.ownerId; }

function newRoom(leagueId, format, hostName, solo) {
  const league = LEAGUES[leagueId]; if (!league) throw new Error("Unknown league");
  if (format !== "mini") format = "mega";
  const rules = rulesFor(league, format);
  const byName = Object.fromEntries(league.players.map(p => [p.n, p]));
  const teams = league.teams.map(t => {
    const squad = (format === "mini" && league.retained && league.retained[t.id] || [])
      .map(n => byName[n]).filter(Boolean)
      .map(p => ({ n: p.n, r: p.r, c: p.c, s: p.s, price: 0, retained: true }));
    return { id: t.id, name: t.name, color: t.color, ownerId: null, ownerName: null, isBot: false, purse: rules.purse, squad };
  });
  const retainedNames = new Set(teams.flatMap(t => t.squad.map(s => s.n)));
  const pool = league.players.filter(p => !retainedNames.has(p.n));
  // Marquee first (by base price), shuffled within bands, like real auction sets.
  const queue = shuffle(pool).sort((a, b) => b.b - a.b).map(p => p.n);
  const room = {
    code: roomCode(), league, leagueId, format, rules, status: "lobby", solo: !!solo,
    hostId: null, participants: [], teams, queue, unsold: [], round: 1,
    current: null, log: [], bidFeed: [], lastResult: null, createdAt: Date.now(), botNextAt: 0, difficulty: "normal"
  };
  return room;
}
function addParticipant(room, name, teamId) {
  const p = { id: uid(), name: String(name || "Player").slice(0, 24), token: token(), teamId: null };
  room.participants.push(p);
  if (!room.hostId) room.hostId = p.id;
  if (teamId) pickTeam(room, p, teamId);
  return p;
}
function pickTeam(room, participant, teamId) {
  if (room.status !== "lobby") throw new Error("Auction already started");
  const team = room.teams.find(t => t.id === teamId); if (!team) throw new Error("Unknown team");
  if (team.ownerId && team.ownerId !== participant.id) throw new Error(team.name + " is already taken");
  for (const t of room.teams) if (t.ownerId === participant.id) { t.ownerId = null; t.ownerName = null; }
  team.ownerId = participant.id; team.ownerName = participant.name; participant.teamId = teamId;
}
function startAuction(room) {
  if (room.status !== "lobby") return;
  if (room.solo) {
    for (const t of room.teams) if (!t.ownerId) { t.isBot = true; t.ownerName = t.id + " Bot"; }
  } else {
    const picked = room.participants.filter(p => p.teamId);
    if (picked.length < 2)
      throw new Error("Wait for at least one friend to join and pick a team — rooms are friends-only, no AI. Or use Play solo vs bots.");
    for (const t of room.teams) { t.isBot = false; if (!t.ownerId) t.ownerName = null; }
  }
  room.status = "live";
  const active = activeTeams(room);
  log(room, "Auction started — " + room.queue.length + " players in the pool. " +
    (room.solo ? "You vs bots." : "Friends only, no AI: " + active.map(t => t.id).join(" vs ") + "."));
  nextLot(room);
}
function nextLot(room) {
  // Skip lots nobody can take; end when queue + accelerated round are done.
  while (room.queue.length) {
    const name = room.queue.shift();
    const player = room.league.players.find(p => p.n === name);
    const eligible = activeTeams(room).some(t => !canBid(room, t, player, player.b));
    if (!eligible) { room.unsold.push(name); continue; }
    // Teams that cannot bid on this lot at all (squad full / overseas full /
    // purse) count as auto-passed, so the lot can close promptly.
    const blocked = activeTeams(room).filter(t => canBid(room, t, player, player.b)).map(t => t.id);
    room.current = { player, bid: 0, leaderTeamId: null, passed: [...blocked], blocked, endsAt: Date.now() + LOT_MS, startedAt: Date.now() };
    room.botNextAt = Date.now() + 900 + Math.random() * 900;
    log(room, "Now auctioning: " + player.n + " (" + player.r + ", " + player.c + ")");
    return;
  }
  if (room.round === 1 && room.unsold.length) {
    room.round = 2; room.queue = shuffle(room.unsold); room.unsold = [];
    log(room, "Accelerated round: unsold players return.");
    return nextLot(room);
  }
  room.current = null; room.status = "done";
  log(room, "Auction complete!");
}
function placeBid(room, team, amount) {
  const cur = room.current; if (!cur || room.status !== "live") throw new Error("No live lot");
  if (!isActive(room, team)) throw new Error(team.id + " is not playing in this room");
  if (!room.solo && team.isBot) throw new Error("AI does not play in multiplayer rooms");
  if (cur.leaderTeamId === team.id) throw new Error("You already lead this lot");
  const min = cur.bid === 0 ? cur.player.b : cur.bid + increment(room.league, cur.bid);
  if (!Number.isFinite(amount) || amount < min) throw new Error("Bid at least " + min);
  const err = canBid(room, team, cur.player, amount); if (err) throw new Error(err);
  cur.bid = amount; cur.leaderTeamId = team.id;
  cur.passed = cur.passed.filter(id => id !== team.id);
  cur.endsAt = Math.max(cur.endsAt, Date.now() + EXTEND_MS);
  room.botNextAt = Date.now() + 800 + Math.random() * 1400;
  log(room, team.id + " bid " + fmt(room, amount) + " for " + cur.player.n); feed(room, { type: "bid", teamId: team.id, amount, player: cur.player.n });
  maybeCloseEarly(room); // everyone else passed/blocked -> sold now, no timer wait
}
function passLot(room, team) {
  const cur = room.current; if (!cur) return;
  if (!isActive(room, team)) return;
  if (cur.leaderTeamId === team.id) return; // leader cannot pass their own lot
  if (!cur.passed.includes(team.id)) cur.passed.push(team.id);
  log(room, team.id + " passed on " + cur.player.n); feed(room, { type: "pass", teamId: team.id, player: cur.player.n });
  maybeCloseEarly(room);
}
function maybeCloseEarly(room) {
  const cur = room.current; if (!cur || room.status !== "live") return;
  const next = cur.bid === 0 ? cur.player.b : cur.bid + increment(room.league, cur.bid);
  // Active teams that could still outbid / open bidding on this lot.
  const contenders = activeTeams(room).filter(t =>
    t.id !== cur.leaderTeamId && !cur.passed.includes(t.id) && !canBid(room, t, cur.player, next));
  if (contenders.length === 0) return closeLot(room);
  if (room.solo && cur.leaderTeamId && !contenders.some(t => !t.isBot))
    cur.endsAt = Math.min(cur.endsAt, Date.now() + 2500); // solo: don't make the human wait on bots
}
function closeLot(room) {
  const cur = room.current; if (!cur) return;
  if (cur.leaderTeamId) {
    const team = room.teams.find(t => t.id === cur.leaderTeamId);
    team.purse -= cur.bid;
    team.squad.push({ n: cur.player.n, r: cur.player.r, c: cur.player.c, s: cur.player.s, price: cur.bid, retained: false });
    log(room, "SOLD: " + cur.player.n + " to " + team.id + " for " + fmt(room, cur.bid)); feed(room, { type: "sold", teamId: team.id, amount: cur.bid, player: cur.player.n }); room.lastResult = { type: "sold", teamId: team.id, amount: cur.bid, player: cur.player.n, t: Date.now() };
  } else {
    if (room.round === 1) room.unsold.push(cur.player.n);
    log(room, "UNSOLD: " + cur.player.n); feed(room, { type: "unsold", player: cur.player.n }); room.lastResult = { type: "unsold", player: cur.player.n, t: Date.now() };
  }
  room.current = null;
  if (room.status === "live") nextLot(room);
}
function botTick(room) {
  const cur = room.current; if (!cur || room.status !== "live") return;
  const now = Date.now();
  if (now >= cur.endsAt) return closeLot(room);
  if (!room.solo) return; // multiplayer rooms: humans only, AI never bids
  if (now < room.botNextAt) return;
  room.botNextAt = now + 700 + Math.random() * 1300;
  const p = cur.player;
  const bots = shuffle(room.teams.filter(t => t.isBot && t.id !== cur.leaderTeamId && !cur.passed.includes(t.id)));
  for (const bot of bots) {
    const next = cur.bid === 0 ? p.b : cur.bid + increment(room.league, cur.bid);
    // Bot valuation: rating-driven, role-aware, purse-aware.
    const need = Math.max(0, room.rules.squadMin - bot.squad.length);
    const roleCount = bot.squad.filter(s => s.r === p.r).length;
    let value = Math.min(bot.purse * (need >= 8 ? 0.25 : 0.38), p.b * Math.pow(1.16, p.s - 78) * (0.85 + Math.random() * 0.5));
    if (roleCount < 3) value *= 1.2;
    if (need > 6 && p.s >= 88) value *= 0.85; // don't blow the purse on one star early
    if (room.queue.length < 50) value *= 1.7; // late auction: fill squads
    if (room.queue.length < 25) value *= 1.6;
    if (room.round === 2 && need > 0) value = Math.max(value, p.b * 2.2); // accelerated round: fill squads
    if (cur.bid === 0 && Math.random() < 0.08) continue; // some lots start slow
    if (next <= value && !canBid(room, bot, p, next)) {
      try { placeBid(room, bot, next); } catch (e) { /* next bot */ }
      return;
    }
    if (next > value * 1.7 && Math.random() < 0.15) passLot(room, bot);
  }
  maybeCloseEarly(room);
}
function fmt(room, amt) {
  if (room.league.currency === "inr") return amt >= 100 ? "₹" + (amt / 100).toFixed(2).replace(/\.?0+$/, "") + " cr" : "₹" + amt + " lakh";
  return "A$" + amt.toLocaleString("en-AU");
}
function standings(room) {
  return activeTeams(room).map(t => ({
    teamId: t.id, score: Math.round(t.squad.reduce((a, s) => a + s.s, 0) + t.purse / (room.league.currency === "inr" ? 100 : 100000)),
    squadSize: t.squad.length, purse: t.purse
  })).sort((a, b) => b.score - a.score);
}
function publicState(room, participant) {
  botTick(room);
  const cur = room.current;
  return {
    code: room.code, solo: !!room.solo, leagueId: room.leagueId, leagueName: room.league.name, leagueFull: room.league.full,
    leagueNote: room.league.note, format: room.format, status: room.status, round: room.round,
    rules: room.rules, currency: room.league.currency, home: room.league.home,
    queueLeft: room.queue.length, unsoldCount: room.unsold.length,
    participants: room.participants.map(p => ({ id: p.id, name: p.name, teamId: p.teamId, isHost: p.id === room.hostId })),
    teams: room.teams.map(t => ({
      id: t.id, name: t.name, color: t.color, ownerName: t.ownerName, isBot: room.solo && t.isBot, active: isActive(room, t),
      taken: !!t.ownerId, purse: t.purse, squad: t.squad,
      overseas: overseasCount(room, t), passed: cur ? cur.passed.includes(t.id) : false
    })),
    current: cur ? {
      player: cur.player, bid: cur.bid, leaderTeamId: cur.leaderTeamId, endsAt: cur.endsAt,
      passed: cur.passed, blocked: cur.blocked || [],
      nextBid: cur.bid === 0 ? cur.player.b : cur.bid + increment(room.league, cur.bid),
      increment: increment(room.league, Math.max(cur.bid, cur.player.b))
    } : null,
    log: room.log.slice(0, 30), bidFeed: (room.bidFeed || []).slice(0, 25), lastResult: room.lastResult || null, version: room.version || 0,
    standings: room.status === "done" ? standings(room) : null,
    you: participant ? { id: participant.id, name: participant.name, teamId: participant.teamId, isHost: participant.id === room.hostId } : null,
    serverNow: Date.now()
  };
}
function auth(room, tok) {
  const p = room.participants.find(x => x.token === tok);
  if (!p) throw new Error("Invalid player token — rejoin the room");
  return p;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    let body = {};
    if (req.method === "POST") {
      body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      if (!body.action && req.on) { // raw body fallback
        const chunks = []; for await (const c of req) chunks.push(c);
        body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      }
    }
    const q = req.query || {};
    const action = body.action || q.action;

    if (action === "create") {
      for (let attempt = 0; attempt < 5; attempt++) {
        const room = newRoom(body.leagueId || "ipl", body.format, body.name, body.solo);
        if (await loadRoom(room.code)) continue; // code collision, try another
        const participant = addParticipant(room, body.name, body.teamId || (body.solo ? room.teams[0].id : null));
        if (body.solo) startAuction(room);
        const state = publicState(room, participant);
        try { await saveRoom(room, null, true); }
        catch (e) { if (isConflict(e)) continue; throw e; }
        return res.status(200).json({ code: room.code, token: participant.token, state });
      }
      return res.status(500).json({ error: "Could not create a room, please try again" });
    }

    const code = String(body.code || q.code || "").toUpperCase();
    // Load fresh from the persistent store on every request; on a write
    // conflict (someone else bid/joined first) reload and re-apply, so the
    // action is always validated against the latest state.
    for (let attempt = 0; attempt < 4; attempt++) {
      const loaded = await loadRoom(code);
      if (!loaded) return res.status(404).json({ error: "Room not found. Check the 6-letter code and try again, or ask the host to create a new room." });
      const room = loaded.room;
      const before = snapshot(room);
      let participant, extra = {};

      if (action === "join") {
        if (room.status !== "lobby") return res.status(400).json({ error: "That auction has already started" });
        participant = addParticipant(room, body.name, body.teamId);
        extra = { code: room.code, token: participant.token };
      } else {
        participant = auth(room, body.token || q.token);
        const myTeam = () => room.teams.find(t => t.id === participant.teamId);
        if (action === "state") { /* fallthrough */ }
        else if (action === "pick") pickTeam(room, participant, body.teamId);
        else if (action === "start") {
          if (participant.id !== room.hostId) throw new Error("Only the host can start");
          if (!participant.teamId) throw new Error("Pick your team first");
          startAuction(room);
        }
        else if (action === "bid") { const t = myTeam(); if (!t) throw new Error("Pick a team first"); botTick(room); placeBid(room, t, Number(body.amount)); }
        else if (action === "pass") { const t = myTeam(); if (!t) throw new Error("Pick a team first"); passLot(room, t); }
        else if (action === "pause") { if (participant.id !== room.hostId) throw new Error("Host only"); if (room.status === "live") { room.status = "paused"; room.pausedLeft = room.current ? room.current.endsAt - Date.now() : 0; } }
        else if (action === "resume") { if (participant.id !== room.hostId) throw new Error("Host only"); if (room.status === "paused") { room.status = "live"; if (room.current) room.current.endsAt = Date.now() + Math.max(3000, room.pausedLeft || LOT_MS); } }
        else if (action === "end") { if (participant.id !== room.hostId) throw new Error("Host only"); room.status = "done"; room.current = null; log(room, "Host ended the auction."); }
        else return res.status(400).json({ error: "Unknown action" });
      }

      const state = publicState(room, participant); // may tick bots / close lot
      if (snapshot(room) !== before) {
        try { await saveRoom(room, loaded.etag, false); }
        catch (e) {
          if (!isConflict(e)) throw e;
          if (attempt < 3) continue; // reload latest and re-apply
          await saveRoom(room, null, false); // last resort: last-write-wins
        }
      }
      return res.status(200).json({ ...extra, state });
    }
    return res.status(409).json({ error: "The room is very busy — please try that again" });
  } catch (e) {
    return res.status(400).json({ error: e.message || "Something went wrong" });
  }
};
// Exported for local tests
module.exports._test = { rooms, newRoom, addParticipant, startAuction, placeBid, passLot, publicState, closeLot, loadRoom, saveRoom, serializeRoom, deserializeRoom };
