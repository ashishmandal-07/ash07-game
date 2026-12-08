import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInAnonymously } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  addDoc, collection, doc, getDoc, getFirestore, limit, onSnapshot, orderBy,
  query, runTransaction, serverTimestamp, setDoc, updateDoc, writeBatch, deleteDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBy4LfwxNWd6V6W4cn49DnTo-8JbfkjkoM",
  authDomain: "ash07-learning-game.firebaseapp.com",
  projectId: "ash07-learning-game",
  storageBucket: "ash07-learning-game.firebasestorage.app",
  messagingSenderId: "166918225380",
  appId: "1:166918225380:web:ba7f7af2078d95e5f0dbf1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const modeCatalog = window.ASH07_MODES; const validModes = new Set(Object.keys(modeCatalog));
const params = new URLSearchParams(location.search);
const currentMode = validModes.has(params.get("mode")) ? params.get("mode") : "learning";
const modeNames = Object.fromEntries(Object.entries(modeCatalog).map(([id, mode]) => [id, mode.name]));
const roomAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const style = document.createElement("style");
style.textContent = `
.ash-hub{display:grid;gap:14px;margin:0 0 22px}.ash-row{display:grid;grid-template-columns:1.05fr .95fr;gap:14px}
.ash-panel{min-width:0;padding:18px;border:1px solid #ffffff18;border-radius:18px;background:linear-gradient(145deg,#182742,#111b30 72%)}
.ash-profile{display:flex;align-items:center;gap:14px}.ash-avatar{display:grid;place-items:center;flex:none;width:52px;height:52px;border-radius:16px;background:linear-gradient(135deg,#66e3c4,#60a5fa);color:#08221e;font-size:1.35rem;font-weight:900}
.ash-title{margin:0;color:#9eb0cf;font-size:.7rem;font-weight:850;letter-spacing:.13em;text-transform:uppercase}.ash-name{margin:3px 0 0;font-size:1.12rem;font-weight:850}.ash-id{margin:4px 0 0;color:#9aabc7;font-size:.76rem}.ash-id code{color:#66e3c4;overflow-wrap:anywhere}
.ash-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:16px}.ash-stat{padding:10px;border:1px solid #ffffff14;border-radius:12px;background:#ffffff06}.ash-stat small{display:block;color:#9aabc7;font-size:.66rem;font-weight:800;letter-spacing:.08em}.ash-stat strong{display:block;margin-top:4px;font-size:1.05rem}
.ash-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px;font-size:1rem}.ash-modes{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.ash-mode{display:flex;min-height:84px;flex-direction:column;justify-content:space-between;align-items:flex-start;padding:12px;border:1px solid #ffffff18;border-radius:13px;background:#ffffff07;color:#f5f7ff;text-align:left}.ash-mode strong{font-size:.85rem}.ash-mode small{color:#a7b7d1;font-size:.73rem}.ash-mode[aria-pressed=true]{border-color:#66e3c4;background:#66e3c416;box-shadow:inset 0 0 0 1px #66e3c455}
.ash-room-controls{display:flex;flex-wrap:wrap;gap:8px}.ash-room-controls input,.ash-name-input{min-width:0;min-height:42px;padding:0 11px;border:1px solid #ffffff24;border-radius:10px;background:#0b1222;color:#fff;font:inherit}.ash-room-controls input{flex:1}.ash-room{margin-top:12px;padding:12px;border-radius:12px;background:#ffffff07}.ash-room-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}.ash-room-code{font-size:1.1rem;font-weight:900;letter-spacing:.12em;color:#ffd36e}.ash-room-status,.ash-muted{color:#a7b7d1;font-size:.82rem}.ash-list{display:grid;gap:6px;margin:10px 0 0;padding:0;list-style:none}.ash-list li{display:flex;justify-content:space-between;gap:8px;color:#e8eefb;font-size:.82rem}.ash-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.ash-badge{padding:5px 8px;border:1px solid #ffd36e55;border-radius:99px;background:#ffd36e12;color:#ffe29b;font-size:.7rem;font-weight:800}.ash-edit{display:flex;gap:7px;align-items:center}.ash-name-input{width:min(170px,45vw);min-height:36px;font-size:.8rem}.ash-msg{min-height:1.25em;margin:4px 2px 0;color:#a7b7d1;font-size:.8rem}.ash-hidden{display:none!important}.ash-hub button{min-height:40px;padding:0 12px;border-radius:10px;font-size:.78rem}.ash-hub button:disabled{opacity:.5;cursor:not-allowed}.ash-hub button:focus-visible,.ash-hub input:focus-visible{outline:3px solid #ffd36e;outline-offset:2px}
@media(max-width:680px){.ash-row{grid-template-columns:1fr}.ash-panel{padding:14px}.ash-modes{grid-template-columns:1fr}.ash-mode{min-height:58px;flex-direction:row;align-items:center}.ash-profile{align-items:flex-start}.ash-edit{flex-wrap:wrap;justify-content:flex-end}}
`;
document.head.append(style);
const hub = document.createElement("section");
hub.className = "ash-hub";
hub.setAttribute("aria-label", "Player profile and live game hub");
hub.innerHTML = `
  <div class="ash-row">
    <section class="ash-panel" aria-labelledby="ash-profile-heading">
      <div class="ash-profile"><div class="ash-avatar" id="ashAvatar" aria-hidden="true">A</div><div style="min-width:0;flex:1"><p class="ash-title" id="ash-profile-heading">Player profile</p><p class="ash-name" id="ashNickname">Loading player…</p><p class="ash-id">Player ID: <code id="ashPlayerId">—</code></p></div></div>
      <div class="ash-edit"><label class="ash-hidden" for="ashNameInput">Nickname</label><input class="ash-name-input" id="ashNameInput" maxlength="18" placeholder="Choose a nickname"><button id="ashSaveName" type="button">Save name</button></div>
      <div class="ash-stats"><div class="ash-stat"><small>BEST SCORE</small><strong id="ashBest">0</strong></div><div class="ash-stat"><small>GAMES PLAYED</small><strong id="ashGames">0</strong></div><div class="ash-stat"><small>WORLD RANK</small><strong id="ashRank">—</strong></div></div>
      <div class="ash-badges" id="ashBadges" aria-label="Earned badges"></div>
    </section>
    <section class="ash-panel" aria-labelledby="ash-live-heading">
      <h2 class="ash-heading" id="ash-live-heading"><span>Live room</span><span class="ash-muted">Invite code</span></h2>
      <div class="ash-room-controls"><button class="primary" id="ashCreateRoom" type="button" disabled>Create room</button><input id="ashJoinCode" maxlength="8" autocomplete="off" aria-label="Room invite code" placeholder="Enter 8-letter code"><button id="ashJoinRoom" type="button" disabled>Join</button></div>
      <div class="ash-room ash-hidden" id="ashRoomBox"><div class="ash-room-top"><div><span class="ash-room-status" id="ashRoomStatus">Waiting for players</span><div class="ash-room-code" id="ashRoomCode"></div></div><div><button id="ashCopyCode" type="button">Copy code</button><button id="ashStartRoom" class="primary ash-hidden" type="button">Start race</button><button id="ashLeaveRoom" type="button">Leave</button></div></div><ul class="ash-list" id="ashPlayers" aria-label="Players in the room"></ul></div>
      <p class="ash-msg" id="ashMessage" role="status" aria-live="polite">Connecting to player services…</p>
    </section>
  </div>
  <section class="ash-panel" aria-labelledby="ash-modes-heading"><h2 class="ash-heading" id="ash-modes-heading">Choose your game</h2><div class="ash-modes" id="ashModes"><button class="ash-mode" data-mode="learning" type="button"><strong>Learning Run</strong><small>A–Z, then 1–100</small></button><button class="ash-mode" data-mode="letters" type="button"><strong>Alphabet Run</strong><small>Letters A–Z</small></button><button class="ash-mode" data-mode="numbers" type="button"><strong>Number Sprint</strong><small>Numbers 1–100</small></button></div></section>
  <div class="ash-row"><section class="ash-panel"><h2 class="ash-heading">Recent games</h2><ul class="ash-list" id="ashHistory"><li class="ash-muted">Your saved game history will appear here.</li></ul></section><section class="ash-panel"><h2 class="ash-heading">Top players <span class="ash-muted">Best scores</span></h2><ol class="ash-list" id="ashLeaderboard"><li class="ash-muted">Loading ranks…</li></ol></section></div>
`;
const sidebar = document.getElementById("gameSidebar"); sidebar.append(hub, document.querySelector(".controls"), document.getElementById("installHint"), document.querySelector(".instructions"));

