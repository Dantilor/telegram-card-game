const http = require('node:http');
const { randomBytes, randomInt, randomUUID } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
require('./public/config');

const rules = globalThis.Snowflake;
const rooms = new Map();
const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/config.js': ['config.js', 'text/javascript; charset=utf-8'],
  '/preview.js': ['preview.js', 'text/javascript; charset=utf-8'],
  '/telegram.html': ['telegram.html', 'text/html; charset=utf-8'],
  '/telegram.js': ['telegram.js', 'text/javascript; charset=utf-8'],
  '/winter-portraits.webp': ['winter-portraits.webp', 'image/webp'],
  '/winter.webp': ['winter.webp', 'image/webp'],
};

function requireRule(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}

function roomCode() {
  let code;
  do { code = randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(code));
  return code;
}

function view(room, player) {
  return {
    code: room.code,
    stage: room.stage,
    round: room.round,
    deadline: room.deadline,
    players: room.players.map(({ id, name, avatar, balance }) => ({
      id, name, avatar, out: balance === 0,
    })),
    me: player.id,
    host: room.host === player.id,
    balance: player.balance,
    change: player.change,
    submitted: room.moves.has(player.id),
    winners: room.winners,
  };
}

function resolveRound(room) {
  const opening = new Map(room.players.map(player => [player.id, player.balance]));
  const remaining = new Map(opening);
  const changes = new Map(room.players.map(player => [player.id, 0]));
  const fighters = [...room.moves].filter(([, move]) => move.action === 'attack');
  // Randomize priority only when attacks compete for the same remaining reserve.
  while (fighters.length) {
    const [[attacker, { target }]] = fighters.splice(randomInt(fighters.length), 1);
    if (!remaining.has(target) || room.moves.get(target)?.action === 'defend') continue;
    const stolen = Math.min(remaining.get(target), randomInt(1, 4));
    remaining.set(target, remaining.get(target) - stolen);
    changes.set(target, changes.get(target) - stolen);
    changes.set(attacker, changes.get(attacker) + stolen);
  }
  for (const player of room.players) {
    const openingBalance = opening.get(player.id);
    const survived = remaining.get(player.id) > 0;
    player.balance = survived
      ? openingBalance + changes.get(player.id) + Number(room.moves.get(player.id)?.action === 'save')
      : 0;
    player.change = player.balance - openingBalance;
  }
  const active = room.players.filter(player => player.balance > 0);
  if (active.length <= 1 || room.round >= rules.maxRounds) {
    const best = Math.max(0, ...active.map(player => player.balance));
    room.winners = active.filter(player => player.balance === best).map(player => player.id);
    room.stage = 'finished';
  } else {
    room.stage = 'results';
  }
  room.deadline = null;
}

function leaveRoom(room, player) {
  if (room.stage === 'finished') {
    player.token = null;
    if (room.players.every(item => !item.token)) rooms.delete(room.code);
    return;
  }
  room.players = room.players.filter(item => item.id !== player.id);
  room.moves.delete(player.id);
  if (!room.players.length) {
    rooms.delete(room.code);
    return;
  }
  if (room.host === player.id) room.host = room.players[0].id;
  if (room.stage === 'lobby') return;
  const active = room.players.filter(item => item.balance > 0);
  if (active.length <= 1) {
    room.stage = 'finished';
    room.deadline = null;
    room.winners = active.map(item => item.id);
  } else if (room.stage === 'round' && room.moves.size === active.length) {
    resolveRound(room);
  }
}

function tick(room) {
  if (room.stage === 'round' && Date.now() >= room.deadline) resolveRound(room);
}

function nextRound(room) {
  room.round += 1;
  room.moves.clear();
  room.stage = 'round';
  room.deadline = Date.now() + rules.turnSeconds * 1000;
}

