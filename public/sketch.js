// ==========================================
// 淡江大學 3D 校園半開放世界漫遊（穩定渲染 + MP 連線 + 完整對話框 + 移動修復）
// ==========================================

const SERVER_URL = 'https://cfchen58.synology.me:3443';

let mpConnected = false;
let realPlayers = {};
let leaderboardData = [];
let chatMessages = [];
let lastMoveSent = 0;

let hud;
let camDist = 620;
let camYaw = 0.65;
let camPitch = 0.48;

let isDragging = false;
let dragPrevX = 0;
let dragPrevY = 0;
let dragDistance = 0;

let gameStarted = false;
let myNickname = "玩家";
let myAvatarId = 0;

const AVATAR_SHIRTS = ['#e8743b', '#3b82f6', '#10b981', '#ec4899', '#8b5cf6'];

const DAY_CYCLE_SECONDS = 60;
let cycleTimer = DAY_CYCLE_SECONDS;

const WEATHER_MODES = ['sunny', 'rain', 'mist'];
let weatherIndex = 0;

const SWIM_DROWN_SECONDS = 10;

const C = {
  waterSunny: '#8fd3e0',
  waterRain: '#658f9c',
  waterMist: '#9ab6bd',
  waterNight: '#121c29',
  islandBase: '#6f777e',
  grass: '#87be64',
  grassRain: '#69994c',
  grassNight: '#2c4430',
  tile: '#e8e0d2',
  tileAccent: '#d6cbb9',
  tileNight: '#5e5a54',
  track: '#d6654d',
  court: '#4a7ab5',
  wood: '#a87449',
  woodDark: '#7a5030',
  tkuRed: '#b83227',
  tkuBrick: '#a63a2b',
  tkuGreen: '#265c36',
  tkuRoofTile: '#1e4d2b',
  libGlass: '#7ec8e3',
  libWall: '#f4f1ea',
  eggWhite: '#faf8f5',
  gold: '#e6b83a',
  orange: '#e8743b',
  yellow: '#f2c230',
  dark: '#2f353b',
  leaves: ['#96c274', '#7fb363', '#add188']
};

const SCALE = 22;
let platforms = [];
let bridges = [];
let trees = [];
let bushes = [];
let benches = [];
let lanterns = [];
let streetLamps = [];
let groundUmbrellas = [];
let rainDrops = [];
let cyclists = [];
let crashSparks = [];
let swimRipples = [];
let drownBubbles = [];
let rewardParticles = [];

let walkRects = [];
let blockRects = [];
let blockCircles = [];
let interactables = [];
let balls = [];
let npcs = [];
let keysDown = {};

const LANDMARK_LABELS = [
  { name: "🏛️ 淡江大學校門牌樓", sub: "校訓「樸實剛毅」迎賓入口", x: 0, y: 6.2, z: 16.5 },
  { name: "📜 書卷廣場（蛋捲廣場）", sub: "四片竹簡環繞・淡江精神地標", x: 0, y: 4.8, z: 0 },
  { name: "📚 覺生紀念圖書館", sub: "紅磚玻璃帷幕・可按空白鍵借書", x: 0, y: 8.4, z: -24.5 },
  { name: "🏟️ 淡江田徑運動場", sub: "400m紅白跑道・籃排球場・可踢球", x: 24.5, y: 4.8, z: 0 },
  { name: "💻 教育科技學系館", sub: "數位學習與多媒體互動基地", x: -23.5, y: 6.4, z: 0 },
  { name: "🏮 文館與宮燈大道", sub: "綠瓦紅柱宮殿式人文建築", x: -23.5, y: 6.8, z: -20.2 }
];

let player = {
  x: 0, y: 0, z: 14.5,
  rotY: 0,
  phase: 0,
  punchAnim: 0,
  shirt: '#e8743b',
  pants: '#2c3e50',
  swimsuit: '#1e90ff',
  hair: '#2b1d14',
  bag: '#4a77d4',
  hasUmbrella: false,
  umbrellaColor: '#f2c230',
  hasSwimsuit: false,
  isSwimming: false,
  swimTimer: 0,
  isDrowned: false,
  stunTimer: 0,
  chatText: '',
  chatTimer: 0
};

let pet = {
  name: "橘皮",
  x: 1.1,
  z: 14.5,
  rotY: 0,
  phase: 0,
  color: '#f39c12',
  stripe: '#b95d00',
  isSwimming: false,
  hasJetski: false,
  rescuePhase: 'idle'
};

let fightState = {
  active: false,
  target: null,
  enemyHp: 100,
  enemyMaxHp: 100,
  timer: 8.0,
  clickCount: 0,
  hitFlash: 0
};

let quests = [
  { id: 1, title: "跟老師拿泳衣", hint: "靠近陳教授或林老師按 [空白鍵]", done: false },
  { id: 2, title: "下水游泳體驗", hint: "到水邊按 [空白鍵] 下水游泳", done: false },
  { id: 3, title: "搏擊打贏路人", hint: "靠近路人按 [右鍵] 開戰，連點 [左鍵] 獲勝", done: false },
  { id: 4, title: "借書或長椅休息", hint: "到圖書館借書或坐長椅按 [空白鍵]", done: false },
  { id: 5, title: "運動場踢球/探索", hint: "到運動場踢球或探索校門／廣場", done: false }
];
let allQuestsRewarded = false;
let rewardBannerTimer = 0;

let state = {
  isSitting: false,
  sittingBench: null,
  isNight: false,
  borrowedBooks: [],
  bookCatalog: [
    "《教學設計與多媒體數位教材》",
    "《p5.js 互動程式與創意視覺》",
    "《認知負荷理論與學習成效》",
    "《遊戲化學習與情境式教學》",
    "《教育科技與數位學習評量》"
  ],
  dialogBox: {
    title: "🏫 淡江校園對話框已就緒",
    text: "使用 WASD / 方向鍵移動，靠近老師、同學、圖書館、長椅或地標按 [空白鍵] / [E] 查看對話；按 [Enter] 聊天，按 [C] 開關對話框。",
    highlightTimer: 6.0,
    visible: true
  },
  nearestInteractable: null,
  shakeTimer: 0
};

function focusCanvas() {
  const cnv = document.querySelector('canvas');
  if (cnv && typeof cnv.focus === 'function') {
    if (!cnv.hasAttribute('tabindex')) cnv.setAttribute('tabindex', '0');
    cnv.focus();
  }
}

function showDialog(title, text, highlightSec = 6.0) {
  state.dialogBox = {
    title,
    text,
    highlightTimer: highlightSec,
    visible: true
  };
}

function toggleDialogBox() {
  if (!state.dialogBox) {
    showDialog(
      "💬 校園對話框已開啟",
      "靠近互動物件或地標按 [空白鍵] / [E] 即可顯示最新對話與說明。",
      4.0
    );
  } else {
    state.dialogBox.visible = !state.dialogBox.visible;
    if (state.dialogBox.visible) {
      state.dialogBox.highlightTimer = 3.0;
    }
  }
}

function pushChatMessage(item, showInDialog = false) {
  if (!item) return;
  const msgText = String(item.message ?? item.text ?? item.msg ?? '').trim();
  if (!msgText) return;

  const senderId = item.senderId || item.id || item.from || '';
  const senderName = item.nickname || item.name || (realPlayers[senderId] ? realPlayers[senderId].name : '玩家');
  const msgId = item.id || `${senderId}_${senderName}_${msgText}_${Math.floor((item.timestamp || Date.now()) / 500)}`;

  if (chatMessages.some(m => m.dedupeKey === msgId)) return;

  const entry = {
    dedupeKey: msgId,
    senderId,
    nickname: senderName,
    message: msgText,
    timestamp: item.timestamp || Date.now()
  };

  chatMessages.push(entry);
  if (chatMessages.length > 30) {
    chatMessages.shift();
  }

  if (senderName === myNickname && senderId === myNickname) {
    player.chatText = entry.message;
    player.chatTimer = 5.0;
  } else if (realPlayers[senderId]) {
    realPlayers[senderId].chatText = entry.message;
    realPlayers[senderId].chatTimer = 5.0;
    realPlayers[senderId].lastSeen = millis();
  }

  if (showInDialog) {
    showDialog(`💬 聊天室・${entry.nickname}`, entry.message, 4.5);
  }
}

function sendChatText(rawText) {
  const msg = (rawText || '').trim().slice(0, 120);
  if (!msg) return;

  player.chatText = msg;
  player.chatTimer = 5.0;
  showDialog(`💬 ${myNickname}（聊天室）`, msg, 4.5);

  pushChatMessage({
    senderId: myNickname,
    nickname: myNickname,
    message: msg,
    timestamp: Date.now()
  }, false);

  if (typeof MP !== 'undefined') {
    if (typeof MP.chat === 'function') {
      MP.chat(msg);
    }
    if (typeof MP.send === 'function') {
      MP.send({
        type: 'chat',
        nickname: myNickname,
        text: msg,
        message: msg,
        timestamp: Date.now()
      });
    }
  }
}

function syncPlayersFromMP(listOrMap) {
  if (!listOrMap) return;
  const list = Array.isArray(listOrMap)
    ? listOrMap
    : Object.entries(listOrMap).map(([id, val]) => ({ id, ...(val || {}) }));

  const seenIds = new Set();
  let matchedSelf = false;

  list.forEach(p => {
    if (!p) return;
    const pid = p.id || p.socketId || p.playerId || p.nickname || p.name;
    if (!pid) return;
    const pname = p.nickname || p.name || '玩家';

    const px = typeof p.x === 'number' ? p.x : 0;
    const pz = typeof p.z === 'number' ? p.z : 14.5;
    const pr = typeof p.rotY === 'number' ? p.rotY : (typeof p.dir === 'number' ? p.dir : 0);
    const pav = typeof p.avatarId === 'number' ? p.avatarId : (typeof p.avatar === 'number' ? p.avatar : 0);

    if (!matchedSelf && pname === myNickname && pav === myAvatarId && Math.hypot(px - player.x, pz - player.z) < 0.08) {
      matchedSelf = true;
      return;
    }

    seenIds.add(pid);

    if (!realPlayers[pid]) {
      realPlayers[pid] = {
        id: pid,
        name: pname,
        x: px,
        z: pz,
        targetX: px,
        targetZ: pz,
        rotY: pr,
        avatarId: pav,
        phase: 0,
        chatText: '',
        chatTimer: 0,
        lastSeen: millis()
      };
    } else {
      realPlayers[pid].name = pname;
      realPlayers[pid].targetX = px;
      realPlayers[pid].targetZ = pz;
      realPlayers[pid].rotY = pr;
      realPlayers[pid].avatarId = pav;
      realPlayers[pid].lastSeen = millis();
    }
  });

  Object.keys(realPlayers).forEach(existingId => {
    if (!seenIds.has(existingId) && millis() - realPlayers[existingId].lastSeen > 5000) {
      delete realPlayers[existingId];
    }
  });
}

function startMPConnection() {
  if (typeof MP === 'undefined') {
    showDialog("⚠️ 尚未載入 mp.js", "目前以單機/離線模式進行，請確認 index.html 是否可連上 mp.js。", 5.0);
    return;
  }

  try {
    if (typeof MP.on === 'function') {
      MP.on('players', (playersPayload) => {
        mpConnected = true;
        syncPlayersFromMP(playersPayload);
      });

      MP.on('chat', (chatPayload) => {
        mpConnected = true;
        pushChatMessage(chatPayload, true);
      });

      MP.on('rank', (rankPayload) => {
        mpConnected = true;
        if (Array.isArray(rankPayload)) {
          leaderboardData = rankPayload;
        }
      });

      MP.on('game_reset', () => {
        quests.forEach(q => { q.done = false; });
        allQuestsRewarded = false;
        showDialog("🔄 老師已開啟新一局！", "作答進度與排行榜已重設，歡迎重新挑戰！", 6.0);
      });
    }

    if (typeof MP.onMessage === 'function') {
      MP.onMessage((data) => {
        if (!data) return;
        mpConnected = true;

        if (Array.isArray(data)) {
          syncPlayersFromMP(data);
          return;
        }

        if (data.type === 'chat' || data.message || data.text) {
          pushChatMessage(data, true);
        }
        if (data.type === 'rank' && Array.isArray(data.rank)) {
          leaderboardData = data.rank;
        } else if (Array.isArray(data.leaderboard)) {
          leaderboardData = data.leaderboard;
        }
        if (data.players) {
          syncPlayersFromMP(data.players);
        }
      });
    }

    if (typeof MP.connect === 'function') {
      MP.connect(SERVER_URL, {
        nickname: myNickname,
        name: myNickname,
        avatarId: myAvatarId,
        avatar: myAvatarId,
        x: player.x,
        z: player.z,
        rotY: player.rotY
      });
      mpConnected = true;
    }

    broadcastMyMove();
  } catch (err) {
    console.warn('MP 連線初始化警告：', err);
  }
}