const $ = (selector) => hub.querySelector(selector); const modesContainer = $("#ashModes"); for (const [modeId, mode] of Object.entries(modeCatalog)) { if (modesContainer.querySelector(`[data-mode="${modeId}"]`)) continue; const button = document.createElement("button"); button.type = "button"; button.className = "ash-mode"; button.dataset.mode = modeId; const title = document.createElement("strong"); title.textContent = mode.name; const caption = document.createElement("small"); caption.textContent = mode.caption; button.append(title, caption); modesContainer.append(button); } const menuToggle = document.getElementById("menuToggle"); const setSidebarOpen = (open) => { sidebar.classList.toggle("open", open); menuToggle.setAttribute("aria-expanded", String(open)); }; menuToggle.addEventListener("click", () => setSidebarOpen(!sidebar.classList.contains("open"))); document.addEventListener("click", (event) => { if (!sidebar.contains(event.target) && !menuToggle.contains(event.target)) setSidebarOpen(false); }); document.addEventListener("keydown", (event) => { if (event.key === "Escape") setSidebarOpen(false); });
const message = $("#ashMessage");
const setMessage = (text) => { message.textContent = text; };
const roomCodeFor = (uid, code) => doc(db, "rooms", code, "players", uid);
let user = null;
let profile = null;
let profileRef = null;
let activeRoomCode = "";
let activeRoom = null;
let roomMembers = [];
let roomUnsub = null;
let playersUnsub = null;
let profileUnsub = null;
let historyUnsub = null;
let leaderboardUnsub = null;
let roomStartHandled = false;