async function body(req) {
  let input = '';
  for await (const chunk of req) {
    input += chunk;
    requireRule(input.length < 8192, 'Запрос слишком большой.', 413);
  }
  try {
    const data = JSON.parse(input);
    requireRule(data && typeof data === 'object', 'Некорректный запрос.');
    return data;
  } catch {
    throw Object.assign(new Error('Некорректный запрос.'), { status: 400 });
  }
}

function profile(data) {
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  requireRule(name.length >= 1 && name.length <= 18, 'Имя должно содержать от 1 до 18 символов.');
  requireRule(rules.avatars.includes(data.avatar), 'Выбери аватар.');
  return { name, avatar: data.avatar };
}

function api(op, data) {
  if (op === 'create' || op === 'join') {
    const details = profile(data);
    let room = rooms.get(data.code);
    const player = { ...details, id: randomUUID(), token: randomUUID(), balance: rules.startingBalance, change: 0 };
    if (op === 'create') {
      room = { code: roomCode(), players: [], moves: new Map(), stage: 'lobby', round: 0, host: player.id, touched: Date.now() };
      rooms.set(room.code, room);
    }
    requireRule(room, 'Комната не найдена.', 404);
    requireRule(room.stage === 'lobby', 'Игра уже началась.', 409);
    requireRule(room.players.length < rules.maxPlayers, 'Комната заполнена.', 409);
    room.players.push(player);
    return { token: player.token, view: view(room, player) };
  }

  const room = rooms.get(data.code);
  const player = room?.players.find(item => item.token === data.token);
  requireRule(typeof data.token === 'string' && player, 'Комната или игрок не найдены.', 404);
  room.touched = Date.now();
  tick(room);
  if (op === 'leave') {
    leaveRoom(room, player);
    return { left: true };
  }
  if (op === 'profile') {
    requireRule(room.stage === 'lobby', 'Аватар можно менять в лобби.', 409);
    Object.assign(player, profile(data));
  } else if (op === 'start') {
    requireRule(player.id === room.host && room.stage === 'lobby', 'Начать игру может ведущий.', 409);
    requireRule(room.players.length >= rules.minPlayers, `Для старта нужно минимум ${rules.minPlayers} игрока.`, 409);
    nextRound(room);
  } else if (op === 'next') {
    requireRule(player.id === room.host && room.stage === 'results', 'Следующий раунд запускает ведущий.', 409);
    nextRound(room);
  } else if (op === 'move') {
    requireRule(room.stage === 'round' && player.balance > 0 && !room.moves.has(player.id), 'Ход недоступен.', 409);
    requireRule(['attack', 'defend', 'save'].includes(data.action), 'Неизвестный ход.');
    if (data.action === 'attack') {
      requireRule(room.players.some(item => item.id === data.target && item.id !== player.id && item.balance > 0), 'Выбери соперника.');
    }
    room.moves.set(player.id, { action: data.action, target: data.target });
    if (room.moves.size === room.players.filter(item => item.balance > 0).length) resolveRound(room);
  } else {
    requireRule(op === 'state', 'Неизвестное действие.', 404);
  }
  return view(room, player);
}

setInterval(() => {
  for (const [code, room] of rooms) {
    if (Date.now() - room.touched > 6 * 60 * 60 * 1000) rooms.delete(code);
    else tick(room);
  }
}, 1000).unref();

http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if (req.method === 'POST' && path.startsWith('/api/')) {
      const result = api(path.slice(5), await body(req));
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
    } else {
      const file = files[path];
      requireRule(req.method === 'GET' && file, 'Страница не найдена.', 404);
      const content = await readFile(join(__dirname, 'public', file[0]));
      res.writeHead(200, { 'Content-Type': file[1] });
      res.end(content);
    }
  } catch (error) {
    res.writeHead(error.status || 500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: error.status ? error.message : 'Ошибка сервера.' }));
  }
}).listen(Number(process.env.PORT || 3000), '0.0.0.0', () => {
  console.log('Последняя снежинка · http://localhost:' + (process.env.PORT || 3000));
});