function broadcastMyMove() {
  if (typeof MP === 'undefined') return;
  const payload = {
    x: Number(player.x.toFixed(2)),
    z: Number(player.z.toFixed(2)),
    rotY: Number(player.rotY.toFixed(2)),
    dir: Number(player.rotY.toFixed(2)),
    nickname: myNickname,
    avatarId: myAvatarId
  };

  if (typeof MP.move === 'function') {
    MP.move(payload);
  } else if (typeof MP.send === 'function') {
    MP.send({ type: 'move', ...payload });
  }
}

function sendProgressToMP() {
  if (typeof MP === 'undefined') return;
  const doneCount = getCompletedQuestCount();
  const progressPayload = {
    correct: doneCount,
    correctCount: doneCount,
    firstTryCorrect: doneCount,
    firstTryCorrectCount: doneCount,
    doneCount
  };

  if (typeof MP.progress === 'function') {
    MP.progress(progressPayload);
  } else if (typeof MP.send === 'function') {
    MP.send({ type: 'progress', ...progressPayload });
  }
}

window.addEventListener('blur', () => {
  keysDown = {};
  isDragging = false;
});

window.addEventListener('DOMContentLoaded', () => {
  const avatarBtns = document.querySelectorAll('.avatar-btn');
  avatarBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      avatarBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      myAvatarId = parseInt(btn.dataset.id, 10) || 0;
    });
  });

  const startBtn = document.getElementById('start-game-btn');
  const nickInput = document.getElementById('nickname-input');

  const enterCampus = () => {
    const rawNick = nickInput ? nickInput.value.trim() : '';
    myNickname = rawNick ? Array.from(rawNick).slice(0, 12).join('') : `玩家${Math.floor(Math.random() * 90 + 10)}`;
    player.shirt = AVATAR_SHIRTS[myAvatarId % AVATAR_SHIRTS.length];

    keysDown = {};
    state.isSitting = false;
    state.sittingBench = null;
    player.isDrowned = false;
    fightState.active = false;
    fightState.target = null;

    if (nickInput) nickInput.blur();

    const overlay = document.getElementById('login-overlay');
    if (overlay) {
      overlay.classList.add('fade-out');
      overlay.style.display = 'none';
    }
    focusCanvas();

    gameStarted = true;
    startMPConnection();

    showDialog(
      `👋 歡迎來到淡江大學，${myNickname}！`,
      `使用 WASD 或方向鍵移動，按 [Enter] 聊天，按 [空白鍵] / [E] 互動。`,
      6.5
    );
  };

  if (startBtn) {
    startBtn.addEventListener('click', enterCampus);
  }

  if (nickInput) {
    nickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        enterCampus();
      }
    });
  }

  const chatBar = document.getElementById('chat-bar');
  const chatInput = document.getElementById('chat-input');
  const chatSendBtn = document.getElementById('chat-send-btn');

  if (chatSendBtn && chatInput) {
    chatSendBtn.addEventListener('click', () => {
      sendChatText(chatInput.value);
      chatInput.value = '';
      chatInput.blur();
      keysDown = {};
      if (chatBar) chatBar.classList.add('hidden');
      focusCanvas();
    });
  }

  if (chatInput) {
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendChatText(chatInput.value);
        chatInput.value = '';
        chatInput.blur();
        keysDown = {};
        if (chatBar) chatBar.classList.add('hidden');
        focusCanvas();
        e.stopPropagation();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        chatInput.blur();
        keysDown = {};
        if (chatBar) chatBar.classList.add('hidden');
        focusCanvas();
        e.stopPropagation();
      }
    });
  }
});

function completeQuest(questId) {
  const q = quests.find(item => item.id === questId);
  if (q && !q.done) {
    q.done = true;
    sendProgressToMP();
    checkAllQuestsCompleted();
  }
}

function getCompletedQuestCount() {
  return quests.filter(q => q.done).length;
}

function checkAllQuestsCompleted() {
  if (!allQuestsRewarded && quests.every(q => q.done)) {
    allQuestsRewarded = true;
    rewardBannerTimer = 7.0;
    state.shakeTimer = 0.55;
    spawnRewardBurst();
    showDialog(
      "🎉 五格任務全數完成！特效獎勵啟動！",
      "恭喜解鎖【淡江傳奇光環】與全場慶典特效！",
      7.0
    );
  }
}

function spawnRewardBurst() {
  const palette = ['#ffd166', '#ff595e', '#4cc9f0', '#70e000', '#f72585', '#ffffff'];
  for (let i = 0; i < 65; i++) {
    const ang = random(TWO_PI);
    const spd = random(3, 11);
    rewardParticles.push({
      x: player.x,
      y: 1.5 + random(0, 2.5),
      z: player.z,
      vx: cos(ang) * spd,
      vy: random(4, 11),
      vz: sin(ang) * spd,
      size: random(0.14, 0.28),
      color: random(palette),
      life: random(1.8, 3.2)
    });
  }
}

function getWeather() {
  return WEATHER_MODES[weatherIndex];
}

function isRaining() {
  return getWeather() === 'rain';
}

function setup() {
  const w = max(320, windowWidth || 1280);
  const h = max(240, windowHeight || 720);
  const cnv = createCanvas(w, h, WEBGL);
  cnv.elt.addEventListener('contextmenu', (e) => e.preventDefault());
  cnv.elt.setAttribute('tabindex', '0');

  hud = createGraphics(w, h);
  hud.textFont('sans-serif');
  initWorld();
  initRain();
}

function windowResized() {
  const w = max(320, windowWidth || 1280);
  const h = max(240, windowHeight || 720);
  resizeCanvas(w, h);
  if (hud) {
    hud.resizeCanvas(w, h);
  }
}

// ==========================================
// 1. 初始化平台、橋樑、校園地點與 NPC
// ==========================================
function initWorld() {
  platforms = [];
  bridges = [];
  trees = [];
  bushes = [];
  benches = [];
  lanterns = [];
  streetLamps = [];
  groundUmbrellas = [];
  cyclists = [];
  walkRects = [];
  blockRects = [];
  blockCircles = [];
  interactables = [];
  balls = [];
  npcs = [];

  addPlatform(0, 14, 16, 10, C.tile);
  addPlatform(0, 0, 22, 16, C.tile);
  addPlatform(0, -22, 20, 16, C.grass);
  addPlatform(24, 0, 18, 22, C.grass);
  addPlatform(-22, 0, 15, 16, C.tile);
  addPlatform(-22, -20, 15, 14, C.tile);

  addBridge(0, 8.5, 5.4, 3.6, 'z');
  addBridge(0, -11.5, 5.4, 7.2, 'z');
  addBridge(13, 0, 6.2, 5.4, 'x');
  addBridge(-13, 0, 5.6, 5.4, 'x');
  addBridge(-22, -10.5, 5.2, 5.2, 'z');

  blockCircles.push({ x: -3.6, z: 16.5, r: 0.85 }, { x: 3.6, z: 16.5, r: 0.85 });
  interactables.push({
    type: 'gate',
    x: 0, z: 16.2,
    radius: 3.2,
    prompt: '按 [空白鍵] 查看「淡江校門牌樓」介紹'
  });

  blockCircles.push({ x: 0, z: 0, r: 2.3 });
  interactables.push({
    type: 'landmark',
    x: 0, z: 0,
    radius: 3.8,
    prompt: '按 [空白鍵] 查看「書卷廣場（蛋捲）」介紹'
  });

  lanterns.push({ x: -5.5, z: -5.5 }, { x: 5.5, z: -5.5 }, { x: -5.5, z: 5.5 }, { x: 5.5, z: 5.5 });
  lanterns.forEach(l => blockCircles.push({ x: l.x, z: l.z, r: 0.85 }));

  const lampCoords = [
    { x: -3.4, z: 11.5 }, { x: 3.4, z: 11.5 },
    { x: -3.2, z: -6.8 }, { x: 3.2, z: -6.8 },
    { x: 16.5, z: -4.5 }, { x: 16.5, z: 4.5 },
    { x: -16.2, z: -4.5 }, { x: -16.2, z: -18.5 },
    { x: -5.5, z: -16.2 }, { x: 5.5, z: -16.2 }
  ];
  lampCoords.forEach(lc => {
    streetLamps.push(lc);
    blockCircles.push({ x: lc.x, z: lc.z, r: 0.35 });
  });

  addGroundUmbrella(2.6, 2.8, '#e8743b', "廣場橘色雨傘");
  addGroundUmbrella(-4.2, -16.0, '#4a90e2', "圖書館藍色雨傘");
  addGroundUmbrella(17.8, 1.5, '#f2c230', "運動場黃色雨傘");

  addBench(-4.2, 0, HALF_PI, "書卷廣場長椅");
  addBench(4.2, 0, -HALF_PI, "廣場側長椅");
  addBench(-6.5, -18.2, 0.4, "圖書館前長椅");
  addBench(16.8, -6.5, HALF_PI, "運動場長椅");
  addBench(-17.8, 5.2, -HALF_PI, "系館外長椅");
  addBench(-17.8, -16.5, -HALF_PI, "文館外長椅");

  addTree(-6.2, 15.5, 1.0);
  addTree(6.2, 15.5, 1.0);
  addTree(-8.5, -6.5, 1.1);
  addTree(8.5, 6.5, 1.0);
  addTree(7.5, -18.2, 1.2);
  addTree(-7.5, -26.2, 1.0);
  addTree(17.2, 8.5, 1.1);
  addTree(-27.2, -23.5, 1.0);

  bushes = [
    { x: -8.8, z: 5.2, r: 0.55 },
    { x: 8.8, z: -5.2, r: 0.55 },
    { x: -7.8, z: -16.8, r: 0.5 },
    { x: 7.8, z: -25.0, r: 0.5 },
    { x: 17.5, z: -8.5, r: 0.55 },
    { x: -26.8, z: -14.8, r: 0.5 }
  ];
  bushes.forEach(bs => blockCircles.push({ x: bs.x, z: bs.z, r: bs.r }));

  blockRects.push({ minX: -5.6, maxX: 5.6, minZ: -27.9, maxZ: -21.1 });
  interactables.push({
    type: 'library',
    x: 0, z: -19.8,
    radius: 2.5,
    borrowed: false,
    prompt: '按 [空白鍵] 進入「覺生紀念圖書館」借書'
  });

  blockRects.push({ minX: -27.4, maxX: -20.0, minZ: -4.6, maxZ: 4.6 });
  interactables.push({
    type: 'dept',
    x: -19.0, z: 0,
    radius: 2.6,
    prompt: '按 [空白鍵] 查看「教育科技系館」介紹'
  });

  blockRects.push({ minX: -27.6, maxX: -20.0, minZ: -24.4, maxZ: -16.0 });
  interactables.push({
    type: 'arts',
    x: -19.0, z: -20.0,
    radius: 2.6,
    prompt: '按 [空白鍵] 查看「文館」介紹'
  });

  blockCircles.push({ x: 24.5, z: 6.2, r: 0.4 });
  addBall(24.5, 3.2, 0.32, '#e8611a', "籃球");
  addBall(23.5, -2.0, 0.28, '#f7e354', "排球");

  cyclists = [
    {
      name: "騎單車的同學A",
      frameColor: '#2e6f40',
      shirt: '#f2c230',
      pants: '#2c3e50',
      hair: '#1c1c1c',
      waypoints: [
        { x: -7.5, z: 5.5 },
        { x: 7.5, z: 5.5 },
        { x: 7.5, z: -5.5 },
        { x: -7.5, z: -5.5 }
      ],
      wpIndex: 1,
      x: -7.5, z: 5.5, rotY: HALF_PI,
      wheelPhase: 0,
      cooldown: 0,
      defeatedFloating: false,
      floatIndex: 0
    },
    {
      name: "騎單車的同學B",
      frameColor: '#3b5998',
      shirt: '#e66c7a',
      pants: '#2c3e50',
      hair: '#3d2b1f',
      waypoints: [
        { x: -18.0, z: -6.5 },
        { x: -18.0, z: -14.5 },
        { x: -25.5, z: -14.5 },
        { x: -25.5, z: -6.5 }
      ],
      wpIndex: 1,
      x: -18.0, z: -6.5, rotY: 0,
      wheelPhase: 1.5,
      cooldown: 0,
      defeatedFloating: false,
      floatIndex: 0
    }
  ];

  npcs = [
    {
      role: "teacher",
      name: "教科系陳教授",
      x: -4.5, z: 4.2, rotY: 0.4, phase: 0,
      shirt: '#3b5998', pants: '#1f2937', hair: '#666666', glasses: true, bag: null,
      hasSpareUmbrella: true, umbrellaColor: '#2e6f40',
      defeatedFloating: false,
      floatIndex: 0,
      dialogues: [
        "陳教授：「做數位教材時，記得先分析學習者起點行為與認知負荷，不要把畫面塞太滿。」",
        "陳教授：「把互動遊戲結合教學目標，例如用 p5.js 或 3D 場景做情境模擬，學習動機通常會提升很多。」",
        "陳教授：「下課後也可以去北邊的覺生紀念圖書館找教學設計與多媒體學習的參考書喔！」"
      ],
      idx: 0
    },
    {
      role: "teacher",
      name: "多媒體林老師",
      x: -3.2, z: -19.2, rotY: 0, phase: 1,
      shirt: '#2e6f40', pants: '#2c3e50', hair: '#3d2b1f', glasses: true, bag: C.yellow,
      hasSpareUmbrella: true, umbrellaColor: '#e66c7a',
      defeatedFloating: false,
      floatIndex: 0,
      dialogues: [
        "林老師：「教育科技不只是會用軟體，更重要的是『為什麼要用這個媒體』以及它如何幫助理解。」",
        "林老師：「做簡報或專題時，視覺階層、對比與留白都很重要，能讓重點一眼被看見。」"
      ],
      idx: 0
    },
    {
      role: "student",
      name: "教科大二小美",
      x: 4.5, z: 4.2, rotY: -0.3, phase: 1.5,
      shirt: '#e66c7a', pants: '#2c3e50', hair: '#231815', glasses: false, bag: '#f2c230',
      hasSpareUmbrella: true, umbrellaColor: '#7ec8e3',
      defeatedFloating: false,
      floatIndex: 0,
      dialogues: [
        "小美：「我們這週教科小組作業在討論互動式教學網站，你覺得加音效跟即時回饋會不會更好玩？」",
        "小美：「想下水游泳的話，先跟老師拿泳衣，再到平台邊緣的水域按空白鍵就能下水囉！」"
      ],
      idx: 0
    },
    {
      role: "student",
      name: "教科大三阿傑",
      x: 20.5, z: -3.5, rotY: 0, phase: 2,
      shirt: '#4a77d4', pants: '#2c3e50', hair: '#1c1c1c', glasses: false, bag: '#ffffff',
      hasSpareUmbrella: false, umbrellaColor: '#e8743b',
      defeatedFloating: false,
      floatIndex: 0,
      patrol: [{ x: 20.5, z: -3.5 }, { x: 20.5, z: 3.5 }],
      pIdx: 0,
      dialogues: [
        "阿傑：「我在做專題原型時，發現先把核心互動跑通再慢慢加細節，比較不容易卡關！」",
        "阿傑：「運動場這裡活動一下很紓壓，按空白鍵就能踢球，走過去撞到球也會滾動喔！」"
      ],
      idx: 0
    }
  ];

  npcs.forEach(npc => {
    blockCircles.push({
      get x() { return npc.defeatedFloating ? -999 : npc.x; },
      get z() { return npc.defeatedFloating ? -999 : npc.z; },
      r: 0.45
    });
    interactables.push({
      type: 'npc',
      npcObj: npc,
      get x() { return npc.x; },
      get z() { return npc.z; },
      radius: 2.5,
      get active() { return !npc.defeatedFloating; },
      get prompt() {
        if (npc.role === 'teacher' && !player.hasSwimsuit) {
          return `按 [空白鍵] 拿泳衣｜[右鍵] 自由搏擊「${npc.name}」`;
        }
        return `按 [空白鍵] 對話｜[右鍵] 自由搏擊「${npc.name}」`;
      }
    });
  });
}