function randomCode(length = 8) {
  const values = new Uint8Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (value) => roomAlphabet[value & 31]).join("");
}

function modeLabel(mode) { return modeNames[mode] || modeNames.learning; }
function setMode(mode, pendingRoom = "") {
  if (!validModes.has(mode)) return;
  if (pendingRoom) sessionStorage.setItem("ash07-pending-room", pendingRoom);
  const next = new URL(location.href);
  next.searchParams.set("mode", mode);
  location.assign(next.toString());
}

function renderProfile() {
  if (!profile || !user) return;
  $("#ashNickname").textContent = profile.nickname;
  $("#ashAvatar").textContent = Array.from(profile.nickname)[0].toUpperCase();
  $("#ashPlayerId").textContent = user.uid.toUpperCase();
  $("#ashBest").textContent = String(profile.bestScore || 0);
  $("#ashGames").textContent = String(profile.gamesPlayed || 0);
  const badges = $("#ashBadges");
  badges.replaceChildren();
  const badgeNames = { firstRun: "First Run", century: "Century Rider", highFlyer: "High Flyer" };
  for (const badge of profile.badges || []) {
    const item = document.createElement("span");
    item.className = "ash-badge";
    item.textContent = badgeNames[badge] || "Rider Badge";
    badges.append(item);
  }
  if (!badges.childElementCount) {
    const empty = document.createElement("span");
    empty.className = "ash-muted";
    empty.textContent = "Play to earn your first badge";
    badges.append(empty);
  }
  $("#ashNameInput").value = profile.nickname;
}

