const $ = s => document.querySelector(s);
const LEAGUES = window.GAME_DATA.LEAGUES;
let leagueId = "ipl", format = "mega", teamId = "RCB";
let session = JSON.parse(localStorage.getItem("auctionSession") || "null");
let state = null, pollTimer = null, pollInFlight = false, pending = false;
let lastSig = {}, lastBidKey = "", lastPlayerKey = "", lastResultT = 0, clockOffset = 0;

function fmt(amt, currency) {
  if (currency === "inr") return amt >= 100 ? "₹" + (amt / 100).toFixed(2).replace(/\.?0+$/, "") + " cr" : "₹" + amt + " lakh";
  return "A$" + Number(amt).toLocaleString("en-AU");
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function toast(msg) {
  let el = $("#toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add("show");
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 3200);
}

function renderHome() {
  $("#leagues").innerHTML = Object.values(LEAGUES).map(l =>
    `<button data-league="${l.id}" class="${l.id === leagueId ? "sel" : ""}"><b>${l.name}</b><br><small>${l.teams.length} teams · ${l.players.length} players</small></button>`).join("");
  document.querySelectorAll("[data-league]").forEach(b => b.onclick = () => { leagueId = b.dataset.league; teamId = LEAGUES[leagueId].teams[0].id; renderHome(); });
  $("#formatRow").classList.toggle("hidden", leagueId !== "ipl");
  document.querySelectorAll("[data-format]").forEach(b => {
    b.classList.toggle("sel", b.dataset.format === format);
    b.onclick = () => { format = b.dataset.format; renderHome(); };
  });
  $("#leagueNote").textContent = LEAGUES[leagueId].note;
  $("#teams").innerHTML = LEAGUES[leagueId].teams.map(t =>
    `<button data-team="${t.id}" class="teamBtn ${t.id === teamId ? "sel" : ""}"><span class="dot" style="background:${t.color}"></span><b>${t.id}</b><br><small>${esc(t.name)}</small></button>`).join("");
  document.querySelectorAll("[data-team]").forEach(b => b.onclick = () => { teamId = b.dataset.team; renderHome(); });
}
async function api(payload) {
  const r = await fetch("/api/game", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Request failed");
  return d;
}
function setState(st) {
  if (!st) return;
  if (st.serverNow) clockOffset = st.serverNow - Date.now();
  state = st; renderGame();
}
function enterRoom(code, tok, st) {
  session = { code, token: tok };
  localStorage.setItem("auctionSession", JSON.stringify(session));
  lastSig = {}; setState(st); showGame(); startPolling();
}
// Optimistic bid/pass: paint instantly, reconcile with server, roll back on error.
async function act(payload, optimistic) {
  if (pending && (payload.action === "bid" || payload.action === "pass")) return;
  const prev = state ? JSON.parse(JSON.stringify(state)) : null;
  if (optimistic && state && state.current) {
    pending = true;
    optimistic(state);
    renderGame(true);
  }
  try {
    const d = await api({ ...payload, code: session.code, token: session.token });
    pending = false;
    if (d.state) setState(d.state);
    schedulePoll(60); // immediate confirm sync
  } catch (e) {
    pending = false;
    if (prev) { state = prev; lastSig = {}; renderGame(true); }
    toast(e.message);
    pollOnce();
  }
}
function nextIncrement(currency, bid) {
  if (currency === "inr") { if (bid < 100) return 5; if (bid < 200) return 10; if (bid < 500) return 20; if (bid < 1000) return 25; return 50; }
  if (bid < 100000) return 5000; if (bid < 300000) return 10000; return 25000;
}
function optimisticBid(amount) {
  return st => {
    const c = st.current, me = st.you.teamId;
    c.bid = amount; c.leaderTeamId = me;
    c.increment = nextIncrement(st.currency, amount);
    c.nextBid = amount + c.increment;
    c.passed = (c.passed || []).filter(id => id !== me);
    c.endsAt = Math.max(c.endsAt, Date.now() + clockOffset + 7000);
    const t = st.teams.find(x => x.id === me); if (t) t.passed = false;
    st.bidFeed = [{ t: Date.now(), type: "bid", teamId: me, amount, player: c.player.n, optimistic: true }, ...(st.bidFeed || [])];
  };
}
function optimisticPass() {
  return st => {
    const c = st.current, me = st.you.teamId;
    if (!c.passed.includes(me)) c.passed.push(me);
    const t = st.teams.find(x => x.id === me); if (t) t.passed = true;
  };
}
async function pollOnce() {
  if (!session || pollInFlight || document.hidden) return;
  pollInFlight = true;
  try {
    const d = await api({ action: "state", code: session.code, token: session.token });
    if (d.state && !pending) {
      // Skip re-render when nothing meaningful changed (timer ticks locally).
      const sig = [d.state.version, d.state.status, d.state.current && d.state.current.bid, d.state.current && d.state.current.leaderTeamId, d.state.current && d.state.current.player.n, (d.state.current && d.state.current.passed || []).join(",")].join("|");
      if (sig !== lastSig.poll) { lastSig.poll = sig; setState(d.state); }
      else if (d.state.serverNow) clockOffset = d.state.serverNow - Date.now();
    }
  } catch (e) { /* transient */ }
  pollInFlight = false;
}
function schedulePoll(ms) {
  clearTimeout(pollTimer);
  pollTimer = setTimeout(async () => { await pollOnce(); schedulePoll(state && state.status === "live" ? 400 : state && state.status === "lobby" ? 1200 : 2500); }, ms);
}
function startPolling() { schedulePoll(400); }
document.addEventListener("visibilitychange", () => { if (!document.hidden) pollOnce(); });
// Smooth local countdown, updated without re-rendering the stage.
setInterval(() => {
  if (!state || !state.current || state.status !== "live") return;
  const left = Math.max(0, state.current.endsAt - (Date.now() + clockOffset));
  const bar = $("#timerBar"), txt = $("#timerText"), wrap = $("#timerWrap");
  if (bar) bar.style.width = Math.min(100, left / 150) + "%";
  if (txt) txt.textContent = (left / 1000).toFixed(1) + "s";
  if (wrap) wrap.classList.toggle("urgent", left <= 3000);
}, 100);
function showGame() { $("#home").classList.add("hidden"); $("#game").classList.remove("hidden"); renderGame(); }

function setHTML(id, html, force) {
  if (!force && lastSig[id] === html) return;
  lastSig[id] = html;
  const el = document.getElementById(id); if (el) el.innerHTML = html;
}
function renderGame(force) {
  if (!state) return;
  const s = state, me = s.teams.find(t => t.id === s.you.teamId);
  const invite = location.origin + location.pathname + "?room=" + s.code;
  setHTML("roomBar", `
    <div class="row" style="justify-content:space-between">
      <div><b>${esc(s.leagueFull)}</b> ${s.leagueId === "ipl" ? `<span class="badge">${s.format} auction</span>` : ""}
      <span class="badge">${s.status}${s.round === 2 ? " · accelerated round" : ""}</span>
      <span class="muted">${s.queueLeft} players left</span></div>
      <div>Room <code>${s.code}</code> <button id="copyInvite">Copy invite link</button> <button id="leave">Leave</button></div>
    </div>
    ${s.you.isHost && s.status === "live" ? `<div class="row"><button id="pauseBtn">⏸ Pause</button><button id="endBtn">End auction</button></div>` : ""}
    ${s.you.isHost && s.status === "paused" ? `<div class="row"><button id="resumeBtn" class="primary">▶ Resume</button><button id="endBtn">End auction</button></div>` : ""}`, force);
  const ci = $("#copyInvite"); if (ci) ci.onclick = () => navigator.clipboard.writeText(invite + "  (room code " + s.code + ")").then(() => toast("Invite copied — share it with your class!"));
  const lv = $("#leave"); if (lv) lv.onclick = () => { localStorage.removeItem("auctionSession"); location.href = location.pathname; };
  const pb = $("#pauseBtn"); if (pb) pb.onclick = () => act({ action: "pause" });
  const rb = $("#resumeBtn"); if (rb) rb.onclick = () => act({ action: "resume" });
  const eb = $("#endBtn"); if (eb) eb.onclick = () => { if (confirm("End the auction now?")) act({ action: "end" }); };

  // Sold / unsold banner when a lot just closed
  let banner = "";
  if (s.lastResult && Date.now() + clockOffset - s.lastResult.t < 6000 && s.status !== "done") {
    const r = s.lastResult, rt = s.teams.find(t => t.id === r.teamId);
    banner = r.type === "sold"
      ? `<div class="resultBanner sold" style="--team:${rt ? rt.color : "#2ea85c"}">🔨 SOLD! ${esc(r.player)} → <b>${esc(r.teamId)}</b> for ${fmt(r.amount, s.currency)}</div>`
      : `<div class="resultBanner unsold">UNSOLD — ${esc(r.player)}</div>`;
  }

  let stageHtml = "";
  if (s.status === "lobby") {
    const pickedCount = s.participants.filter(p => p.teamId).length;
    stageHtml = `<h2>Lobby — pick your team</h2>
      <p class="muted">Share code <b>${s.code}</b>. ${s.participants.length} player(s) in: ${s.participants.map(p => esc(p.name) + (p.isHost ? " (host)" : "") + (p.teamId ? " · " + p.teamId : " · picking…")).join(", ")}.</p>
      <p class="muted">👥 Friends-only room — <b>no AI/bots</b>. Only teams picked by people in this room will play; unpicked teams sit out. Need at least 2 players with teams picked to start (${pickedCount} ready).</p>
      <div class="grid">${s.teams.map(t => `<button data-pick="${t.id}" class="teamBtn ${t.id === s.you.teamId ? "sel" : ""}" ${t.taken && t.id !== s.you.teamId ? "disabled" : ""}>
        <span class="dot" style="background:${t.color}"></span><b>${t.id}</b><br><small>${esc(t.name)}${t.ownerName ? " — " + esc(t.ownerName) : ""}</small></button>`).join("")}</div>
      ${s.you.isHost ? `<div class="row big"><button id="startBtn" class="primary" ${pickedCount < 2 ? "disabled" : ""}>🔨 Start auction${pickedCount < 2 ? " (waiting for a friend…)" : ""}</button></div>` : `<p class="muted">Waiting for the host to start…</p>`}`;
  } else if (s.status === "done") {
    stageHtml = `<h2>🏆 Final standings</h2><table><tr><th>#</th><th>Team</th><th>Score</th><th>Squad</th><th>Purse left</th></tr>
      ${s.standings.map((x, i) => { const t = s.teams.find(t => t.id === x.teamId); return `<tr><td>${i + 1}</td><td><span class="dot" style="background:${t.color}"></span><b>${t.id}</b> ${t.ownerName ? "(" + esc(t.ownerName) + ")" : ""}</td><td>${x.score}</td><td>${x.squadSize}</td><td>${fmt(x.purse, s.currency)}</td></tr>`; }).join("")}</table>
      <p class="muted">Score = sum of player ratings + purse-left bonus. Create a new room from the home page to play again.</p>`;
  } else if (s.current) {
    const c = s.current, p = c.player;
    const leader = s.teams.find(t => t.id === c.leaderTeamId);
    const iLead = c.leaderTeamId === s.you.teamId;
    const iPassed = me && me.passed;
    const iBlocked = me && (c.blocked || []).includes(me.id);
    const canBid = me && !iLead && !iPassed && !iBlocked && s.status === "live" && !pending;
    const bidKey = p.n + "|" + c.bid + "|" + c.leaderTeamId;
    const pulse = bidKey !== lastBidKey && c.bid > 0; lastBidKey = bidKey;
    const isNew = lastPlayerKey !== p.n + s.round; lastPlayerKey = p.n + s.round;
    const overseas = p.c !== s.home;
    const jump1 = c.nextBid + c.increment * 2, jump2 = c.nextBid + c.increment * 4;
    stageHtml = `${banner}
      <div class="auctionStage ${isNew ? "slideIn" : ""}">
      <div class="playerMeta"><span class="badge">${esc(p.r)}</span><span class="badge ${overseas ? "os" : ""}">${esc(p.c)}${overseas ? " · overseas" : ""}</span><span class="badge">Rating ${p.s}</span><span class="badge">Base ${fmt(p.b, s.currency)}</span>${s.round === 2 ? `<span class="badge os">Accelerated round</span>` : ""}</div>
      <div class="playerName">${esc(p.n)}</div>
      <div class="timerWrap" id="timerWrap"><div class="timer"><div id="timerBar"></div></div><span id="timerText" class="timerText"></span></div>
      <div class="bidHero ${pulse ? "pulse" : ""}" style="--team:${leader ? leader.color : "#ffd54d"}">
        ${c.bid ? `<div class="bidLabel">Current bid</div><div class="bidAmount">${fmt(c.bid, s.currency)}</div>
          <div class="leaderChip" style="background:${leader ? leader.color : "#333"}">${esc(c.leaderTeamId)}${leader && leader.ownerName ? " · " + esc(leader.ownerName) : ""}</div>
          <div class="leadState ${iLead ? "winning" : "outbid"}">${iLead ? "✅ You're leading" : "🔥 Outbid them!"}</div>`
        : `<div class="bidLabel">No bids yet — opening bid</div><div class="bidAmount">${fmt(c.nextBid, s.currency)}</div><div class="leadState">Be the first to bid</div>`}
        ${pending ? `<div class="muted small">Sending…</div>` : ""}
      </div>
      ${me ? `<div class="myStrip" style="--team:${me.color}"><b><span class="dot" style="background:${me.color}"></span>${me.id} (you)</b><span>Purse <b>${fmt(me.purse, s.currency)}</b></span><span>Squad ${me.squad.length}/${s.rules.squadMax}</span><span>Overseas ${me.overseas}/${s.rules.overseasMax}</span></div>` : ""}
      <button id="bidBtn" class="bidButton" ${canBid ? "" : "disabled"} aria-label="Bid ${fmt(c.nextBid, s.currency)}">🔨 BID ${fmt(c.nextBid, s.currency)}</button>
      <div class="row jumpRow">
        <button id="jump1" ${canBid ? "" : "disabled"}>Jump ${fmt(jump1, s.currency)}</button>
        <button id="jump2" ${canBid ? "" : "disabled"}>Jump ${fmt(jump2, s.currency)}</button>
        <button id="passBtn" class="passButton" ${iPassed || iLead || pending || s.status !== "live" ? "disabled" : ""}>${iBlocked ? "Can't bid" : iPassed ? "Passed ✓" : "Pass"}</button>
      </div>
      <p class="muted small">${iLead ? "You're leading — wait for others or the hammer." : iPassed ? "You passed on this player." : iBlocked ? "Blocked on this lot (squad / overseas / purse limit)." : s.status === "paused" ? "⏸ Paused by host" : "Tap BID — it updates instantly."}</p>
      ${me ? `<details class="mySquad"><summary>My squad (${me.squad.length}) — purse ${fmt(me.purse, s.currency)}</summary>
        <ul>${me.squad.map(x => `<li>${esc(x.n)} <span class="muted">${esc(x.r)} · ${x.retained ? "retained" : fmt(x.price, s.currency)}</span></li>`).join("") || "<li class='muted'>No players yet</li>"}</ul></details>` : ""}
      </div>`;
  } else {
    stageHtml = banner + `<p class="muted">Next player coming up…</p>`;
  }
  setHTML("stage", stageHtml, force);
  document.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => act({ action: "pick", teamId: b.dataset.pick }));
  const sb = $("#startBtn"); if (sb) sb.onclick = () => act({ action: "start" });
  if (s.current && s.status !== "lobby" && s.status !== "done") {
    const c = s.current;
    const bb = $("#bidBtn"); if (bb) bb.onclick = () => act({ action: "bid", amount: c.nextBid }, optimisticBid(c.nextBid));
    const j1 = $("#jump1"); if (j1) j1.onclick = () => { const a = c.nextBid + c.increment * 2; act({ action: "bid", amount: a }, optimisticBid(a)); };
    const j2 = $("#jump2"); if (j2) j2.onclick = () => { const a = c.nextBid + c.increment * 4; act({ action: "bid", amount: a }, optimisticBid(a)); };
    const pbtn = $("#passBtn"); if (pbtn) pbtn.onclick = () => act({ action: "pass" }, optimisticPass());
  }

  const shownTeams = s.solo ? s.teams : s.teams.filter(t => t.active);
  setHTML("teamsPanel", `<h3>${s.solo ? "Teams" : "Playing teams (friends only)"}</h3>
    <div class="teamStrip">${shownTeams.map(t => {
      const leading = s.current && s.current.leaderTeamId === t.id;
      return `<div class="teamChip ${leading ? "leading" : ""} ${t.passed ? "passed" : ""}" style="--team:${t.color}">
        <b><span class="dot" style="background:${t.color}"></span>${t.id}</b>${t.id === s.you.teamId ? `<span class="badge you">you</span>` : t.isBot ? `<span class="badge bot">bot</span>` : t.ownerName ? `<span class="badge">${esc(t.ownerName)}</span>` : ""}
        <span>${fmt(t.purse, s.currency)}</span><span class="muted">Squad ${t.squad.length} · OS ${t.overseas}/${s.rules.overseasMax}</span>
        <span class="chipState">${leading ? "🔨 Leading" : t.passed ? "Passed" : ""}</span></div>`;
    }).join("") || `<p class="muted">No teams picked yet</p>`}</div>
    ${!s.solo && s.status !== "lobby" ? `<p class="muted">Unpicked teams are not playing — no AI in this room.</p>` : ""}`, force);

  const feed = (s.bidFeed && s.bidFeed.length) ? s.bidFeed : null;
  const logEl = $("#log");
  const feedHtml = feed ? feed.map(f => {
    const t = s.teams.find(x => x.id === f.teamId);
    const dot = t ? `<span class="dot" style="background:${t.color}"></span>` : "";
    if (f.type === "bid") return `<li class="feedBid">${dot}<b>${esc(f.teamId)}</b> bid <b>${fmt(f.amount, s.currency)}</b> for ${esc(f.player)}</li>`;
    if (f.type === "sold") return `<li class="feedSold">🔨 ${dot}<b>SOLD</b> ${esc(f.player)} → <b>${esc(f.teamId)}</b> ${fmt(f.amount, s.currency)}</li>`;
    if (f.type === "unsold") return `<li class="feedUnsold">Unsold — ${esc(f.player)}</li>`;
    if (f.type === "pass") return `<li class="feedPass">${dot}${esc(f.teamId)} passed on ${esc(f.player)}</li>`;
    return "";
  }).join("") : s.log.map(l => `<li>${esc(l.msg)}</li>`).join("");
  if (force || lastSig.log !== feedHtml) { lastSig.log = feedHtml; logEl.innerHTML = feedHtml; }

  setHTML("squads", `<h3>Squads</h3><div class="squadGrid">${shownTeams.map(t =>
    `<div><b><span class="dot" style="background:${t.color}"></span>${t.id}</b> <span class="muted">${t.squad.length} players · ${fmt(t.purse, s.currency)} left</span>
     <ul>${t.squad.map(x => `<li>${esc(x.n)} <span class="muted">${x.retained ? "(retained)" : fmt(x.price, s.currency)}</span></li>`).join("") || "<li class='muted'>No players yet</li>"}</ul></div>`).join("")}</div>`, force);
}

$("#solo").onclick = async () => {
  try { const d = await api({ action: "create", leagueId, format, teamId, solo: true, name: $("#name").value || "Player" }); enterRoom(d.code, d.token, d.state); }
  catch (e) { $("#homeErr").textContent = e.message; }
};
$("#create").onclick = async () => {
  try { const d = await api({ action: "create", leagueId, format, teamId, solo: false, name: $("#name").value || "Host" }); enterRoom(d.code, d.token, d.state); }
  catch (e) { $("#homeErr").textContent = e.message; }
};
$("#join").onclick = async () => {
  try { const d = await api({ action: "join", code: $("#joinCode").value.trim().toUpperCase(), name: $("#name").value || "Player" }); enterRoom(d.code, d.token, d.state); }
  catch (e) { $("#homeErr").textContent = e.message; }
};

renderHome();
const roomParam = new URLSearchParams(location.search).get("room");
if (roomParam) $("#joinCode").value = roomParam.toUpperCase();
if (session && !roomParam) { showGame(); pollOnce().then(() => { if (!state) { $("#game").classList.add("hidden"); $("#home").classList.remove("hidden"); } }); startPolling(); }