function addGroundUmbrella(x, z, color, label) {
  const u = { x, z, color, label, picked: false };
  groundUmbrellas.push(u);
  interactables.push({
    type: 'umbrella',
    umbObj: u,
    get x() { return u.x; },
    get z() { return u.z; },
    radius: 1.8,
    get active() { return !u.picked; },
    prompt: `按 [空白鍵] 撿起${label}`
  });
}

function initRain() {
  rainDrops = [];
  for (let i = 0; i < 170; i++) {
    rainDrops.push({
      x: random(-36, 36),
      y: random(2, 24),
      z: random(-34, 22),
      speed: random(18, 26)
    });
  }
}

function addPlatform(x, z, w, d, topColor) {
  platforms.push({ x, z, w, d, topColor });
  walkRects.push({
    minX: x - w / 2 + 0.25,
    maxX: x + w / 2 - 0.25,
    minZ: z - d / 2 + 0.25,
    maxZ: z + d / 2 - 0.25
  });
}

function addBridge(x, z, w, d, dir) {
  bridges.push({ x, z, w, d, dir });
  walkRects.push({
    minX: x - w / 2 + 0.35,
    maxX: x + w / 2 - 0.35,
    minZ: z - d / 2 + 0.35,
    maxZ: z + d / 2 - 0.35
  });
}

function addTree(x, z, scale) {
  trees.push({ x, z, scale });
  blockCircles.push({ x, z, r: 0.55 * scale });
}

function addBench(x, z, rotY, label) {
  benches.push({ x, z, rotY, label });
  blockCircles.push({ x, z, r: 0.65 });
  interactables.push({
    type: 'bench',
    x, z, rotY,
    radius: 2.0,
    prompt: `按 [空白鍵] 坐下休息 / 起身（${label}）`
  });
}

function addBall(x, z, r, color, name) {
  const b = {
    x, y: r + 1.2, z, r, color, name,
    vx: 0, vy: 0, vz: 0,
    rotX: 0, rotZ: 0,
    bounds: { minX: 16.2, maxX: 31.8, minZ: -9.8, maxZ: 9.8 }
  };
  balls.push(b);
  interactables.push({
    type: 'ball',
    ballObj: b,
    get x() { return b.x; },
    get z() { return b.z; },
    radius: 1.7,
    prompt: `按 [空白鍵] 踢出 / 投擲${name}`
  });
}

function isOnLand(x, z) {
  return walkRects.some(r => x >= r.minX - 0.25 && x <= r.maxX + 0.25 && z >= r.minZ - 0.25 && z <= r.maxZ + 0.25);
}

function canStandAt(x, z, isSwimming) {
  if (!isSwimming && !isOnLand(x, z)) return false;
  if (isSwimming) {
    if (isOnLand(x, z)) return false;
    if (abs(x) > 45 || z < -40 || z > 28) return false;
    return true;
  }
  for (const r of blockRects) {
    if (x > r.minX - 0.35 && x < r.maxX + 0.35 && z > r.minZ - 0.35 && z < r.maxZ + 0.35) {
      return false;
    }
  }
  for (const c of blockCircles) {
    if (Math.hypot(x - c.x, z - c.z) < c.r + 0.32) {
      return false;
    }
  }
  return true;
}

function isNearWaterEdge() {
  if (player.isSwimming) return true;
  const checkDirs = [
    [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1],
    [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]
  ];
  return checkDirs.some(([dx, dz]) => !isOnLand(player.x + dx, player.z + dz));
}

function findNearbyWaterPoint() {
  const checkDirs = [
    [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2],
    [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]
  ];
  for (const [dx, dz] of checkDirs) {
    const wx = player.x + dx;
    const wz = player.z + dz;
    if (!isOnLand(wx, wz) && abs(wx) < 38 && wz > -36 && wz < 24) {
      return { x: wx, z: wz };
    }
  }
  return null;
}

function findNearbyLandPoint() {
  for (let r = 0.5; r <= 4.5; r += 0.5) {
    for (let a = 0; a < TWO_PI; a += PI / 6) {
      const lx = player.x + cos(a) * r;
      const lz = player.z + sin(a) * r;
      if (isOnLand(lx, lz) && canStandAt(lx, lz, false)) {
        return { x: lx, z: lz };
      }
    }
  }
  return { x: 0, z: 9.0 };
}

// ==========================================
// 2. 攝影機、投影與滑鼠互動
// ==========================================
function getCameraBasis() {
  const shakeX = state.shakeTimer > 0 ? sin(millis() * 0.08) * 7 : 0;
  const shakeY = state.shakeTimer > 0 ? cos(millis() * 0.09) * 6 : 0;

  const px = player.x * SCALE + shakeX;
  const pz = player.z * SCALE;
  const tx = px;
  const ty = -1.2 * SCALE + shakeY;
  const tz = pz;

  const horizDist = camDist * Math.cos(camPitch);
  const camY = ty - camDist * Math.sin(camPitch);
  const camX = tx + horizDist * Math.sin(camYaw);
  const camZ = tz + horizDist * Math.cos(camYaw);

  let fx = tx - camX, fy = ty - camY, fz = tz - camZ;
  const flen = Math.hypot(fx, fy, fz) || 1;
  fx /= flen; fy /= flen; fz /= flen;

  let rx = fz, ry = 0, rz = -fx;
  const rlen = Math.hypot(rx, ry, rz) || 1;
  rx /= rlen; ry /= rlen; rz /= rlen;

  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  return { camX, camY, camZ, tx, ty, tz, fx, fy, fz, rx, ry, rz, ux, uy, uz };
}

function projectToScreen(wx, wy, wz, basis) {
  const dx = wx * SCALE - basis.camX;
  const dy = -wy * SCALE - basis.camY;
  const dz = wz * SCALE - basis.camZ;

  const zCam = dx * basis.fx + dy * basis.fy + dz * basis.fz;
  if (zCam <= 15) return null;

  const xCam = dx * basis.rx + dy * basis.ry + dz * basis.rz;
  const yCam = dx * basis.ux + dy * basis.uy + dz * basis.uz;

  const fov = PI / 4;
  const f = (height / 2) / Math.tan(fov / 2);

  const sx = width / 2 + (xCam / zCam) * f;
  const sy = height / 2 + (yCam / zCam) * f;
  return { x: sx, y: sy, dist: zCam };
}

function findNearestPedestrian(maxDist = 3.2) {
  let best = null;
  let minD = maxDist;
  for (const npc of npcs) {
    if (npc.defeatedFloating) continue;
    const d = Math.hypot(player.x - npc.x, player.z - npc.z);
    if (d < minD) {
      minD = d;
      best = npc;
    }
  }
  for (const cy of cyclists) {
    if (cy.defeatedFloating) continue;
    const d = Math.hypot(player.x - cy.x, player.z - cy.z);
    if (d < minD) {
      minD = d;
      best = cy;
    }
  }
  return best;
}

function startFreeFight(ped) {
  fightState.active = true;
  fightState.target = ped;
  fightState.enemyHp = 100;
  fightState.enemyMaxHp = 100;
  fightState.timer = 8.0;
  fightState.clickCount = 0;
  fightState.hitFlash = 0;
  player.rotY = atan2(ped.x - player.x, ped.z - player.z);
  ped.rotY = atan2(player.x - ped.x, player.z - ped.z);

  showDialog(
    `🥊 自由搏擊開戰：${ped.name}！`,
    "快【連點滑鼠左鍵】出拳攻擊，把對手血條打空就能讓他飄在你身後！",
    5.0
  );
}

function registerFightHit() {
  if (!fightState.active || !fightState.target) return;
  fightState.clickCount += 1;
  fightState.enemyHp = max(0, fightState.enemyHp - 12);
  fightState.hitFlash = 0.16;
  player.punchAnim = 0.25;
  state.shakeTimer = max(state.shakeTimer, 0.12);

  const ped = fightState.target;
  const ang = atan2(ped.x - player.x, ped.z - player.z);
  crashSparks.push({
    x: ped.x, y: 1.1, z: ped.z,
    vx: cos(ang) * random(2, 5),
    vy: random(1.5, 4),
    vz: sin(ang) * random(2, 5),
    size: random(0.1, 0.18),
    color: random(['#ffd166', '#ff595e', '#ffffff']),
    life: 0.35
  });

  if (fightState.enemyHp <= 0) {
    ped.defeatedFloating = true;
    ped.floatIndex = getFloatingCount();
    fightState.active = false;
    fightState.target = null;
    completeQuest(3);
    showDialog(
      `🏆 搏擊勝利！${ped.name} 已被打服！`,
      `${ped.name} 變成飄浮小跟班跟在你身後囉！（任務3完成）`,
      5.5
    );
  }
}

function getFloatingCount() {
  let count = 0;
  npcs.forEach(n => { if (n.defeatedFloating) count++; });
  cyclists.forEach(c => { if (c.defeatedFloating) count++; });
  return count;
}