function renderHistory(snapshot) {
  const list = $("#ashHistory");
  list.replaceChildren();
  if (snapshot.empty) {
    const item = document.createElement("li");
    item.className = "ash-muted";
    item.textContent = "No games played yet.";
    list.append(item);
    return;
  }
  for (const record of snapshot.docs) {
    const data = record.data();
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = modeLabel(data.mode);
    const score = document.createElement("strong");
    score.textContent = `${data.score} pts`;
    item.append(name, score);
    list.append(item);
  }
}

function renderLeaderboard(snapshot) {
  const list = $("#ashLeaderboard");
  list.replaceChildren();
  const docs = snapshot.docs;
  const myIndex = docs.findIndex((entry) => entry.id === user?.uid);
  $("#ashRank").textContent = myIndex >= 0 ? `#${myIndex + 1}` : "—";
  if (!docs.length) {
    const item = document.createElement("li");
    item.className = "ash-muted";
    item.textContent = "No scores yet—be the first on the board.";
    list.append(item);
    return;
  }
  docs.forEach((entry, index) => {
    const data = entry.data();
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = `${index + 1}. ${data.nickname}${entry.id === user?.uid ? " (you)" : ""}`;
    const score = document.createElement("strong");
    score.textContent = String(data.bestScore);
    item.append(name, score);
    list.append(item);
  });
}

function renderRoom() {
  const box = $("#ashRoomBox");
  if (!activeRoomCode || !activeRoom) {
    box.classList.add("ash-hidden");
    return;
  }
  box.classList.remove("ash-hidden");
  $("#ashRoomCode").textContent = activeRoomCode;
  $("#ashRoomStatus").textContent = activeRoom.status === "playing" ? "Race is live" : activeRoom.status === "closed" ? "Room ended" : `Waiting · ${modeLabel(activeRoom.mode)}`;
  const isHost = activeRoom.hostUid === user?.uid;
  $("#ashStartRoom").classList.toggle("ash-hidden", !isHost || activeRoom.status !== "waiting");
  const list = $("#ashPlayers");
  list.replaceChildren();
  for (const player of roomMembers) {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = `${player.nickname}${player.uid === activeRoom.hostUid ? " · host" : ""}`;
    const score = document.createElement("strong");
    score.textContent = `${player.score || 0} pts`;
    item.append(name, score);
    list.append(item);
  }
}

function stopRoomWatch() {
  if (roomUnsub) roomUnsub();
  if (playersUnsub) playersUnsub();
  roomUnsub = null;
  playersUnsub = null;
  activeRoomCode = "";
  activeRoom = null;
  roomMembers = [];
  roomStartHandled = false;
  renderRoom();
}

function watchRoom(code) {
  stopRoomWatch();
  activeRoomCode = code;
  const roomRef = doc(db, "rooms", code);
  roomUnsub = onSnapshot(roomRef, (snapshot) => {
    if (!snapshot.exists()) {
      stopRoomWatch();
      setMessage("This room no longer exists.");
      return;
    }
    activeRoom = snapshot.data();
    renderRoom();
    if (activeRoom.status === "playing" && !roomStartHandled) {
      roomStartHandled = true;
      document.getElementById("startButton")?.click();
      setMessage("Live race started. Good luck!");
    }
  }, (error) => setMessage(`Room update failed: ${error.message}`));
  playersUnsub = onSnapshot(collection(db, "rooms", code, "players"), (snapshot) => {
    roomMembers = snapshot.docs.map((entry) => ({ uid: entry.id, ...entry.data() }));
    renderRoom();
  }, (error) => setMessage(`Could not load players: ${error.message}`));
  renderRoom();
}

async function createRoom() {
  if (!user || !profile) return setMessage("Your player profile is still loading.");
  setMessage("Creating a live room…");
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = randomCode();
    const roomRef = doc(db, "rooms", code);
    if ((await getDoc(roomRef)).exists()) continue;
    const batch = writeBatch(db);
    batch.set(roomRef, { hostUid: user.uid, status: "waiting", mode: currentMode, createdAt: serverTimestamp() });
    batch.set(roomCodeFor(user.uid, code), { nickname: profile.nickname, score: 0, joinedAt: serverTimestamp() });
    try {
      await batch.commit();
      watchRoom(code);
      setMessage("Room ready. Share the invite code with friends.");
      return;
    } catch (error) {
      if (error.code !== "permission-denied") throw error;
    }
  }
  throw new Error("Could not create a unique room. Please try again.");
}

