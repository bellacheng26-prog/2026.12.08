const express = require('express'); // 引入 express 模組，用來建立 HTTP 伺服器與提供靜態網頁
const http = require('http'); // 引入 Node.js 內建 http 模組，讓 express 與 socket.io 共用同一個埠號
const { Server } = require('socket.io'); // 引入 socket.io 的 Server 類別，處理即時雙向連線
const path = require('path'); // 引入 Node.js 內建 path 模組，用來安全組合跨平台檔案路徑

const app = express(); // 建立 express 應用程式實例
const server = http.createServer(app); // 以 express 建立 HTTP 伺服器

const PORT = Number(process.env.PORT) || 3000; // 從環境變數取得 PORT，未設定時預設為 3000
const TEACHER_KEY = process.env.TEACHER_KEY || 'tku-teacher-2026'; // 從環境變數取得老師重設密碼 TEACHER_KEY，並提供預設測試密碼
const ALLOW_ORIGIN = process.env.ALLOW_ORIGIN || '*'; // 從環境變數取得允許跨網域的來源（如 GitHub Pages），預設為 '*'

const allowedOrigins = ALLOW_ORIGIN === '*' // 判斷 ALLOW_ORIGIN 是否為萬用字元 '*'
  ? '*' // 若為 '*' 則允許所有來源
  : ALLOW_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean); // 若有多個網址則依逗號切分並去除多餘空白

app.use((req, res, next) => { // 設定 HTTP 跨網域（CORS）中介軟體
  const reqOrigin = req.headers.origin; // 取得瀏覽器請求帶來的 Origin 標頭
  if (allowedOrigins === '*') { // 若允許所有來源
    res.setHeader('Access-Control-Allow-Origin', '*'); // 回應允許所有網域存取
  } else if (reqOrigin && allowedOrigins.includes(reqOrigin)) { // 若請求來源在允許名單內
    res.setHeader('Access-Control-Allow-Origin', reqOrigin); // 回應允許該來源網域存取
    res.setHeader('Vary', 'Origin'); // 標示回應會依 Origin 來源不同而改變
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); // 設定允許的 HTTP 方法
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); // 設定允許的請求標頭
  if (req.method === 'OPTIONS') { // 若為 CORS 預檢請求
    return res.sendStatus(204); // 直接回傳 204 無內容狀態碼
  }
  next(); // 繼續交由下一個中介軟體或路由處理
});

app.use('/libraries', express.static(path.join(__dirname, 'libraries'))); // 提供存放於專案根目錄的 p5.js 函式庫
app.use(express.static(path.join(__dirname, 'public'))); // 將 public 資料夾設為靜態網頁目錄並對外提供檔案

const io = new Server(server, { // 建立 Socket.io 伺服器實例
  cors: { // 設定 Socket.io 的跨網域連線規則
    origin: allowedOrigins, // 套用上面解析出的允許來源網址
    methods: ['GET', 'POST'] // 允許的連線請求方法
  }
});

let gameStartTime = Date.now(); // 記錄本局遊戲開始時的伺服器時間戳記（毫秒）
let finishCounter = 0; // 記錄六題全對的完成順序編號（1、2、3...）
const players = new Map(); // 用記憶體 Map 儲存所有線上玩家狀態（key 為 socket.id）
const chatHistory = []; // 用記憶體陣列暫存近期聊天訊息
const MAX_CHAT_HISTORY = 30; // 聊天紀錄上限設為 30 則，避免記憶體無限成長

const WORLD_MIN_X = -60; // 允許的玩家 X 座標最小值
const WORLD_MAX_X = 60; // 允許的玩家 X 座標最大值
const WORLD_MIN_Z = -60; // 允許的玩家 Z 座標最小值
const WORLD_MAX_Z = 60; // 允許的玩家 Z 座標最大值
const MAX_AVATAR_ID = 20; // 允許的角色編號最大值
const TOTAL_QUESTIONS = 6; // 遊戲總題數固定為 6 題