function mousePressed() {
  if (!gameStarted) return;
  focusCanvas();

  if (mouseButton === RIGHT && !player.isDrowned) {
    const ped = findNearestPedestrian(3.2);
    if (ped && !fightState.active) {
      startFreeFight(ped);
      return false;
    }
  }

  if (mouseButton === LEFT && fightState.active) {
    registerFightHit();
  }

  isDragging = true;
  dragPrevX = mouseX;
  dragPrevY = mouseY;
  dragDistance = 0;
}

function mouseDragged() {
  if (!gameStarted) return;
  dragDistance += dist(mouseX, mouseY, dragPrevX, dragPrevY);
}

function mouseReleased() {
  if (!gameStarted) return;
  if (mouseButton === LEFT && fightState.active && dragDistance > 6) {
    registerFightHit();
  }
  isDragging = false;
}

// ==========================================
// 3. 主迴圈 draw()（加入安全保護避免單幀例外導致黑屏）
// ==========================================
function draw() {
  try {
    if (!hud || width <= 0 || height <= 0) return;

    const dt = min((deltaTime || 16) / 1000, 0.05);

    if (isDragging && gameStarted) {
      const dx = mouseX - dragPrevX;
      const dy = mouseY - dragPrevY;
      dragPrevX = mouseX;
      dragPrevY = mouseY;
      camYaw -= dx * 0.009;
      camPitch = constrain(camPitch + dy * 0.008, 0.16, PI * 0.44);
    }

    updateWorld(dt);

    const wMode = getWeather();
    if (state.isNight) {
      background(C.waterNight);
    } else if (wMode === 'rain') {
      background(C.waterRain);
    } else if (wMode === 'mist') {
      background(C.waterMist);
    } else {
      background(C.waterSunny);
    }

    perspective(PI / 4, width / height, 10, 4500);

    const basis = getCameraBasis();
    camera(basis.camX, basis.camY, basis.camZ, basis.tx, basis.ty, basis.tz, 0, 1, 0);

    if (state.isNight) {
      ambientLight(70, 82, 105);
      directionalLight(95, 110, 135, -0.5, -1, -0.4);
    } else if (wMode === 'rain') {
      ambientLight(125, 138, 145);
      directionalLight(165, 178, 190, -0.5, -1, -0.4);
    } else if (wMode === 'mist') {
      ambientLight(150, 162, 165);
      directionalLight(190, 200, 205, -0.5, -1, -0.4);
    } else {
      ambientLight(168, 178, 172);
      directionalLight(255, 246, 226, -0.6, -1.2, -0.5);
    }

    noStroke();
    drawWaterSurface();
    drawSwimRipples();
    drawDrownBubbles();
    drawPlatformsAndBridges();

    drawCampusGate(0, 16.5);
    drawEggRollSculpture(0, 0);
    lanterns.forEach(l => drawPalaceLantern(l.x, l.z));
    streetLamps.forEach(sl => drawStreetLamp(sl.x, sl.z));
    drawLibrary(0, -24.5);
    drawSportsGround(24.5, 0);
    drawDeptBuilding(-23.5, 0);
    drawArtsBuilding(-23.5, -20.2);

    benches.forEach(b => drawBench(b));
    trees.forEach(t => drawTree(t));
    bushes.forEach(bs => drawBush(bs));
    groundUmbrellas.forEach(u => { if (!u.picked) drawUmbrellaProp(u.x, 0.15, u.z, u.color, false); });
    balls.forEach(b => drawBall(b));

    cyclists.forEach(cy => drawCyclist(cy));
    drawPet(pet);

    Object.values(realPlayers).forEach(rp => {
      const c = {
        x: rp.x, z: rp.z, rotY: rp.rotY, phase: rp.phase, punchAnim: 0,
        shirt: AVATAR_SHIRTS[(rp.avatarId || 0) % AVATAR_SHIRTS.length],
        pants: '#2c3e50', swimsuit: '#1e90ff', hair: '#2b1d14', bag: '#f2c230',
        hasUmbrella: false, isSwimming: !isOnLand(rp.x, rp.z)
      };
      drawChibi(c, false, c.isSwimming, false, 0, false);
    });

    drawChibi(player, state.isSitting, player.isSwimming, player.isDrowned, 0, false);
    if (allQuestsRewarded) {
      drawRewardAura(player.x, player.isSwimming ? -1.4 : 0, player.z);
    }
    npcs.forEach(npc => drawChibi(npc, false, false, false, 0, npc.defeatedFloating));
    drawCrashSparks();
    drawRewardParticles();

    if (isRaining()) {
      drawRain();
    }

    drawHUD(basis);
    resetMatrix();
    ortho(-width / 2, width / 2, -height / 2, height / 2, -100, 100);
    noLights();
    image(hud, -width / 2, -height / 2);
  } catch (err) {
    console.error('draw() 發生錯誤：', err);
    resetMatrix();
    ortho(-width / 2, width / 2, -height / 2, height / 2, -100, 100);
    noLights();
    background('#121c29');
  }
}

// ==========================================
// 4. 世界邏輯更新 updateWorld(dt)
// ==========================================
function isMoveKeyPressed(codeName, charLower) {
  return Boolean(
    keysDown[codeName] ||
    (charLower && keysDown['Key_' + charLower])
  );
}

function updateWorld(dt) {
  cycleTimer -= dt;
  if (cycleTimer <= 0) {
    cycleTimer = DAY_CYCLE_SECONDS;
    state.isNight = !state.isNight;
  }

  if (state.shakeTimer > 0) state.shakeTimer = max(0, state.shakeTimer - dt);
  if (rewardBannerTimer > 0) rewardBannerTimer = max(0, rewardBannerTimer - dt);
  if (player.punchAnim > 0) player.punchAnim = max(0, player.punchAnim - dt);
  if (player.chatTimer > 0) player.chatTimer = max(0, player.chatTimer - dt);

  if (state.dialogBox && state.dialogBox.highlightTimer > 0) {
    state.dialogBox.highlightTimer = max(0, state.dialogBox.highlightTimer - dt);
  }

  Object.keys(realPlayers).forEach(id => {
    const rp = realPlayers[id];
    if (millis() - rp.lastSeen > 12000) {
      delete realPlayers[id];
      return;
    }
    const dx = rp.targetX - rp.x;
    const dz = rp.targetZ - rp.z;
    if (Math.hypot(dx, dz) > 0.01) {
      rp.x += dx * min(1, dt * 12);
      rp.z += dz * min(1, dt * 12);
      rp.phase += dt * 10;
    }
    if (rp.chatTimer > 0) rp.chatTimer = max(0, rp.chatTimer - dt);
  });

  if (fightState.active) {
    fightState.timer -= dt;
    if (fightState.hitFlash > 0) fightState.hitFlash = max(0, fightState.hitFlash - dt);
    if (fightState.timer <= 0) {
      fightState.active = false;
      fightState.target = null;
      showDialog(
        "⏱️ 搏擊時間到！",
        "對手趁隙溜走了，靠近後按 [右鍵] 可以再次挑戰！",
        4.0
      );
    }
  }

  const activeEl = document.activeElement;
  const typingInInput = activeEl && (
    activeEl.id === 'nickname-input' ||
    activeEl.id === 'chat-input' ||
    activeEl.tagName === 'INPUT' ||
    activeEl.tagName === 'TEXTAREA'
  );

  if (gameStarted && !typingInInput && !state.isSitting && !player.isDrowned && !fightState.active) {
    let moveForward = 0;
    let moveRight = 0;
    if (isMoveKeyPressed('KeyW', 'w') || keysDown['ArrowUp']) moveForward += 1;
    if (isMoveKeyPressed('KeyS', 's') || keysDown['ArrowDown']) moveForward -= 1;
    if (isMoveKeyPressed('KeyD', 'd') || keysDown['ArrowRight']) moveRight += 1;
    if (isMoveKeyPressed('KeyA', 'a') || keysDown['ArrowLeft']) moveRight -= 1;

    if (moveForward !== 0 || moveRight !== 0) {
      const sinY = Math.sin(camYaw);
      const cosY = Math.cos(camYaw);
      const fx = -sinY, fz = -cosY;
      const rx = cosY, rz = -sinY;

      let vx = fx * moveForward + rx * moveRight;
      let vz = fz * moveForward + rz * moveRight;
      const len = Math.hypot(vx, vz) || 1;
      vx /= len;
      vz /= len;

      const speed = player.isSwimming ? 4.2 : 6.2;
      const nx = player.x + vx * speed * dt;
      const nz = player.z + vz * speed * dt;

      if (canStandAt(nx, player.z, player.isSwimming)) player.x = nx;
      if (canStandAt(player.x, nz, player.isSwimming)) player.z = nz;

      player.rotY = atan2(vx, vz);
      player.phase += dt * (player.isSwimming ? 7 : 11);

      balls.forEach(b => {
        const bd = Math.hypot(player.x - b.x, player.z - b.z);
        if (bd < b.r + 0.55) {
          const ang = atan2(b.z - player.z, b.x - player.x);
          b.vx = cos(ang) * 7.5;
          b.vz = sin(ang) * 7.5;
          b.vy = 2.5;
          completeQuest(5);
        }
      });

      if (Math.hypot(player.x, player.z) < 4.5 || Math.hypot(player.x, player.z - 16) < 4.5) {
        completeQuest(5);
      }
    }
  }

  if (gameStarted && millis() - lastMoveSent > 80) {
    lastMoveSent = millis();
    broadcastMyMove();
  }

  if (player.isSwimming) {
    player.swimTimer += dt;
    if (random() < 0.25) {
      swimRipples.push({ x: player.x, z: player.z, r: 0.2, life: 1.0 });
    }
    if (player.swimTimer >= SWIM_DROWN_SECONDS && !player.isDrowned) {
      player.isDrowned = true;
      pet.hasJetski = true;
      pet.rescuePhase = 'toPlayer';
      showDialog(
        "🚨 游泳超過 10 秒體力透支！",
        "橘貓「橘皮」已駕駛水上摩托車全速前來救援！",
        5.0
      );
    }
  } else {
    player.swimTimer = 0;
  }

  updatePet(dt);
  updateNPCsAndCyclists(dt);

  balls.forEach(b => {
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.y += b.vy * dt;
    if (b.y > b.r + 0.05) {
      b.vy -= 14 * dt;
    } else {
      b.y = b.r + 0.05;
      b.vy = 0;
    }
    b.vx *= Math.pow(0.25, dt);
    b.vz *= Math.pow(0.25, dt);
    b.rotX += b.vz * dt * 2;
    b.rotZ -= b.vx * dt * 2;
    b.x = constrain(b.x, b.bounds.minX, b.bounds.maxX);
    b.z = constrain(b.z, b.bounds.minZ, b.bounds.maxZ);
  });

  swimRipples.forEach(r => { r.r += dt * 1.4; r.life -= dt; });
  swimRipples = swimRipples.filter(r => r.life > 0);

  if (player.isDrowned && random() < 0.4) {
    drownBubbles.push({
      x: player.x + random(-0.3, 0.3),
      y: -1.4,
      z: player.z + random(-0.3, 0.3),
      r: random(0.06, 0.14),
      life: 1.2
    });
  }
  drownBubbles.forEach(bb => { bb.y += dt * 1.2; bb.life -= dt; });
  drownBubbles = drownBubbles.filter(bb => bb.life > 0);

  crashSparks.forEach(sp => {
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.z += sp.vz * dt;
    sp.vy -= 9.8 * dt;
    sp.life -= dt;
  });
  crashSparks = crashSparks.filter(sp => sp.life > 0);

  rewardParticles.forEach(rp => {
    rp.x += rp.vx * dt;
    rp.y += rp.vy * dt;
    rp.z += rp.vz * dt;
    rp.vy -= 8.5 * dt;
    rp.life -= dt;
  });
  rewardParticles = rewardParticles.filter(rp => rp.life > 0);

  if (isRaining()) {
    rainDrops.forEach(rd => {
      rd.y -= rd.speed * dt;
      if (rd.y < -1.5) rd.y = random(18, 25);
    });
  }

  let nearest = null;
  let minD = Infinity;
  interactables.forEach(it => {
    if (it.active === false) return;
    const d = Math.hypot(player.x - it.x, player.z - it.z);
    if (d <= it.radius && d < minD) {
      minD = d;
      nearest = it;
    }
  });
  state.nearestInteractable = nearest;
}