async function joinRoom(inputCode) {
  if (!user || !profile) throw new Error("Your player profile is still loading.");
  const code = inputCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) throw new Error("Enter the 8-character room code.");
  const roomRef = doc(db, "rooms", code);
  const roomSnapshot = await getDoc(roomRef);
  if (!roomSnapshot.exists()) throw new Error("Room code not found. Check it and try again.");
  const room = roomSnapshot.data();
  if (room.status === "closed") throw new Error("This room has ended.");
  if (!validModes.has(room.mode)) throw new Error("This room has an unsupported game mode.");
  if (room.mode !== currentMode) return setMode(room.mode, code);
  const memberRef = roomCodeFor(user.uid, code);
  const existing = await getDoc(memberRef);
  if (existing.exists()) {
    await updateDoc(memberRef, { nickname: profile.nickname });
  } else {
    await setDoc(memberRef, { nickname: profile.nickname, score: 0, joinedAt: serverTimestamp() });
  }
  watchRoom(code);
  setMessage("Joined the live room.");
}

async function leaveRoom() {
  if (!user || !activeRoomCode) return;
  const code = activeRoomCode;
  const room = activeRoom;
  stopRoomWatch();
  try {
    if (room?.hostUid === user.uid && room.status !== "closed") {
      await updateDoc(doc(db, "rooms", code), { status: "closed" });
    }
    await deleteDoc(roomCodeFor(user.uid, code));
    setMessage("You left the room.");
  } catch (error) {
    setMessage(`Could not leave room: ${error.message}`);
  }
}

async function saveNickname() {
  if (!user || !profileRef) return;
  const nickname = $("#ashNameInput").value.trim().replace(/[\u0000-\u001f\u007f]/g, "");
  if (Array.from(nickname).length < 2 || Array.from(nickname).length > 18) {
    setMessage("Nickname must be 2–18 characters.");
    return;
  }
  try {
    await updateDoc(profileRef, { nickname, updatedAt: serverTimestamp() });
    const leaderboardRef = doc(db, "leaderboard", user.uid);
    const leaderboardSnapshot = await getDoc(leaderboardRef);
    if (leaderboardSnapshot.exists()) await updateDoc(leaderboardRef, { nickname, updatedAt: serverTimestamp() });
    setMessage("Nickname saved.");
  } catch (error) {
    setMessage(`Could not save nickname: ${error.message}`);
  }
}

async function saveGameResult(event) {
  if (!user || !profileRef) return;
  const score = Math.max(0, Math.min(100000000, Math.floor(Number(event.detail?.score) || 0)));
  const mode = validModes.has(event.detail?.mode) ? event.detail.mode : currentMode;
  const roomCode = activeRoomCode || "";
  try {
    const next = await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(profileRef);
      if (!snapshot.exists()) throw new Error("Player profile is missing.");
      const previous = snapshot.data();
      const gamesPlayed = (previous.gamesPlayed || 0) + 1;
      const bestScore = Math.max(previous.bestScore || 0, score);
      const badges = new Set(previous.badges || []);
      badges.add("firstRun");
      if (score >= 100) badges.add("century");
      if (score >= 500) badges.add("highFlyer");
      transaction.update(profileRef, {
        gamesPlayed, bestScore, badges: [...badges].slice(0, 10), updatedAt: serverTimestamp()
      });
      return { nickname: previous.nickname, bestScore };
    });
    await setDoc(doc(db, "leaderboard", user.uid), {
      nickname: next.nickname, bestScore: next.bestScore, updatedAt: serverTimestamp()
    }, { merge: true });
    await addDoc(collection(profileRef, "history"), {
      score, mode, playedAt: serverTimestamp(), roomCode
    });
    if (roomCode) {
      const memberRef = roomCodeFor(user.uid, roomCode);
      const member = await getDoc(memberRef);
      if (member.exists()) await updateDoc(memberRef, { score: Math.max(member.data().score || 0, score) });
    }
    setMessage("Game saved to your profile and history.");
  } catch (error) {
    setMessage(`Could not save game data: ${error.message}`);
  }
}