function clampNumber(value, min, max, fallback) { // 檢查數值是否為合法數字並限制在 [min, max] 範圍內
  const num = Number(value); // 將傳入值轉為數字型別
  if (!Number.isFinite(num)) return fallback; // 若非有限數字則回傳預設值 fallback
  return Math.min(max, Math.max(min, num)); // 夾在最小值與最大值之間後回傳
}

function sanitizeNickname(rawName) { // 清理暱稱並限制最多 12 個字元
  if (typeof rawName !== 'string') return '玩家'; // 若非字串則回傳預設暱稱「玩家」
  const cleaned = rawName.trim().replace(/\s+/g, ' '); // 去除前後空白並將連續空白縮減為一格
  const limited = Array.from(cleaned).slice(0, 12).join(''); // 依字元拆分後最多取前 12 個字
  return limited.length > 0 ? limited : '玩家'; // 若為空字串則回傳「玩家」
}

function sanitizeChatText(rawText) { // 清理聊天室訊息並限制長度
  if (typeof rawText !== 'string') return ''; // 若非字串則回傳空字串
  const cleaned = rawText.trim().replace(/\s+/g, ' '); // 去除前後空白並合併多餘空白
  if (!cleaned) return ''; // 若無實質文字則回傳空字串
  return Array.from(cleaned).slice(0, 120).join(''); // 聊天訊息最多保留 120 個字元
}

function buildLeaderboard() { // 依記憶體中玩家資料產生排序後的排行榜
  const list = Array.from(players.values()).map((p) => ({ // 整理每位玩家在排行榜顯示的欄位
    id: p.id, // 玩家 Socket ID
    nickname: p.nickname, // 玩家暱稱
    avatarId: p.avatarId, // 角色編號
    correctCount: p.correctCount, // 答對題數
    firstTryCorrectCount: p.firstTryCorrectCount, // 第一次就答對題數
    completedAll: p.completedAll, // 是否六題全對
    finishOrder: p.finishOrder, // 六題全對完成順序（未完成為 null）
    elapsedMs: p.elapsedMs // 開局到六題全對的伺服器耗時（毫秒，未完成為 null）
  }));

  list.sort((a, b) => { // 排序規則：六題全對優先，其次依完成順序、答對題數、第一次答對題數
    if (a.completedAll && b.completedAll) { // 若兩位玩家都六題全對
      return (a.finishOrder ?? Infinity) - (b.finishOrder ?? Infinity); // 完成順序較早者排前面
    }
    if (a.completedAll !== b.completedAll) { // 若只有其中一位六題全對
      return a.completedAll ? -1 : 1; // 六題全對者排前面
    }
    if (b.correctCount !== a.correctCount) { // 若皆未六題全對，先比答對題數
      return b.correctCount - a.correctCount; // 答對較多者排前面
    }
    if (b.firstTryCorrectCount !== a.firstTryCorrectCount) { // 答對題數相同時比第一次就答對題數
      return b.firstTryCorrectCount - a.firstTryCorrectCount; // 第一次答對較多者排前面
    }
    return a.nickname.localeCompare(b.nickname, 'zh-Hant'); // 最後依繁體中文暱稱排序
  });

  return list; // 回傳排序完成的排行榜陣列
}

function broadcastRank() { // 廣播最新排行榜給所有連線中的玩家
  io.emit('rank', buildLeaderboard()); // 發送 rank 事件與排行榜資料
}