function updatePet(dt) {
  if (pet.rescuePhase === 'toPlayer') {
    const dx = player.x - pet.x;
    const dz = player.z - pet.z;
    const d = Math.hypot(dx, dz);
    pet.rotY = atan2(dx, dz);
    if (d > 0.8) {
      pet.x += (dx / d) * 9.5 * dt;
      pet.z += (dz / d) * 9.5 * dt;
    } else {
      pet.rescuePhase = 'toLand';
      pet.landTarget = findNearbyLandPoint();
    }
  } else if (pet.rescuePhase === 'toLand') {
    const target = pet.landTarget || { x: 0, z: 9.0 };
    const dx = target.x - pet.x;
    const dz = target.z - pet.z;
    const d = Math.hypot(dx, dz);
    pet.rotY = atan2(dx, dz);
    if (d > 0.8) {
      pet.x += (dx / d) * 8.5 * dt;
      pet.z += (dz / d) * 8.5 * dt;
      player.x = pet.x;
      player.z = pet.z;
    } else {
      player.x = target.x;
      player.z = target.z;
      player.isSwimming = false;
      player.isDrowned = false;
      player.swimTimer = 0;
      pet.hasJetski = false;
      pet.isSwimming = false;
      pet.rescuePhase = 'idle';
      showDialog(
        "🚤 橘皮救援成功！",
        "你已安全回到岸上！下次游泳記得注意時間喔～",
        4.5
      );
    }
  } else {
    const tx = player.x - Math.sin(player.rotY) * 1.1;
    const tz = player.z - Math.cos(player.rotY) * 1.1;
    const dx = tx - pet.x;
    const dz = tz - pet.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.35) {
      pet.x += (dx / d) * min(d * 5, 6.0) * dt;
      pet.z += (dz / d) * min(d * 5, 6.0) * dt;
      pet.rotY = atan2(dx, dz);
    }
    pet.isSwimming = !isOnLand(pet.x, pet.z);
  }
}

function updateNPCsAndCyclists(dt) {
  let floatOrder = 0;
  npcs.forEach(npc => {
    if (npc.defeatedFloating) {
      const ang = player.rotY + PI + (floatOrder - 0.5) * 0.65;
      const distBack = 1.4 + floatOrder * 0.75;
      const tx = player.x + Math.sin(ang) * distBack;
      const tz = player.z + Math.cos(ang) * distBack;
      npc.x += (tx - npc.x) * min(1, dt * 6);
      npc.z += (tz - npc.z) * min(1, dt * 6);
      npc.rotY = player.rotY;
      floatOrder++;
    } else if (npc.patrol) {
      const target = npc.patrol[npc.pIdx];
      const dx = target.x - npc.x;
      const dz = target.z - npc.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.25) {
        npc.pIdx = (npc.pIdx + 1) % npc.patrol.length;
      } else {
        npc.x += (dx / d) * 1.8 * dt;
        npc.z += (dz / d) * 1.8 * dt;
        npc.rotY = atan2(dx, dz);
        npc.phase += dt * 7;
      }
    }
  });

  cyclists.forEach(cy => {
    if (cy.defeatedFloating) {
      const ang = player.rotY + PI + (floatOrder - 0.5) * 0.65;
      const distBack = 1.4 + floatOrder * 0.75;
      const tx = player.x + Math.sin(ang) * distBack;
      const tz = player.z + Math.cos(ang) * distBack;
      cy.x += (tx - cy.x) * min(1, dt * 6);
      cy.z += (tz - cy.z) * min(1, dt * 6);
      cy.rotY = player.rotY;
      floatOrder++;
      return;
    }
    const wp = cy.waypoints[cy.wpIndex];
    const dx = wp.x - cy.x;
    const dz = wp.z - cy.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.35) {
      cy.wpIndex = (cy.wpIndex + 1) % cy.waypoints.length;
    } else {
      cy.x += (dx / d) * 3.8 * dt;
      cy.z += (dz / d) * 3.8 * dt;
      cy.rotY = atan2(dx, dz);
      cy.wheelPhase += dt * 10;
    }
  });
}

// ==========================================
// 5. 鍵盤輸入與互動
// ==========================================
function recordKeyState(isDown, e) {
  if (e && e.code) {
    keysDown[e.code] = isDown;
  }
  const ch = (e && typeof e.key === 'string') ? e.key.toLowerCase() : '';
  if (ch && ch.length === 1) {
    keysDown['Key_' + ch] = isDown;
  }
  if (e && (e.key === 'ArrowUp' || e.code === 'ArrowUp')) keysDown['ArrowUp'] = isDown;
  if (e && (e.key === 'ArrowDown' || e.code === 'ArrowDown')) keysDown['ArrowDown'] = isDown;
  if (e && (e.key === 'ArrowLeft' || e.code === 'ArrowLeft')) keysDown['ArrowLeft'] = isDown;
  if (e && (e.key === 'ArrowRight' || e.code === 'ArrowRight')) keysDown['ArrowRight'] = isDown;
}

function keyPressed(e) {
  const activeEl = document.activeElement;
  if (activeEl && (activeEl.id === 'nickname-input' || activeEl.id === 'chat-input' || activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
    return;
  }

  recordKeyState(true, e);

  if (!gameStarted) return;

  const k = (e && typeof e.key === 'string' ? e.key : '').toLowerCase();

  if (k === 'c' || e?.code === 'KeyC') {
    toggleDialogBox();
  }

  if (k === 't' || e?.code === 'KeyT' || k === 'enter' || e?.code === 'Enter') {
    const chatBar = document.getElementById('chat-bar');
    const chatInput = document.getElementById('chat-input');
    keysDown = {};
    if (chatBar && chatInput) {
      chatBar.classList.remove('hidden');
      chatInput.focus();
    } else {
      const typed = window.prompt('輸入要送到聊天室的訊息：');
      if (typed) sendChatText(typed);
      focusCanvas();
    }
    return false;
  }

  if (k === 'v' || e?.code === 'KeyV') {
    weatherIndex = (weatherIndex + 1) % WEATHER_MODES.length;
  }
  if (k === 'n' || e?.code === 'KeyN') {
    state.isNight = !state.isNight;
  }

  if (k === ' ' || e?.code === 'Space' || k === 'e' || e?.code === 'KeyE') {
    handleInteraction();
    return false;
  }

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e?.key)) {
    return false;
  }
}

function keyReleased(e) {
  recordKeyState(false, e);
}

function handleInteraction() {
  if (player.isDrowned || fightState.active) {
    showDialog("🚨 救援進行中", "橘貓「橘皮」正在駕駛水上摩托車前來救援，請稍候！", 4.0);
    return;
  }

  if (state.isSitting) {
    state.isSitting = false;
    state.sittingBench = null;
    showDialog("🧍 已起身", "你已經從長椅起身，可以繼續逛校園或按 [空白鍵] 與周圍互動。", 3.5);
    return;
  }

  if (player.isSwimming) {
    const landPt = findNearbyLandPoint();
    player.x = landPt.x;
    player.z = landPt.z;
    player.isSwimming = false;
    showDialog("🏖️ 已回到岸上", "你已從水中安全上岸，繼續探索淡江校園吧！", 3.5);
    return;
  }

  const it = state.nearestInteractable;
  if (it) {
    if (it.type === 'gate') {
      completeQuest(5);
      showDialog(
        "🏛️ 地標介紹：淡江大學校門牌樓",
        "雙層飛簷紅柱牌樓象徵「樸實剛毅」校訓，穿過校門與木橋即可抵達中央的書卷廣場。",
        6.0
      );
      return;
    }
    if (it.type === 'landmark') {
      completeQuest(5);
      showDialog(
        "📜 地標介紹：書卷廣場（蛋捲廣場）",
        "白色雕塑由四片竹簡環繞而成，象徵知識傳承，因造型神似蛋捲，是淡江人最熟悉的精神地標！",
        6.5
      );
      return;
    }
    if (it.type === 'dept') {
      showDialog(
        "💻 地標介紹：教育科技學系館",
        "淡江教科系的學習基地！結合教學設計、數位媒體、p5.js 互動程式與 3D 模擬，培養跨域數位學習人才。",
        6.0
      );
      return;
    }
    if (it.type === 'arts') {
      showDialog(
        "🏮 地標介紹：文館（文學館）",
        "重簷綠瓦與朱紅廊柱的宮殿式建築，鄰近宮燈大道，充滿濃厚的人文藝術氣息。",
        6.0
      );
      return;
    }
    if (it.type === 'library') {
      completeQuest(4);
      it.borrowed = true;
      const book = random(state.bookCatalog);
      if (!state.borrowedBooks.includes(book)) state.borrowedBooks.push(book);
      showDialog(
        "📚 覺生紀念圖書館・借書成功！",
        `你借閱了 ${book}！館舍結合紅磚與挑高玻璃帷幕，屋頂鐘樓更是校園北側的醒目地標。（任務4完成）`,
        6.0
      );
      return;
    }
    if (it.type === 'bench') {
      completeQuest(4);
      state.isSitting = true;
      state.sittingBench = it;
      player.x = it.x;
      player.z = it.z;
      player.rotY = it.rotY;
      const benchName = it.prompt.split('（')[1]?.replace('）', '') || '長椅';
      showDialog(
        `🪑 正在「${benchName}」休息`,
        "吹著淡水微風欣賞校園風景，再按一次 [空白鍵] 即可起身。（任務4完成）",
        4.5
      );
      return;
    }
    if (it.type === 'umbrella') {
      it.umbObj.picked = true;
      player.hasUmbrella = true;
      player.umbrellaColor = it.umbObj.color;
      showDialog(
        `☂️ 撿起了${it.umbObj.label}`,
        "下雨天撐傘漫步校園更有氣氛！",
        4.0
      );
      return;
    }
    if (it.type === 'ball') {
      completeQuest(5);
      const b = it.ballObj;
      b.vx = Math.sin(player.rotY) * 9.5;
      b.vz = Math.cos(player.rotY) * 9.5;
      b.vy = 4.2;
      showDialog(
        `⚽ 漂亮一擊！踢出了${b.name}`,
        "運動場活力滿滿！（任務5完成）",
        4.0
      );
      return;
    }
    if (it.type === 'npc') {
      const npc = it.npcObj;
      if (npc.role === 'teacher' && !player.hasSwimsuit) {
        player.hasSwimsuit = true;
        completeQuest(1);
        showDialog(
          `🏊 獲得泳衣！（來自 ${npc.name}）`,
          `${npc.name}：「這套泳衣借你！現在可以到平台邊緣的水域按 [空白鍵] 下水游泳囉！」（任務1完成）`,
          6.0
        );
        return;
      }
      const line = npc.dialogues[npc.idx % npc.dialogues.length];
      npc.idx++;
      showDialog(
        `💬 與「${npc.name}」對話`,
        line,
        6.0
      );
      return;
    }
  }

  if (isNearWaterEdge()) {
    if (!player.hasSwimsuit) {
      showDialog(
        "⚠️ 還沒有泳衣喔！",
        "請先到書卷廣場或圖書館前找「陳教授」或「林老師」按 [空白鍵] 領取泳衣！",
        5.0
      );
    } else {
      const waterPt = findNearbyWaterPoint();
      if (waterPt) {
        player.x = waterPt.x;
        player.z = waterPt.z;
        player.isSwimming = true;
        player.swimTimer = 0;
        completeQuest(2);
        showDialog(
          "🏊 下水游泳體驗中！",
          "注意：連續游泳超過 10 秒會體力透支，到時橘貓「橘皮」會騎水上摩托車來救你！（任務2完成）",
          5.5
        );
      }
    }
    return;
  }

  showDialog(
    `📍 位置 (${player.x.toFixed(1)}, ${player.z.toFixed(1)})・附近尚無互動點`,
    "可走向陳教授、小美、圖書館、長椅、運動場球或校門／蛋捲廣場，再按 [空白鍵] 或 [E] 對話！",
    4.5
  );
}

// ==========================================
// 6. 3D 建築與角色繪圖
// ==========================================
function drawBox(w, h, d, col, x, y, z) {
  push();
  translate(x * SCALE, -y * SCALE, z * SCALE);
  fill(col);
  box(w * SCALE, h * SCALE, d * SCALE);
  pop();
}

function drawCyl(r, h, col, x, y, z, detailX = 16) {
  push();
  translate(x * SCALE, -y * SCALE, z * SCALE);
  fill(col);
  cylinder(r * SCALE, h * SCALE, detailX, 1);
  pop();
}

function drawRewardAura(x, y, z) {
  push();
  translate(x * SCALE, -(y + 0.15) * SCALE, z * SCALE);
  rotateX(HALF_PI);
  rotateZ(millis() * 0.002);
  fill('#ffd166');
  torus(1.05 * SCALE, 0.06 * SCALE, 20, 8);
  fill('#4cc9f0');
  torus(1.32 * SCALE, 0.04 * SCALE, 20, 8);
  pop();
}

