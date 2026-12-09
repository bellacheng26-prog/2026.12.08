(() => {
  let socket = null;
  let roster = new Map();
  let lastPositions = [];
  const listeners = new Map();

  function dispatch(eventName, payload) {
    const handlers = listeners.get(eventName) || [];
    handlers.forEach((handler) => handler(payload));
  }

  function updateRoster(payload) {
    if (!Array.isArray(payload)) return;

    const nextRoster = new Map();
    payload.forEach((entry) => {
      if (Array.isArray(entry)) {
        const [id, socketId, nickname, avatarId] = entry;
        if (id !== undefined) {
          nextRoster.set(String(id), {
            id,
            socketId,
            nickname,
            avatarId: Number(avatarId) || 0
          });
        }
      } else if (entry && typeof entry === 'object') {
        const id = entry.id ?? entry.socketId ?? entry.playerId;
        if (id !== undefined) {
          nextRoster.set(String(id), {
            ...entry,
            nickname: entry.nickname || entry.name || '玩家',
            avatarId: Number(entry.avatarId ?? entry.avatar ?? entry.look) || 0
          });
        }
      }
    });

    roster = nextRoster;
    if (lastPositions.length > 0) {
      dispatch('players', normalizePlayers(lastPositions));
    }
  }

  function normalizePlayers(payload) {
    if (!Array.isArray(payload)) return payload;

    return payload.map((entry) => {
      if (!Array.isArray(entry)) return entry;

      const [id, x, z, rotY, avatarId] = entry;
      const profile = roster.get(String(id)) || {};
      return {
        id: profile.id ?? id,
        socketId: profile.socketId,
        nickname: profile.nickname || '玩家',
        avatarId: profile.avatarId ?? (Number(avatarId) || 0),
        x: Number(x) || 0,
        z: Number(z) || 0,
        rotY: Number(rotY) || 0,
        completedAll: Boolean(profile.completedAll)
      };
    });
  }

  function normalizeRank(payload) {
    if (!Array.isArray(payload)) return payload;

    return payload.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      return {
        ...entry,
        nickname: entry.nickname || entry.name || '玩家',
        avatarId: Number(entry.avatarId ?? entry.avatar ?? entry.look) || 0,
        correctCount: Number(entry.correctCount ?? entry.correct ?? entry.n) || 0,
        firstTryCorrectCount: Number(entry.firstTryCorrectCount ?? entry.firstTry) || 0,
        completedAll: entry.completedAll ?? Boolean(entry.done),
        elapsedMs: entry.elapsedMs ?? null
      };
    });
  }

  function normalizeChat(payload) {
    if (typeof payload === 'string') {
      payload = { text: payload };
    }
    if (!payload || typeof payload !== 'object') return payload;

    const message = String(payload.message ?? payload.text ?? payload.msg ?? '');
    const timestamp = payload.timestamp || payload.t || Date.now();
    const senderId = payload.senderId || payload.id || (payload.sys ? 'system' : '');
    return {
      ...payload,
      id: payload.id || `${senderId}_${timestamp}_${message}`,
      senderId,
      nickname: payload.nickname || payload.name || (payload.sys ? '系統' : '玩家'),
      message,
      timestamp
    };
  }

  const MP = {
    on(eventName, handler) {
      if (typeof handler !== 'function') {
        throw new TypeError('Multiplayer event handler must be a function');
      }

      const handlers = listeners.get(eventName) || [];
      handlers.push(handler);
      listeners.set(eventName, handlers);
    },

    connect(url, player) {
      if (typeof window.io !== 'function') {
        throw new Error('Socket.IO client is not loaded');
      }

      if (socket) {
        socket.disconnect();
      }

      roster = new Map();
      lastPositions = [];
      socket = window.io(url, { reconnection: true });

      socket.on('players', (payload) => dispatch('players', payload));
      socket.on('roster', updateRoster);
      socket.on('p', (payload) => {
        lastPositions = Array.isArray(payload) ? payload : [];
        dispatch('players', normalizePlayers(lastPositions));
      });
      socket.on('connect', () => {
        socket.emit('join', player || {});
      });
      socket.on('chat', (payload) => dispatch('chat', normalizeChat(payload)));
      socket.on('rank', (payload) => dispatch('rank', normalizeRank(payload)));
      socket.on('game_reset', (payload) => dispatch('game_reset', payload));

      socket.on('connect_error', (error) => {
        console.error('多人連線失敗：', error.message);
      });

      return socket;
    },

    move(payload) {
      if (socket) socket.emit('move', payload);
    },

    chat(message) {
      if (!socket) return;
      const payload = typeof message === 'string' ? { text: message, message } : message;
      socket.emit('chat', payload);
    },

    progress(payload) {
      if (socket) socket.emit('progress', payload);
    }
  };

  window.MP = MP;
})();