io.on('connection', (socket) => { // 監聽新的玩家 Socket 連線
  socket.emit('chat_history', chatHistory); // 將近期聊天紀錄傳給剛連上的玩家
  socket.emit('rank', buildLeaderboard()); // 將目前排行榜傳給剛連上的玩家

  socket.on('join', (payload = {}) => { // 監聽玩家加入事件 join（暱稱、角色編號）
    const nickname = sanitizeNickname(payload.nickname ?? payload.name); // 驗證暱稱並限制最多 12 字
    const avatarId = Math.round(clampNumber(payload.avatarId ?? payload.avatar, 0, MAX_AVATAR_ID, 0)); // 驗證角色編號範圍
    const spawnX = clampNumber(payload.x, WORLD_MIN_X, WORLD_MAX_X, 0); // 驗證初始 X 座標範圍
    const spawnZ = clampNumber(payload.z, WORLD_MIN_Z, WORLD_MAX_Z, 14.5); // 驗證初始 Z 座標範圍
    const spawnRotY = clampNumber(payload.rotY ?? payload.dir, -Math.PI * 2, Math.PI * 2, 0); // 驗證初始面向角度範圍

    const existing = players.get(socket.id); // 查詢此連線是否已有既有玩家紀錄
    const playerData = { // 建立或更新玩家資料物件
      id: socket.id, // Socket 連線 ID
      nickname, // 清理後的暱稱
      avatarId, // 驗證後的角色編號
      x: existing ? existing.x : spawnX, // 目前 X 座標
      z: existing ? existing.z : spawnZ, // 目前 Z 座標
      rotY: existing ? existing.rotY : spawnRotY, // 目前面向角度
      correctCount: existing ? existing.correctCount : 0, // 答對題數（0~6）
      firstTryCorrectCount: existing ? existing.firstTryCorrectCount : 0, // 第一次就答對題數（0~6）
      completedAll: existing ? existing.completedAll : false, // 是否已完成六題全對
      finishOrder: existing ? existing.finishOrder : null, // 完成順序
      elapsedMs: existing ? existing.elapsedMs : null // 完成用時（毫秒）
    };

    players.set(socket.id, playerData); // 將玩家資料存入記憶體 Map
    broadcastRank(); // 排行榜有變化時廣播 rank
  });

  socket.on('move', (payload = {}) => { // 監聽玩家移動事件 move（x、z、面向）
    const playerData = players.get(socket.id); // 取得該玩家的資料
    if (!playerData) return; // 若尚未加入則忽略

    const rawRot = payload.rotY !== undefined ? payload.rotY : payload.dir; // 支援 rotY 或 dir 欄位
    playerData.x = clampNumber(payload.x, WORLD_MIN_X, WORLD_MAX_X, playerData.x); // 檢查並限制 X 座標範圍
    playerData.z = clampNumber(payload.z, WORLD_MIN_Z, WORLD_MAX_Z, playerData.z); // 檢查並限制 Z 座標範圍
    playerData.rotY = clampNumber(rawRot, -Math.PI * 2, Math.PI * 2, playerData.rotY); // 檢查並限制面向角度範圍
  });

  socket.on('progress', (payload = {}) => { // 監聽玩家答題進度事件 progress
    const playerData = players.get(socket.id); // 取得該玩家的資料
    if (!playerData) return; // 若尚未加入則忽略

    const rawCorrect = payload.correctCount ?? payload.correct; // 取得答對題數輸入
    const rawFirstTry = payload.firstTryCorrectCount ?? payload.firstTryCorrect; // 取得第一次就答對題數輸入

    const correctCount = Math.round(clampNumber(rawCorrect, 0, TOTAL_QUESTIONS, playerData.correctCount)); // 限制答對題數在 0~6
    const firstTryCorrectCount = Math.round(clampNumber(rawFirstTry, 0, correctCount, playerData.firstTryCorrectCount)); // 限制第一次答對題數在 0~correctCount

    const prevCorrect = playerData.correctCount; // 記錄更新前答對題數
    const prevFirstTry = playerData.firstTryCorrectCount; // 記錄更新前第一次就答對題數
    const prevCompleted = playerData.completedAll; // 記錄更新前是否六題全對

    playerData.correctCount = correctCount; // 更新答對題數
    playerData.firstTryCorrectCount = firstTryCorrectCount; // 更新第一次就答對題數

    if (correctCount === TOTAL_QUESTIONS && !playerData.completedAll) { // 首次達成六題全對時
      const now = Date.now(); // 取得伺服器目前時間
      finishCounter += 1; // 遞增完成順序計數
      playerData.completedAll = true; // 標記六題全對
      playerData.finishOrder = finishCounter; // 記錄完成順序
      playerData.elapsedMs = Math.max(0, now - gameStartTime); // 用伺服器時間計算耗時（毫秒）
    }

    const hasRankChange = ( // 檢查排行榜相關欄位是否有變動
      prevCorrect !== playerData.correctCount ||
      prevFirstTry !== playerData.firstTryCorrectCount ||
      prevCompleted !== playerData.completedAll
    );

    if (hasRankChange) { // 若排行榜有變化
      broadcastRank(); // 廣播最新排行榜 rank
    }
  });

  socket.on('chat', (payload = {}) => { // 監聽聊天室訊息事件 chat
    const sender = players.get(socket.id); // 取得發送訊息的玩家資料
    const nickname = sender ? sender.nickname : sanitizeNickname(payload.nickname ?? payload.name); // 決定顯示暱稱
    const message = sanitizeChatText(payload.text ?? payload.message ?? payload.msg); // 清理並限制訊息長度
    if (!message) return; // 若訊息為空則不處理

    const chatItem = { // 建立聊天訊息物件
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, // 產生唯一訊息識別碼
      senderId: socket.id, // 發送者 Socket ID
      nickname, // 發送者暱稱
      message, // 訊息內容
      timestamp: Date.now() // 伺服器時間戳記
    };

    chatHistory.push(chatItem); // 存入聊天紀錄陣列
    if (chatHistory.length > MAX_CHAT_HISTORY) { // 若超過保留上限
      chatHistory.shift(); // 移除最舊的一筆訊息
    }

    io.emit('chat', chatItem); // 廣播聊天訊息給所有連線玩家
  });

  socket.on('reset', (payload = {}) => { // 監聽老師重設事件 reset
    const providedKey = typeof payload === 'string' // 支援直接傳密碼字串或物件欄位
      ? payload
      : (payload.key ?? payload.password ?? payload.teacherKey);

    if (typeof providedKey !== 'string' || providedKey !== TEACHER_KEY) { // 比對是否符合環境變數 TEACHER_KEY
      socket.emit('reset_result', { ok: false, message: '老師密碼錯誤，無法重設' }); // 密碼錯誤時回傳失敗訊息
      return; // 結束重設處理
    }

    gameStartTime = Date.now(); // 重設本局開局時間為伺服器現在時間
    finishCounter = 0; // 重設完成順序計數器為 0

    for (const p of players.values()) { // 清空所有在線玩家的作答進度與完賽紀錄
      p.correctCount = 0; // 答對題數歸零
      p.firstTryCorrectCount = 0; // 第一次就答對題數歸零
      p.completedAll = false; // 重設六題全對狀態
      p.finishOrder = null; // 清除完成順序
      p.elapsedMs = null; // 清除完成用時
    }

    io.emit('game_reset', { gameStartTime }); // 通知所有玩家開新一局
    broadcastRank(); // 排行榜變化後廣播 rank
    socket.emit('reset_result', { ok: true, message: '已清空成績並開啟新一局' }); // 回傳重設成功訊息
  });

  socket.on('disconnect', () => { // 監聽玩家斷線離開
    if (players.has(socket.id)) { // 若該玩家存在於記憶體中
      players.delete(socket.id); // 移除該玩家資料
      broadcastRank(); // 排行榜人數變化後廣播 rank
    }
  });
});

setInterval(() => { // 每 0.1 秒（100 毫秒）執行一次位置廣播
  if (players.size === 0) return; // 無線上玩家時不廣播

  const snapshot = Array.from(players.values()).map((p) => ({ // 彙整所有玩家目前位置與狀態
    id: p.id, // 玩家 Socket ID
    nickname: p.nickname, // 玩家暱稱
    avatarId: p.avatarId, // 角色編號
    x: p.x, // X 座標
    z: p.z, // Z 座標
    rotY: p.rotY, // 面向角度
    completedAll: p.completedAll // 是否已完成六題全對
  }));

  io.emit('players', snapshot); // 將所有玩家位置送給大家
}, 100);

server.listen(PORT, () => { // 啟動 HTTP 與 Socket.io 伺服器
  console.log(`多人遊戲伺服器已啟動：http://localhost:${PORT}`); // 輸出伺服器啟動提示
});