function drawRewardParticles() {
  rewardParticles.forEach(rp => {
    push();
    translate(rp.x * SCALE, -rp.y * SCALE, rp.z * SCALE);
    fill(rp.color);
    sphere(rp.size * SCALE, 8, 8);
    pop();
  });
}

function drawCrashSparks() {
  crashSparks.forEach(sp => {
    push();
    translate(sp.x * SCALE, -sp.y * SCALE, sp.z * SCALE);
    fill(sp.color);
    sphere(sp.size * SCALE, 8, 8);
    pop();
  });
}

function drawRain() {
  push();
  stroke(210, 230, 255, 160);
  strokeWeight(1.5);
  rainDrops.forEach(rd => {
    line(rd.x * SCALE, -rd.y * SCALE, rd.z * SCALE, rd.x * SCALE, -(rd.y - 0.8) * SCALE, rd.z * SCALE);
  });
  noStroke();
  pop();
}

function drawWaterSurface() {
  const pulse = sin(millis() * 0.002) * 0.03;
  const col = state.isNight ? '#172638' : (isRaining() ? '#709aa6' : '#9adbe8');
  drawBox(160, 0.04, 160, col, 0, -1.55 + pulse, 0);
}

function drawSwimRipples() {
  swimRipples.forEach(rp => {
    push();
    translate(rp.x * SCALE, -1.52 * SCALE, rp.z * SCALE);
    rotateX(HALF_PI);
    fill(255, 255, 255, 166);
    torus(rp.r * SCALE, 0.03 * SCALE, 14, 6);
    pop();
  });
}

function drawDrownBubbles() {
  drownBubbles.forEach(bb => {
    push();
    translate(bb.x * SCALE, -bb.y * SCALE, bb.z * SCALE);
    fill(220, 248, 255, 216);
    sphere(bb.r * SCALE, 8, 8);
    pop();
  });
}

function drawPlatformsAndBridges() {
  platforms.forEach(p => {
    drawBox(p.w, 1.8, p.d, C.islandBase, p.x, -0.95, p.z);
    let surfColor = p.topColor;
    if (state.isNight) {
      surfColor = p.topColor === C.grass ? C.grassNight : C.tileNight;
    } else if (isRaining() && p.topColor === C.grass) {
      surfColor = C.grassRain;
    }
    drawBox(p.w, 0.12, p.d, surfColor, p.x, 0, p.z);
    drawBox(p.w + 0.12, 0.16, 0.16, C.yellow, p.x, -0.1, p.z + p.d / 2);
    drawBox(0.16, 0.16, p.d + 0.12, C.yellow, p.x + p.w / 2, -0.1, p.z);
    drawBox(p.w - 0.6, 0.35, p.d - 0.6, '#5c636a', p.x, -1.85, p.z);
  });

  bridges.forEach(b => {
    drawBox(b.w, 0.28, b.d, C.wood, b.x, -0.02, b.z);
    if (b.dir === 'z') {
      drawBox(b.w + 0.2, 0.12, 0.4, C.woodDark, b.x, -0.18, b.z - b.d * 0.3);
      drawBox(b.w + 0.2, 0.12, 0.4, C.woodDark, b.x, -0.18, b.z + b.d * 0.3);
      drawCyl(0.26, 1.4, C.islandBase, b.x - b.w * 0.35, -0.85, b.z, 10);
      drawCyl(0.26, 1.4, C.islandBase, b.x + b.w * 0.35, -0.85, b.z, 10);
      drawBox(0.12, 0.48, b.d, C.tkuRed, b.x - b.w / 2 + 0.15, 0.26, b.z);
      drawBox(0.12, 0.48, b.d, C.tkuRed, b.x + b.w / 2 - 0.15, 0.26, b.z);
    } else {
      drawBox(0.4, 0.12, b.d + 0.2, C.woodDark, b.x - b.w * 0.3, -0.18, b.z);
      drawBox(0.4, 0.12, b.d + 0.2, C.woodDark, b.x + b.w * 0.3, -0.18, b.z);
      drawCyl(0.26, 1.4, C.islandBase, b.x, -0.85, b.z - b.d * 0.35, 10);
      drawCyl(0.26, 1.4, C.islandBase, b.x, -0.85, b.z + b.d * 0.35, 10);
      drawBox(b.w, 0.48, 0.12, C.tkuRed, b.x, 0.26, b.z - b.d / 2 + 0.15);
      drawBox(b.w, 0.48, 0.12, C.tkuRed, b.x, 0.26, b.z + b.d / 2 - 0.15);
    }
  });
}

function drawCampusGate(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  for (const sx of [-3.6, 3.6]) {
    drawBox(1.6, 0.45, 1.6, C.tileAccent, sx, 0.22, 0);
    drawBox(1.3, 0.35, 1.3, '#cfc6b6', sx, 0.6, 0);
    drawCyl(0.26, 3.6, C.tkuRed, sx - 0.28, 2.4, 0, 14);
    drawCyl(0.26, 3.6, C.tkuRed, sx + 0.28, 2.4, 0, 14);
    drawBox(1.25, 0.25, 1.1, C.gold, sx, 4.1, 0);
    drawBox(2.2, 0.22, 1.5, C.tkuRoofTile, sx, 4.32, 0);
    drawBox(1.8, 0.18, 1.2, C.tkuGreen, sx, 4.5, 0);
  }
  for (const lx of [-4.6, 4.6]) {
    drawBox(0.75, 0.55, 0.85, '#d5cec2', lx, 0.28, 0.85);
    push();
    translate(lx * SCALE, -0.75 * SCALE, 0.85 * SCALE);
    fill('#e6dfd3');
    sphere(0.26 * SCALE, 10, 10);
    pop();
  }
  drawBox(8.8, 0.65, 0.75, C.tkuRed, 0, 4.2, 0);
  drawBox(4.2, 0.75, 0.86, C.gold, 0, 4.35, 0);
  drawBox(3.8, 0.55, 0.9, '#1f2937', 0, 4.35, 0);
  drawBox(9.6, 0.26, 1.65, C.tkuRoofTile, 0, 4.72, 0);
  drawBox(6.2, 0.32, 1.35, C.tkuGreen, 0, 4.98, 0);
  drawBox(5.2, 0.2, 0.35, C.gold, 0, 5.2, 0);
  pop();
}

function drawEggRollSculpture(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawCyl(2.55, 0.2, '#cfc7b8', 0, 0.1, 0, 28);
  drawCyl(2.25, 0.28, '#e8e2d5', 0, 0.28, 0, 28);
  push();
  translate(0, -0.43 * SCALE, 0);
  rotateX(HALF_PI);
  fill('#7ec8e3');
  torus(1.85 * SCALE, 0.16 * SCALE, 12, 28);
  pop();
  drawCyl(1.55, 0.35, '#f2eee6', 0, 0.52, 0, 24);
  for (let i = 0; i < 4; i++) {
    push();
    rotateY(i * HALF_PI + 0.25);
    translate(0.68 * SCALE, -2.15 * SCALE, 0);
    rotateZ(-0.14);
    rotateY(0.35);
    fill(i % 2 === 0 ? C.eggWhite : '#efeae0');
    box(0.24 * SCALE, 3.3 * SCALE, 0.92 * SCALE);
    translate(-0.13 * SCALE, 0, 0);
    fill(C.gold);
    box(0.03 * SCALE, 3.0 * SCALE, 0.12 * SCALE);
    pop();
  }
  push();
  translate(0, -2.0 * SCALE, 0);
  rotateZ(-0.08);
  fill('#e5dfd3');
  cylinder(0.48 * SCALE, 3.1 * SCALE, 18, 1);
  pop();
  pop();
}

function drawLibrary(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(12.2, 0.24, 8.2, '#cfc6b6', 0, 0.12, 0.4);
  drawBox(5.2, 0.18, 1.4, '#e5dec9', 0, 0.28, 3.9);
  drawBox(4.4, 0.18, 0.9, '#f0eadc', 0, 0.42, 3.6);
  drawBox(11.2, 1.5, 6.8, C.tkuBrick, 0, 0.95, 0);
  drawBox(10.8, 3.9, 6.4, C.libWall, 0, 3.65, 0);
  for (const wx of [-4.9, 4.9]) {
    drawBox(1.1, 5.4, 6.7, C.tkuBrick, wx, 2.9, 0);
    drawBox(1.16, 3.6, 0.55, C.libGlass, wx, 3.1, -1.2);
    drawBox(1.16, 3.6, 0.55, C.libGlass, wx, 3.1, 1.2);
  }
  drawBox(8.4, 4.1, 0.22, C.libGlass, 0, 3.4, 3.22);
  for (const gx of [-3.2, -1.6, 0, 1.6, 3.2]) {
    drawBox(0.1, 4.1, 0.28, C.dark, gx, 3.4, 3.25);
  }
  for (const gy of [2.1, 3.4, 4.7]) {
    drawBox(8.4, 0.1, 0.28, C.dark, 0, gy, 3.25);
  }
  drawBox(3.8, 1.8, 1.2, C.tkuBrick, 0, 1.1, 3.4);
  drawBox(4.4, 0.24, 1.8, C.orange, 0, 2.15, 3.85);
  drawBox(4.4, 0.08, 1.8, C.gold, 0, 2.28, 3.85);
  drawBox(11.4, 0.35, 7.0, C.dark, 0, 5.75, 0);
  drawBox(11.0, 0.25, 6.6, C.tkuBrick, 0, 6.0, 0);
  drawCyl(1.65, 1.45, C.tkuRed, 0, 6.8, 0, 8);
  drawCyl(1.75, 0.18, C.gold, 0, 7.55, 0, 8);
  push();
  translate(0, -8.15 * SCALE, 0);
  rotateX(PI);
  fill(C.tkuBrick);
  cone(1.85 * SCALE, 1.1 * SCALE, 8, 1);
  pop();
  const libInt = interactables.find(i => i.type === 'library');
  drawCyl(1.05, 0.1, libInt && libInt.borrowed ? '#4caf50' : C.orange, 0, 0.28, 4.8, 24);
  pop();
}

function drawArtsBuilding(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(8.2, 0.24, 9.2, '#cfc6b6', 0, 0.12, 0);
  drawBox(7.6, 0.2, 8.6, '#e8e0d2', 0, 0.32, 0);
  drawBox(6.6, 4.2, 7.6, '#f4efe6', 0, 2.5, 0);
  for (const cz of [-3.2, -1.6, 0, 1.6, 3.2]) {
    drawCyl(0.16, 4.1, C.tkuRed, 3.55, 2.45, cz, 12);
  }
  drawBox(0.35, 0.45, 7.4, C.tkuRed, 3.55, 0.65, 0);
  for (const wz of [-2.2, 0, 2.2]) {
    drawBox(0.22, 1.25, 1.1, C.tkuRed, 3.32, 3.1, wz);
    drawBox(0.25, 1.05, 0.9, C.libGlass, 3.33, 3.1, wz);
    drawBox(0.22, 1.1, 1.1, C.tkuRed, 3.32, 1.5, wz);
    drawBox(0.25, 0.9, 0.9, C.libGlass, 3.33, 1.5, wz);
  }
  drawBox(8.2, 0.28, 9.2, C.tkuRoofTile, 0, 4.72, 0);
  drawBox(7.9, 0.16, 8.9, C.gold, 0, 4.55, 0);
  drawBox(5.6, 0.85, 6.6, C.tkuRed, 0, 5.25, 0);
  drawBox(7.2, 0.32, 8.2, C.tkuGreen, 0, 5.8, 0);
  drawBox(5.2, 0.35, 6.2, C.tkuRoofTile, 0, 6.1, 0);
  drawBox(0.32, 0.24, 5.8, C.gold, 0, 6.38, 0);
  pop();
}

function drawDeptBuilding(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(7.8, 0.24, 9.6, C.tileAccent, 0, 0.12, 0);
  drawBox(7.0, 4.4, 8.8, C.libWall, 0, 2.4, 0);
  drawBox(7.2, 0.45, 9.0, C.tkuBrick, 0, 0.65, 0);
  drawBox(7.2, 0.38, 9.0, C.tkuBrick, 0, 2.35, 0);
  drawBox(7.3, 0.42, 9.1, C.tkuRed, 0, 4.75, 0);
  drawBox(1.8, 0.24, 3.6, C.tkuRed, 3.9, 3.1, 0);
  drawCyl(0.14, 2.9, '#d6cbb9', 4.5, 1.55, -1.4, 10);
  drawCyl(0.14, 2.9, '#d6cbb9', 4.5, 1.55, 1.4, 10);
  drawBox(0.25, 2.4, 2.2, C.libGlass, 3.52, 1.4, 0);
  for (const wz of [-2.7, 2.7]) {
    drawBox(0.24, 1.15, 1.8, C.libGlass, 3.52, 3.4, wz);
    drawBox(0.28, 0.08, 1.9, C.dark, 3.52, 3.4, wz);
    drawBox(0.24, 1.15, 1.8, C.libGlass, 3.52, 1.5, wz);
    drawBox(0.28, 0.08, 1.9, C.dark, 3.52, 1.5, wz);
  }
  drawBox(3.4, 0.9, 4.2, '#e5dec9', -0.5, 5.35, 0);
  drawCyl(0.08, 1.6, C.gold, -0.5, 6.5, 0, 8);
  pop();
}