async function initializePlayer(authedUser) {
  user = authedUser;
  profileRef = doc(db, "profiles", user.uid);
  $("#ashPlayerId").textContent = user.uid.toUpperCase();
  const existing = await getDoc(profileRef);
  if (!existing.exists()) {
    const nickname = `Rider-${randomCode(4)}`;
    const createdAt = serverTimestamp();
    await setDoc(profileRef, { nickname, createdAt, updatedAt: createdAt, bestScore: 0, gamesPlayed: 0, badges: [] }); profile = { nickname, bestScore: 0, gamesPlayed: 0, badges: [] }; renderProfile();
  } else {
    profile = existing.data();
    renderProfile();
  }
  profileUnsub = onSnapshot(profileRef, (snapshot) => {
    if (!snapshot.exists()) return;
    profile = snapshot.data();
    renderProfile();
  }, (error) => setMessage(`Profile error: ${error.message}`));
  historyUnsub = onSnapshot(query(collection(profileRef, "history"), orderBy("playedAt", "desc"), limit(5)), renderHistory,
    (error) => setMessage(`History error: ${error.message}`));
  leaderboardUnsub = onSnapshot(query(collection(db, "leaderboard"), orderBy("bestScore", "desc"), limit(10)), renderLeaderboard,
    (error) => setMessage(`Rank error: ${error.message}`));
  $("#ashCreateRoom").disabled = false;
  $("#ashJoinRoom").disabled = false;
  setMessage("Profile ready. Your nickname and game history are saved online.");
  const pendingCode = sessionStorage.getItem("ash07-pending-room");
  if (pendingCode) {
    sessionStorage.removeItem("ash07-pending-room");
    await joinRoom(pendingCode);
  }
}

$("#ashSaveName").addEventListener("click", saveNickname);
$("#ashCreateRoom").addEventListener("click", () => createRoom().catch((error) => setMessage(`Could not create room: ${error.message}`)));
$("#ashJoinRoom").addEventListener("click", () => joinRoom($("#ashJoinCode").value).catch((error) => setMessage(error.message)));
$("#ashJoinCode").addEventListener("input", (event) => { event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); });
$("#ashCopyCode").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(activeRoomCode); setMessage("Invite code copied."); }
  catch (error) { setMessage(`Copy failed: ${error.message}. Share the code shown above.`); }
});
$("#ashStartRoom").addEventListener("click", async () => {
  try { await updateDoc(doc(db, "rooms", activeRoomCode), { status: "playing", startedAt: serverTimestamp() }); }
  catch (error) { setMessage(`Could not start race: ${error.message}`); }
});
$("#ashLeaveRoom").addEventListener("click", leaveRoom);
hub.querySelectorAll("[data-mode]").forEach((button) => {
  button.setAttribute("aria-pressed", String(button.dataset.mode === currentMode));
  button.addEventListener("click", () => { setSidebarOpen(false); setMode(button.dataset.mode); });
});
const gameCanvas = document.getElementById("gameCanvas"); gameCanvas.setAttribute("aria-label", "ash07 horse runner. " + modeCatalog[currentMode].caption + ". Jump over each themed card."); const eyebrow = document.querySelector(".eyebrow");
const learningNote = document.querySelector(".learning-note");
if (eyebrow) eyebrow.textContent = `ash07 · ${modeLabel(currentMode)}`;
if (learningNote) learningNote.textContent = `${modeCatalog[currentMode].caption} · Tap the screen to jump`;
window.addEventListener("ash07:gameover", saveGameResult);
onAuthStateChanged(auth, (authedUser) => {
  if (authedUser) initializePlayer(authedUser).catch((error) => setMessage(`Profile setup failed: ${error.message}`));
  else signInAnonymously(auth).catch((error) => setMessage(`Could not create player account: ${error.message}`));
});
