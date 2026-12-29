const $ = s => document.querySelector(s);
const LEAGUES = window.GAME_DATA.LEAGUES;
let leagueId = "ipl", format = "mega", teamId = "RCB";
let session = JSON.parse(localStorage.getItem("auctionSession") || "null");
let state = null, pollTimer = null;

function fmt(amt, currency) {
  if (currency === "inr") return amt >= 100 ? "₹" + (amt / 100).toFixed(2).replace(/\.?0+$/, "") + " cr" : "₹" + amt + " lakh";
  return "A$" + Number(amt).toLocaleString("en-AU");
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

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
function enterRoom(code, tok, st) {
  session = { code, token: tok };
  localStorage.setItem("auctionSession", JSON.stringify(session));
  state = st; showGame(); startPolling();
}
async function act(payload) {
  try {
    const d = await api({ ...payload, code: session.code, token: session.token });
    if (d.state) { state = d.state; renderGame(); }
  } catch (e) { alert(e.message); pollOnce(); }
}
async function pollOnce() {
  if (!session) return;
  try { const d = await api({ action: "state", code: session.code, token: session.token }); state = d.state; renderGame(); }
  catch (e) { /* room may have reset */ }
}
function startPolling() { clearInterval(pollTimer); pollTimer = setInterval(pollOnce, 1000); }
function showGame() { $("#home").classList.add("hidden"); $("#game").classList.remove("hidden"); renderGame(); }

function renderGame() {
  if (!state) return;
  const s = state, me = s.teams.find(t => t.id === s.you.teamId);
  const invite = location.origin + location.pathname + "?room=" + s.code;
  $("#roomBar").innerHTML = `
    <div class="row" style="justify-content:space-between">
      <div><b>${esc(s.leagueFull)}</b> ${s.leagueId === "ipl" ? `<span class="badge">${s.format} auction</span>` : ""}
      <span class="badge">${s.status}${s.round === 2 ? " · accelerated round" : ""}</span>
      <span class="muted">${s.queueLeft} players left in pool</span></div>
      <div>Room <code>${s.code}</code> <button id="copyInvite">Copy invite link</button> <button id="leave">Leave</button></div>
    </div>
    ${s.you.isHost && s.status === "live" ? `<div class="row"><button id="pauseBtn">⏸ Pause</button><button id="endBtn">End auction</button></div>` : ""}
    ${s.you.isHost && s.status === "paused" ? `<div class="row"><button id="resumeBtn" class="primary">▶ Resume</button><button id="endBtn">End auction</button></div>` : ""}`;
  $("#copyInvite").onclick = () => navigator.clipboard.writeText(invite + "  (room code " + s.code + ")").then(() => alert("Invite copied — share it with your class!"));
  $("#leave").onclick = () => { localStorage.removeItem("auctionSession"); location.href = location.pathname; };
  const pb = $("#pauseBtn"); if (pb) pb.onclick = () => act({ action: "pause" });
  const rb = $("#resumeBtn"); if (rb) rb.onclick = () => act({ action: "resume" });
  const eb = $("#endBtn"); if (eb) eb.onclick = () => { if (confirm("End the auction now?")) act({ action: "end" }); };

  const stage = $("#stage");
  if (s.status === "lobby") {
    const pickedCount = s.participants.filter(p => p.teamId).length;
    stage.innerHTML = `<h2>Lobby — pick your team</h2>
      <p class="muted">Share code <b>${s.code}</b>. ${s.participants.length} player(s) in: ${s.participants.map(p => esc(p.name) + (p.isHost ? " (host)" : "") + (p.teamId ? " · " + p.teamId : " · picking…")).join(", ")}.</p>
      <p class="muted">👥 Friends-only room — <b>no AI/bots</b>. Only teams picked by people in this room will play; unpicked teams sit out. Need at least 2 players with teams picked to start (${pickedCount} ready).</p>
      <div class="grid">${s.teams.map(t => `<button data-pick="${t.id}" class="teamBtn ${t.id === s.you.teamId ? "sel" : ""}" ${t.taken && t.id !== s.you.teamId ? "disabled" : ""}>
        <span class="dot" style="background:${t.color}"></span><b>${t.id}</b><br><small>${esc(t.name)}${t.ownerName ? " — " + esc(t.ownerName) : ""}</small></button>`).join("")}</div>
      ${s.you.isHost ? `<div class="row big"><button id="startBtn" class="primary" ${pickedCount < 2 ? "disabled" : ""}>🔨 Start auction${pickedCount < 2 ? " (waiting for a friend…)" : ""}</button></div>` : `<p class="muted">Waiting for the host to start…</p>`}`;
    document.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => act({ action: "pick", teamId: b.dataset.pick }));
    const sb = $("#startBtn"); if (sb) sb.onclick = () => act({ action: "start" });
  } else if (s.status === "done") {
    stage.innerHTML = `<h2>🏆 Final standings</h2><table><tr><th>#</th><th>Team</th><th>Score</th><th>Squad</th><th>Purse left</th></tr>
      ${s.standings.map((x, i) => { const t = s.teams.find(t => t.id === x.teamId); return `<tr><td>${i + 1}</td><td><span class="dot" style="background:${t.color}"></span><b>${t.id}</b> ${t.ownerName ? "(" + esc(t.ownerName) + ")" : ""}</td><td>${x.score}</td><td>${x.squadSize}</td><td>${fmt(x.purse, s.currency)}</td></tr>`; }).join("")}</table>
      <p class="muted">Score = sum of player ratings + purse-left bonus. Create a new room from the home page to play again.</p>`;
  } else if (s.current) {
    const c = s.current, p = c.player;
    const left = Math.max(0, c.endsAt - Date.now());
    const pct = Math.min(100, left / 150);
    const iLead = c.leaderTeamId === s.you.teamId;
    const iPassed = me && me.passed;
    const iBlocked = me && (c.blocked || []).includes(me.id);
    stage.innerHTML = `
      <div class="muted">Now auctioning · ${esc(p.r)} · ${esc(p.c)}${p.c !== s.home ? " (overseas)" : ""} · rating ${p.s} · base ${fmt(p.b, s.currency)}</div>
      <div class="playerName">${esc(p.n)}</div>
      <div class="timer"><div style="width:${pct}%"></div></div>
      <p>${c.bid ? `Current bid <span class="bid">${fmt(c.bid, s.currency)}</span> by <b>${c.leaderTeamId}</b>${iLead ? " — that's you!" : ""}` : `No bids yet — opening bid ${fmt(c.nextBid, s.currency)}`}
      <span class="muted">(${(left / 1000).toFixed(0)}s)</span></p>
      ${me ? `<p>Your team <b>${me.id}</b> · purse <b>${fmt(me.purse, s.currency)}</b> · squad ${me.squad.length}/${s.rules.squadMax} · overseas ${me.overseas}/${s.rules.overseasMax}</p>` : ""}
      <div class="row big">
        <button id="bidBtn" class="primary" ${iLead || iPassed || iBlocked || s.status !== "live" ? "disabled" : ""}>Bid ${fmt(c.nextBid, s.currency)}</button>
        <button id="jumpBtn" ${iLead || iPassed || iBlocked || s.status !== "live" ? "disabled" : ""}>Jump bid ${fmt(c.nextBid + c.increment * 4, s.currency)}</button>
        <button id="passBtn" ${iPassed || iLead ? "disabled" : ""}>${iBlocked ? "Can't bid on this player" : iPassed ? "Passed" : "Pass"}</button>
      </div>
      ${s.status === "paused" ? `<p class="muted">⏸ Paused by host</p>` : ""}`;
    $("#bidBtn").onclick = () => act({ action: "bid", amount: c.nextBid });
    $("#jumpBtn").onclick = () => act({ action: "bid", amount: c.nextBid + c.increment * 4 });
    $("#passBtn").onclick = () => act({ action: "pass" });
  } else {
    stage.innerHTML = `<p class="muted">Next player coming up…</p>`;
  }

  const shownTeams = s.solo ? s.teams : s.teams.filter(t => t.active);
  $("#teamsPanel").innerHTML = `<h3>${s.solo ? "Teams" : "Playing teams (friends only)"}</h3><table><tr><th>Team</th><th>Purse</th><th>Squad</th><th>OS</th></tr>
    ${shownTeams.map(t => `<tr><td><span class="dot" style="background:${t.color}"></span><b>${t.id}</b> ${t.id === s.you.teamId ? `<span class="badge you">you</span>` : t.isBot ? `<span class="badge bot">bot</span>` : t.ownerName ? `<span class="badge">${esc(t.ownerName)}</span>` : ""}${t.passed ? " · passed" : ""}</td><td>${fmt(t.purse, s.currency)}</td><td>${t.squad.length}</td><td>${t.overseas}</td></tr>`).join("") || `<tr><td colspan="4" class="muted">No teams picked yet</td></tr>`}</table>
    ${!s.solo && s.status !== "lobby" ? `<p class="muted">Unpicked teams are not playing — no AI in this room.</p>` : ""}`;
  $("#log").innerHTML = s.log.map(l => `<li>${esc(l.msg)}</li>`).join("");
  $("#squads").innerHTML = `<h3>Squads</h3><div class="squadGrid">${shownTeams.map(t =>
    `<div><b><span class="dot" style="background:${t.color}"></span>${t.id}</b> <span class="muted">${t.squad.length} players</span>
     <ul>${t.squad.map(x => `<li>${esc(x.n)} <span class="muted">${x.retained ? "(retained)" : fmt(x.price, s.currency)}</span></li>`).join("") || "<li class='muted'>No players yet</li>"}</ul></div>`).join("")}</div>`;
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