function drawSportsGround(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(13.8, 0.06, 17.8, C.track, 0, 0.04, 0);
  drawBox(12.6, 0.07, 0.12, '#ffffff', 0, 0.046, -8.0);
  drawBox(12.6, 0.07, 0.12, '#ffffff', 0, 0.046, 8.0);
  drawBox(0.12, 0.07, 16.0, '#ffffff', -6.3, 0.046, 0);
  drawBox(0.12, 0.07, 16.0, '#ffffff', 6.3, 0.046, 0);
  drawBox(11.4, 0.07, 0.1, '#ffffff', 0, 0.046, -7.2);
  drawBox(11.4, 0.07, 0.1, '#ffffff', 0, 0.046, 7.2);
  drawBox(0.1, 0.07, 14.4, '#ffffff', -5.7, 0.046, 0);
  drawBox(0.1, 0.07, 14.4, '#ffffff', 5.7, 0.046, 0);

  const grassCol = state.isNight ? C.grassNight : (isRaining() ? C.grassRain : C.grass);
  drawBox(9.8, 0.07, 13.6, grassCol, 0, 0.052, 0);
  drawBox(7.4, 0.08, 5.2, C.court, 0, 0.062, -3.5);
  drawBox(7.4, 0.09, 0.1, '#ffffff', 0, 0.068, -3.5);
  drawCyl(0.08, 2.2, C.dark, -3.8, 1.1, -3.5, 8);
  drawCyl(0.08, 2.2, C.dark, 3.8, 1.1, -3.5, 8);
  drawBox(7.5, 0.68, 0.05, '#ffffff', 0, 1.75, -3.5);

  drawBox(7.4, 0.08, 5.4, '#5279a8', 0, 0.062, 3.6);
  const hoopZ = 6.2;
  drawBox(0.65, 0.25, 0.85, C.tkuRed, 0, 0.15, hoopZ + 0.2);
  drawCyl(0.13, 3.2, C.dark, 0, 1.6, hoopZ, 10);
  drawBox(0.14, 0.14, 0.65, C.dark, 0, 2.85, hoopZ - 0.25);
  drawBox(1.65, 1.05, 0.08, '#ffffff', 0, 2.9, hoopZ - 0.55);
  drawBox(0.8, 0.48, 0.1, C.tkuRed, 0, 2.82, hoopZ - 0.57);

  push();
  translate(0, -2.55 * SCALE, (hoopZ - 0.92) * SCALE);
  rotateX(HALF_PI);
  fill(C.orange);
  torus(0.36 * SCALE, 0.045 * SCALE, 16, 8);
  pop();

  drawBox(1.1, 0.35, 11.0, '#d6cbb9', 7.4, 0.18, 0);
  drawBox(0.75, 0.7, 11.0, '#cfc3ae', 7.65, 0.35, 0);
  drawBox(0.4, 1.05, 11.0, C.tkuRed, 7.9, 0.52, 0);
  pop();
}

function drawPalaceLantern(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(1.45, 0.2, 1.45, C.tileAccent, 0, 0.1, 0);
  drawBox(1.25, 0.22, 1.25, C.eggWhite, 0, 0.28, 0);
  for (const px of [-0.42, 0.42]) {
    for (const pz of [-0.42, 0.42]) {
      drawCyl(0.08, 2.15, C.tkuRed, px, 1.35, pz, 10);
    }
  }
  push();
  translate(0, -2.75 * SCALE, 0);
  rotateX(PI);
  rotateY(QUARTER_PI);
  fill(C.tkuGreen);
  cone(1.38 * SCALE, 0.92 * SCALE, 4, 1);
  pop();

  push();
  translate(0, -1.85 * SCALE, 0);
  if (state.isNight) emissiveMaterial(255, 200, 75);
  fill('#fff3b0');
  box(0.42 * SCALE, 0.52 * SCALE, 0.42 * SCALE);
  pop();
  pop();
}

function drawStreetLamp(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawCyl(0.18, 0.26, C.dark, 0, 0.13, 0, 10);
  drawCyl(0.06, 2.9, C.dark, 0, 1.5, 0, 10);
  drawBox(0.78, 0.07, 0.07, C.dark, 0.36, 2.95, 0);
  drawBox(0.26, 0.12, 0.22, C.dark, 0.7, 2.98, 0);

  push();
  translate(0.7 * SCALE, -2.84 * SCALE, 0);
  if (state.isNight) {
    emissiveMaterial(255, 220, 95);
    fill('#fff8bd');
  } else {
    fill('#cfd6dc');
  }
  sphere(0.22 * SCALE, 12, 10);
  pop();
  pop();
}

function drawBench(b) {
  push();
  translate(b.x * SCALE, 0, b.z * SCALE);
  rotateY(b.rotY);
  drawBox(1.8, 0.12, 0.6, C.wood, 0, 0.48, 0);
  drawBox(1.8, 0.45, 0.1, C.wood, 0, 0.8, -0.25);
  for (const s of [-0.7, 0.7]) {
    drawBox(0.1, 0.48, 0.55, C.dark, s, 0.24, 0);
  }
  pop();
}

function drawTree(t) {
  push();
  translate(t.x * SCALE, 0, t.z * SCALE);
  scale(t.scale);
  drawCyl(0.26, 1.7, C.wood, 0, 0.85, 0, 10);
  const crowns = [
    { x: 0, y: 2.2, z: 0, r: 1.05, c: C.leaves[0] },
    { x: 0.6, y: 1.85, z: 0.35, r: 0.8, c: C.leaves[1] },
    { x: -0.55, y: 1.95, z: -0.3, r: 0.75, c: C.leaves[2] }
  ];
  crowns.forEach(cr => {
    push();
    translate(cr.x * SCALE, -cr.y * SCALE, cr.z * SCALE);
    fill(cr.c);
    sphere(cr.r * SCALE, 8, 6);
    pop();
  });
  pop();
}

function drawBush(bs) {
  push();
  translate(bs.x * SCALE, -bs.r * 0.65 * SCALE, bs.z * SCALE);
  fill('#6ba64e');
  sphere(bs.r * SCALE, 8, 6);
  pop();
}

function drawUmbrellaProp(x, y, z, col, heldAboveHead) {
  push();
  translate(x * SCALE, -y * SCALE, z * SCALE);
  if (!heldAboveHead) rotateZ(0.35);
  fill('#d8c7a8');
  cylinder(0.03 * SCALE, 0.95 * SCALE, 8, 1);
  push();
  translate(0, -0.38 * SCALE, 0);
  fill(col);
  cone(0.85 * SCALE, 0.35 * SCALE, 12, 1);
  pop();
  pop();
}

function drawBall(b) {
  push();
  translate(b.x * SCALE, -b.y * SCALE, b.z * SCALE);
  rotateX(b.rotX);
  rotateZ(b.rotZ);
  fill(b.color);
  sphere(b.r * SCALE, 14, 12);
  pop();
}

function drawPet(p) {
  push();
  const yBase = p.hasJetski ? -1.42 : (p.isSwimming ? -1.48 : 0);
  const bob = (p.isSwimming || p.hasJetski) ? sin(millis() * 0.01) * 0.05 : 0;
  translate(p.x * SCALE, -(yBase + bob) * SCALE, p.z * SCALE);
  rotateY(p.rotY);

  if (p.hasJetski) {
    drawBox(0.62, 0.24, 1.35, '#ff3b30', 0, 0.12, 0);
    drawBox(0.46, 0.16, 0.55, '#ffffff', 0, 0.26, 0.25);
    drawBox(0.54, 0.12, 0.12, C.dark, 0, 0.42, 0.22);
  }

  const petY = p.hasJetski ? 0.26 : 0;

  push();
  translate(0, -(0.24 + petY) * SCALE, 0);
  fill(p.color);
  sphere(0.22 * SCALE, 12, 10);
  pop();

  push();
  translate(0, -(0.44 + petY) * SCALE, 0.16 * SCALE);
  fill(p.color);
  sphere(0.19 * SCALE, 12, 10);

  push();
  translate(-0.11 * SCALE, -0.17 * SCALE, 0);
  fill(p.stripe);
  cone(0.07 * SCALE, 0.14 * SCALE, 6, 1);
  pop();

  push();
  translate(0.11 * SCALE, -0.17 * SCALE, 0);
  fill(p.stripe);
  cone(0.07 * SCALE, 0.14 * SCALE, 6, 1);
  pop();
  pop();

  push();
  translate(0, -(0.3 + petY) * SCALE, -0.22 * SCALE);
  rotateY(sin(millis() * 0.012) * 0.6);
  rotateX(-0.5);
  fill(p.stripe);
  cylinder(0.04 * SCALE, 0.34 * SCALE, 8, 1);
  pop();

  pop();
}

function drawCyclist(cy) {
  push();
  const floatOffset = cy.defeatedFloating ? 1.15 + sin(millis() * 0.006 + cy.floatIndex) * 0.18 : 0;
  translate(cy.x * SCALE, -floatOffset * SCALE, cy.z * SCALE);
  rotateY(cy.rotY);

  if (!cy.defeatedFloating) {
    for (const wz of [-0.45, 0.45]) {
      push();
      translate(0, -0.34 * SCALE, wz * SCALE);
      rotateY(HALF_PI);
      rotateZ(cy.wheelPhase);
      fill(C.dark);
      torus(0.34 * SCALE, 0.06 * SCALE, 14, 8);
      pop();
    }

    drawBox(0.12, 0.12, 0.95, cy.frameColor, 0, 0.52, 0);
    drawBox(0.1, 0.48, 0.1, cy.frameColor, 0, 0.72, 0.38);
    drawBox(0.55, 0.08, 0.08, C.dark, 0, 0.96, 0.38);

    push();
    translate(0, -0.92 * SCALE, 0.46 * SCALE);
    if (state.isNight) {
      emissiveMaterial(255, 235, 130);
      fill('#fff8bd');
    } else {
      fill('#e0e0e0');
    }
    sphere(0.08 * SCALE, 8, 8);
    pop();
  }

  const riderY = cy.defeatedFloating ? 0 : 0.62;
  drawBox(0.38, 0.45, 0.26, cy.shirt, 0, riderY + 0.35, 0);
  push();
  translate(0, -(riderY + 0.78) * SCALE, 0);
  fill('#ffdbac');
  sphere(0.24 * SCALE, 12, 10);
  translate(0, -0.06 * SCALE, -0.03 * SCALE);
  fill(cy.hair);
  sphere(0.25 * SCALE, 12, 10);
  pop();

  pop();
}

