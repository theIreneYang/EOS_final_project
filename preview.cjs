// Local UI preview: node preview.cjs (no ASR model or Raspberry Pi required).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const port = Number(process.env.EOS_PREVIEW_PORT || 8765);
const started = Date.now();
const phrases = [
  ['A', '嗨，歡迎來到 Huh? 雙人語音字幕。'],
  ['B', 'Hello! We can see both users’ subtitles here.'],
  ['A', '試著調整上方的字級，或切換深色與淺色模式。'],
  ['B', 'You can also switch between side-by-side and stacked layouts.'],
  ['A', '往上捲動可以查看之前說過的內容，每一段都有時間戳。'],
  ['B', 'The newest subtitle stays highlighted, like lyrics in a music player.'],
  ['A', '這裡使用模擬字幕，讓我們先一起調整畫面。'],
  ['B', 'What would you like to add next?'],
  ['A', '現在可以選擇貓、狗、兔子、小熊，或植物頭像。'],
  ['B', 'Click a name to edit the profile, then confirm your changes.'],
  ['A', '把滑鼠移到以前的訊息，也能選擇喜歡的表情。'],
  ['B', 'Try adding a heart and a thumbs-up to the same message.'],
  ['A', '網頁可以往下捲動，兩個字幕欄也能分別查看歷史。'],
  ['B', 'Display settings now live in the top-right corner.'],
  ['A', '這是本機預覽，我們可以慢慢調整到喜歡的樣子。'],
  ['B', 'Ready when you are. Let’s keep the conversation going.']
];
const results = phrases.map(([client_id, text], i) => ({
  ok: true, client_id, text, sequence: i + 1, request_id: `preview-${i + 1}`,
  finished_at: new Date(started - (phrases.length - i) * 12000).toISOString(),
  asr_seconds: 0.42, queue_wait_seconds: 0
}));
const latest = Object.fromEntries(['A', 'B'].map(id => [id, results.filter(r => r.client_id === id).at(-1)]));
let names = {A: 'User A', B: 'User B'};
let avatars = {A: 'cat', B: 'dog'};
let colors = {A: 'sage', B: 'lavender'};
const avatarKeys = ['cat', 'dog', 'rabbit', 'bear', 'sprout', 'flower'];
const reactions = [];
let reactionId = 0;
const server = http.createServer((req, res) => {
  const route = new URL(req.url, 'http://localhost').pathname;
  res.setHeader('Cache-Control', 'no-store');
  if (route === '/api/interaction' && req.method === 'POST') {
    let body = '', bytes = 0;
    req.on('data', chunk => { bytes += chunk.length; if (bytes <= 2048) body += chunk; });
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      try {
        if (bytes > 2048) throw Error('資料過大');
        const data = JSON.parse(body);
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('無效資料');
        const checkedName = (value, id) => {
          if (typeof value !== 'string' || [...value].length > 20 || /[\x00-\x1f]/.test(value)) throw Error('名稱最多 20 個字，不能包含控制字元');
          return value.trim() || 'User ' + id;
        };
        const checkedColor = value => {
          if (typeof value !== 'string' || (!['sage','lavender','blue','rose','peach','sand','slate'].includes(value) && !/^#[0-9a-f]{6}$/i.test(value))) throw Error('請選擇有效的訊息框顏色');
          return value;
        };
        if (data.kind === 'profile') {
          if (!['A', 'B'].includes(data.client_id) || !avatarKeys.includes(data.avatar)) throw Error('無效的使用者或頭像');
          const name = checkedName(data.name, data.client_id);
          const color = checkedColor(data.color === undefined ? colors[data.client_id] : data.color);
          names[data.client_id] = name; avatars[data.client_id] = data.avatar;
          colors[data.client_id] = color;
          res.end(JSON.stringify({ok: true, names, avatars, colors})); return;
        }
        if (data.kind === 'setup') {
          if (!data.names || !data.avatars || Object.keys(data.names).sort().join() !== 'A,B' || Object.keys(data.avatars).sort().join() !== 'A,B') throw Error('請提供 A、B 的名稱與頭像');
          const checked = Object.fromEntries(['A', 'B'].map(id => [id, checkedName(data.names[id], id)]));
          if (['A', 'B'].some(id => !avatarKeys.includes(data.avatars[id]))) throw Error('請選擇內建頭像');
          const proposedColors = data.colors === undefined ? colors : data.colors;
          if (!proposedColors || Object.keys(proposedColors).sort().join() !== 'A,B') throw Error('請提供 A、B 的訊息框顏色');
          const checkedColors = Object.fromEntries(['A','B'].map(id => [id, checkedColor(proposedColors[id])]));
          names = checked; avatars = {...data.avatars};
          colors = checkedColors;
          res.end(JSON.stringify({ok: true, names, avatars, colors})); return;
        }
        if (data.kind === 'names') {
          if (!data.names || Object.keys(data.names).sort().join() !== 'A,B' ||
            ['A', 'B'].some(id => typeof data.names[id] !== 'string' || [...data.names[id]].length > 20 || /[\x00-\x1f]/.test(data.names[id]))) throw Error('名稱最多 20 個字，不能包含控制字元');
          names = Object.fromEntries(['A', 'B'].map(id => [id, data.names[id].trim() || 'User ' + id]));
          res.end(JSON.stringify({ok: true, names})); return;
        }
        if (data.kind === 'reaction') {
          if (!['A', 'B'].includes(data.sender) || !['👍', '❤️', '😂', '🤔', '👏'].includes(data.emoji)) throw Error('無效的回饋');
          const target = data.sender === 'A' ? 'B' : 'A';
          if (!results.some(r => r.client_id === target && r.request_id === data.request_id)) throw Error('找不到對方字幕');
          const selected = data.selected === undefined ? true : data.selected;
          if (typeof selected !== 'boolean') throw Error('無效的回饋狀態');
          const existing = reactions.findIndex(r => r.sender === data.sender && r.request_id === data.request_id && r.emoji === data.emoji);
          if (existing >= 0 || !selected) {
            if (existing >= 0 && !selected) reactions.splice(existing, 1);
            res.end(JSON.stringify({ok: true, reactions})); return;
          }
          const reaction = {id: String(++reactionId), sender: data.sender, target, emoji: data.emoji, request_id: data.request_id, created_at: new Date().toISOString()};
          reactions.push(reaction);
          res.end(JSON.stringify({ok: true, reaction, reactions})); return;
        }
        throw Error('無效的互動操作');
      } catch (error) { res.statusCode = 400; res.end(JSON.stringify({ok: false, error: error.message})); }
    });
    return;
  }
  if (route === '/api/state') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({session_id: `preview-${started}`, results, latest, subtitles: latest, names, avatars, colors, reactions,
      waiting: [], active: null, inputs: {A: {recording: true}, B: {recording: false}}}));
    return;
  }
  const file = route === '/audiowave.gif' ? 'audiowave.gif' :
    route === '/huh-mascot.png' ? 'huh-mascot.png' :
    ['/', '/display', '/display/'].includes(route) ? 'subtitles.html' : null;
  if (!file) { res.writeHead(404); res.end(); return; }
  try {
    let body = fs.readFileSync(path.join(__dirname, file));
    if (file.endsWith('.html')) {
      body = Buffer.from(body.toString('utf8').replace('● 已連線 · 自動更新', '● 本機預覽 · 模擬字幕')
        .replace('<div class="help">', '<div class="help">本機預覽：字幕與收音狀態皆為模擬資料。'));
    }
    res.setHeader('Content-Type', file.endsWith('.png') ? 'image/png' : file.endsWith('.gif') ? 'image/gif' : 'text/html; charset=utf-8');
    res.end(body);
  } catch (error) {
    res.writeHead(500); res.end('Unable to read preview files');
    console.error(error.message);
  }
});
server.listen(port, '127.0.0.1', () => console.log(`Huh? preview: http://127.0.0.1:${port}/display`));
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