function drawChibi(ch, isSitting, isSwimming, isDrowned, yExtra = 0, isFloating = false) {
  push();
  let yBase = isSwimming ? -1.48 : (isSitting ? -0.15 : 0);
  if (isFloating) {
    yBase = 1.15 + sin(millis() * 0.006 + (ch.floatIndex || 0)) * 0.18;
  }
  translate(ch.x * SCALE, -(yBase + yExtra) * SCALE, ch.z * SCALE);
  rotateY(ch.rotY);

  if (isDrowned) {
    rotateX(HALF_PI);
  }

  const walkSwing = (!isSitting && !isSwimming && !isFloating) ? sin(ch.phase || 0) * 0.35 : 0;
  const bodyCol = (isSwimming && ch.swimsuit) ? ch.swimsuit : ch.shirt;

  if (!isSwimming) {
    push();
    translate(-0.11 * SCALE, -0.22 * SCALE, 0);
    if (isSitting) rotateX(-HALF_PI);
    else rotateX(walkSwing);
    fill(ch.pants);
    box(0.14 * SCALE, 0.42 * SCALE, 0.16 * SCALE);
    pop();

    push();
    translate(0.11 * SCALE, -0.22 * SCALE, 0);
    if (isSitting) rotateX(-HALF_PI);
    else rotateX(-walkSwing);
    fill(ch.pants);
    box(0.14 * SCALE, 0.42 * SCALE, 0.16 * SCALE);
    pop();
  }

  drawBox(0.42, 0.48, 0.28, bodyCol, 0, 0.62, 0);

  if (ch.bag && !isSwimming) {
    drawBox(0.32, 0.36, 0.16, ch.bag, 0, 0.64, -0.2);
  }

  const punchOffset = (ch.punchAnim && ch.punchAnim > 0) ? 0.35 : 0;
  push();
  translate(-0.28 * SCALE, -0.64 * SCALE, 0);
  rotateX(-walkSwing);
  fill(bodyCol);
  box(0.12 * SCALE, 0.38 * SCALE, 0.12 * SCALE);
  pop();

  push();
  translate(0.28 * SCALE, -0.64 * SCALE, punchOffset * SCALE);
  rotateX(punchOffset > 0 ? -HALF_PI : walkSwing);
  fill(bodyCol);
  box(0.12 * SCALE, 0.38 * SCALE, 0.12 * SCALE);
  pop();

  push();
  translate(0, -1.08 * SCALE, 0);
  fill('#ffdbac');
  sphere(0.28 * SCALE, 14, 12);

  push();
  translate(0, -0.06 * SCALE, -0.04 * SCALE);
  fill(ch.hair);
  sphere(0.29 * SCALE, 14, 12);
  pop();

  fill('#1f2937');
  push();
  translate(-0.09 * SCALE, 0.02 * SCALE, 0.25 * SCALE);
  sphere(0.03 * SCALE, 6, 6);
  pop();
  push();
  translate(0.09 * SCALE, 0.02 * SCALE, 0.25 * SCALE);
  sphere(0.03 * SCALE, 6, 6);
  pop();

  if (ch.glasses) {
    drawBox(0.24, 0.04, 0.04, '#222222', 0, -0.02, 0.27);
  }
  pop();

  if (ch.hasUmbrella && !isSwimming) {
    drawUmbrellaProp(0.28, 1.35, 0.1, ch.umbrellaColor, true);
  }

  pop();
}

// ==========================================
// 7. 2D HUD、聊天室摘要與對話框介面
// ==========================================
function drawHUD(basis) {
  hud.clear();

  LANDMARK_LABELS.forEach(lb => {
    const pos = projectToScreen(lb.x, lb.y, lb.z, basis);
    if (pos && pos.dist < 1750 && pos.x > -100 && pos.x < width + 100 && pos.y > -50 && pos.y < height + 50) {
      hud.push();
      hud.textAlign(CENTER, CENTER);
      hud.noStroke();
      hud.fill(20, 28, 38, 195);
      hud.rect(pos.x - 102, pos.y - 24, 204, 44, 12);
      hud.stroke(242, 194, 48, 220);
      hud.strokeWeight(1.5);
      hud.noFill();
      hud.rect(pos.x - 102, pos.y - 24, 204, 44, 12);

      hud.noStroke();
      hud.fill(255, 240, 150);
      hud.textSize(13);
      hud.textStyle(BOLD);
      hud.text(lb.name, pos.x, pos.y - 7);

      hud.fill(220, 230, 240);
      hud.textSize(10.5);
      hud.textStyle(NORMAL);
      hud.text(lb.sub, pos.x, pos.y + 10);
      hud.pop();
    }
  });

  drawNameTag(hud, player.x, player.isSwimming ? 0.3 : 1.7, player.z, `${myNickname}（你）`, player.chatTimer > 0 ? player.chatText : '', basis, true);

  Object.values(realPlayers).forEach(rp => {
    const isSwim = !isOnLand(rp.x, rp.z);
    drawNameTag(hud, rp.x, isSwim ? 0.3 : 1.7, rp.z, rp.name, rp.chatTimer > 0 ? rp.chatText : '', basis, false);
  });

  if (!gameStarted) return;

  const realCount = Object.keys(realPlayers).length + 1;
  const wLabel = getWeather() === 'sunny' ? '☀️ 晴朗' : (getWeather() === 'rain' ? '🌧️ 小雨' : '🌫️ 薄霧');
  const tLabel = state.isNight ? '🌙 夜晚' : '🌤️ 白天';
  const connText = mpConnected ? '全班伺服器已連線' : '等待 MP 連線';

  hud.push();
  hud.fill(20, 28, 38, 205);
  hud.noStroke();
  hud.rect(18, 18, 310, 116, 14);

  hud.fill('#f2c230');
  hud.textSize(15);
  hud.textStyle(BOLD);
  hud.text("🏫 淡江大學 3D 校園漫遊", 32, 42);

  hud.fill('#ffffff');
  hud.textSize(13);
  hud.textStyle(NORMAL);
  hud.text(`時間：${tLabel}（N）｜天氣：${wLabel}（V）`, 32, 66);

  hud.fill('#70e000');
  hud.text(`多人連線（${connText}）：目前 ${realCount} 人`, 32, 90);

  hud.fill('#cbd5e1');
  hud.textSize(11.5);
  hud.text("[Enter] 聊天｜[空白鍵] 互動｜[C] 對話框", 32, 114);
  hud.pop();

  hud.push();
  const chatBoxW = 310;
  const chatBoxH = 104;
  const chatBoxX = 18;
  const chatBoxY = height - chatBoxH - 126;
  hud.fill(20, 28, 38, 195);
  hud.noStroke();
  hud.rect(chatBoxX, chatBoxY, chatBoxW, chatBoxH, 12);

  hud.fill('#38bdf8');
  hud.textSize(12.5);
  hud.textStyle(BOLD);
  hud.text("💬 多人聊天室（按 Enter 發言）", chatBoxX + 14, chatBoxY + 18);

  const recentChats = chatMessages.slice(-3);
  hud.textSize(11.5);
  hud.textStyle(NORMAL);
  if (recentChats.length === 0) {
    hud.fill('#94a3b8');
    hud.text("尚無聊天訊息，按 [Enter] 跟大家打招呼吧！", chatBoxX + 14, chatBoxY + 42);
  } else {
    recentChats.forEach((m, i) => {
      hud.fill('#f1f5f9');
      const line = `${m.nickname}：${m.message}`;
      hud.text(line.slice(0, 24) + (line.length > 24 ? '…' : ''), chatBoxX + 14, chatBoxY + 40 + i * 19);
    });
  }
  hud.pop();

  hud.push();
  const qW = 290;
  const qX = width - qW - 18;
  const rankExtraH = leaderboardData.length > 0 ? Math.min(82, 24 + leaderboardData.slice(0, 3).length * 18) : 0;
  hud.fill(20, 28, 38, 205);
  hud.noStroke();
  hud.rect(qX, 18, qW, 188 + rankExtraH, 14);

  hud.fill('#ffd166');
  hud.textSize(15);
  hud.textStyle(BOLD);
  hud.text(`📋 校園五格任務 (${getCompletedQuestCount()}/5)`, qX + 16, 42);

  hud.textSize(12.5);
  quests.forEach((q, idx) => {
    const y = 68 + idx * 26;
    hud.fill(q.done ? '#70e000' : '#f8fafc');
    hud.textStyle(q.done ? BOLD : NORMAL);
    hud.text(`${q.done ? '✅' : '⬜'} ${q.title}`, qX + 16, y);
  });

  if (leaderboardData.length > 0) {
    const ryBase = 204;
    hud.fill('#4cc9f0');
    hud.textSize(12.5);
    hud.textStyle(BOLD);
    hud.text("🏆 即時排行榜", qX + 16, ryBase);

    hud.textSize(11.5);
    hud.textStyle(NORMAL);
    leaderboardData.slice(0, 3).forEach((item, idx) => {
      const nameStr = item.nickname || item.name || '玩家';
      const scoreStr = item.correctCount ?? item.correct ?? item.score ?? 0;
      const secText = typeof item.elapsedMs === 'number' ? ` (${(item.elapsedMs / 1000).toFixed(1)}s)` : '';
      hud.fill('#e2e8f0');
      hud.text(`${idx + 1}. ${nameStr} — ${scoreStr}/5 題${secText}`, qX + 16, ryBase + 19 + idx * 17);
    });
  }
  hud.pop();

  if (player.isSwimming && !player.isDrowned) {
    const remain = max(0, SWIM_DROWN_SECONDS - player.swimTimer);
    hud.push();
    hud.fill(200, 40, 40, 220);
    hud.rect(width / 2 - 150, 24, 300, 38, 12);
    hud.fill(255);
    hud.textAlign(CENTER, CENTER);
    hud.textSize(14);
    hud.textStyle(BOLD);
    hud.text(`🏊 游泳體力剩餘：${remain.toFixed(1)} 秒（按空白鍵上岸）`, width / 2, 43);
    hud.pop();
  }

  if (fightState.active && fightState.target) {
    hud.push();
    hud.fill(20, 20, 25, 225);
    hud.rect(width / 2 - 180, 72, 360, 66, 14);
    hud.fill('#ffd166');
    hud.textAlign(CENTER, TOP);
    hud.textSize(15);
    hud.textStyle(BOLD);
    hud.text(`🥊 自由搏擊：${fightState.target.name}（連點左鍵攻擊！）`, width / 2, 82);

    hud.fill(70);
    hud.rect(width / 2 - 150, 108, 300, 16, 8);
    hud.fill('#ff595e');
    hud.rect(width / 2 - 150, 108, 300 * (fightState.enemyHp / fightState.enemyMaxHp), 16, 8);
    hud.pop();
  }

  if (state.nearestInteractable && !fightState.active) {
    hud.push();
    hud.fill(232, 116, 59, 235);
    hud.rect(width / 2 - 205, height - 156, 410, 34, 999);
    hud.fill(255);
    hud.textAlign(CENTER, CENTER);
    hud.textSize(13.5);
    hud.textStyle(BOLD);
    hud.text(state.nearestInteractable.prompt, width / 2, height - 139);
    hud.pop();
  } else if (!player.isSwimming && isNearWaterEdge() && !fightState.active) {
    hud.push();
    hud.fill(30, 144, 255, 235);
    hud.rect(width / 2 - 175, height - 156, 350, 34, 999);
    hud.fill(255);
    hud.textAlign(CENTER, CENTER);
    hud.textSize(13.5);
    hud.textStyle(BOLD);
    hud.text("按 [空白鍵] 下水游泳體驗", width / 2, height - 139);
    hud.pop();
  }

  if (state.dialogBox && state.dialogBox.visible !== false) {
    const isHighlighted = (state.dialogBox.highlightTimer || 0) > 0;
    const boxW = min(720, width - 48);
    const boxH = 92;
    const boxX = (width - boxW) / 2;
    const boxY = height - boxH - 22;

    hud.push();
    hud.noStroke();
    hud.fill(0, 0, 0, 110);
    hud.rect(boxX + 4, boxY + 5, boxW, boxH, 16);

    hud.fill(252, 250, 246, 250);
    hud.stroke(isHighlighted ? '#e85d04' : '#c93b2b');
    hud.strokeWeight(isHighlighted ? 3.5 : 2.5);
    hud.rect(boxX, boxY, boxW, boxH, 16);

    hud.noStroke();
    hud.fill('#c93b2b');
    hud.rect(boxX, boxY, 10, boxH, 16, 0, 0, 16);

    hud.fill('#b8291d');
    hud.textAlign(LEFT, TOP);
    hud.textSize(15.5);
    hud.textStyle(BOLD);
    hud.text(state.dialogBox.title || '校園對話框', boxX + 22, boxY + 14);

    hud.fill('#64748b');
    hud.textAlign(RIGHT, TOP);
    hud.textSize(11.5);
    hud.textStyle(NORMAL);
    hud.text('[C] 收合/開啟對話框', boxX + boxW - 16, boxY + 16);

    hud.fill('#1e293b');
    hud.textAlign(LEFT, TOP);
    hud.textSize(13.5);
    hud.textStyle(NORMAL);
    hud.text(state.dialogBox.text || '', boxX + 22, boxY + 38, boxW - 40, boxH - 46);
    hud.pop();
  }
}

function drawNameTag(g, wx, wy, wz, name, chatText, basis, isSelf) {
  const pos = projectToScreen(wx, wy, wz, basis);
  if (!pos || pos.dist > 1500) return;

  g.push();
  g.textAlign(CENTER, CENTER);
  g.noStroke();

  if (chatText) {
    const tw = g.textWidth(chatText) + 24;
    g.fill(255, 255, 255, 240);
    g.rect(pos.x - tw / 2, pos.y - 46, tw, 24, 10);
    g.fill(30);
    g.textSize(12);
    g.text(chatText, pos.x, pos.y - 34);
  }

  const nw = g.textWidth(name) + 18;
  if (isSelf) {
    g.fill(201, 59, 43, 224);
  } else {
    g.fill(20, 28, 38, 210);
  }
  g.rect(pos.x - nw / 2, pos.y - 16, nw, 20, 999);
  g.fill(255);
  g.textSize(11.5);
  g.textStyle(BOLD);
  g.text(name, pos.x, pos.y - 6);
  g.pop();
}