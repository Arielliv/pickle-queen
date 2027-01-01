import {nickname, isGuest, score} from './scoring.js';

const endpoint = ['localhost','127.0.0.1'].includes(location.hostname)
  ? 'http://127.0.0.1:8789/scores'
  : 'https://pickle-queen-rankings.ariel7342.workers.dev/scores';
const form = $('#scoreForm');
const input = $('#nickname');
const save = $('#saveScore');
const note = $('#saveNote');
const board = $('#board');
const boardNote = $('#boardNote');
const list = $('#leaders');
const format = points => points.toLocaleString('en-US');
const hint = 'הכינוי והניקוד יוצגו לכולם. השמירה לבחירתך.';
let round, requestId = 0;

$('#results').addEventListener('roundend', ({detail}) => {
  round = detail;
  const {served, bonus} = round;
  $('#outcome').textContent = served ? 'כל הכבוד!' : 'נגמרו הלבבות';
  const total = format(score(round));
  $('#score').textContent = total;
  $('#score').style.fontSize = Math.min(1.85,9.3/total.length)+'em';
  $('#ordersScore').textContent = format(served);
  $('#speedScore').textContent = '+'+format(bonus);
  $('#baseScore').textContent = format(served*1000);
  form.reset();
  input.disabled = save.disabled = false;
  save.textContent = 'שמירת השיא';
  note.textContent = hint;
  try { input.value = localStorage.getItem('pickle-nickname') || '' } catch {}
  $('#outcome').focus({preventScroll:true});
});

async function loadScores(data) {
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(), 8000);
  try {
    const result = await fetch(endpoint, {
      signal:controller.signal,
      ...(data && {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)})
    });
    if (!result.ok) throw new Error(String(result.status));
    return await result.json();
  } finally {
    clearTimeout(timeout);
  }
}

function showBoard(data, name) {
  list.replaceChildren();
  boardNote.textContent = !data.scores.length ? 'אין עדיין שיאים. מי יעלה למקום הראשון?' :
    name ? (data.improved ? 'השיא נשמר!' : 'השיא הקודם נשמר.')+' השיא שלך: '+format(data.best) :
    'עשרת השיאים של הבר';
  for (const row of data.scores) {
    const item = document.createElement('li');
    const player = document.createElement('bdi');
    const points = document.createElement('b');
    player.textContent = row.nickname;
    points.dir = 'ltr';
    points.textContent = format(row.points);
    if (row.nickname.toLowerCase() === name?.toLowerCase()) item.className = 'mine';
    item.append(player, points);
    list.append(item);
  }
  if (!board.open) board.showModal();
  board.scrollTop = 0;
}

for (const button of all('.standings')) button.onclick = async () => {
  const id = ++requestId;
  list.replaceChildren();
  boardNote.textContent = 'טוענים את השיאים…';
  board.showModal();
  try {
    const data = await loadScores();
    if (board.open && requestId === id) showBoard(data);
  } catch {
    if (board.open && requestId === id) boardNote.textContent = 'לא ניתן לטעון את השיאים כרגע. כדאי לנסות שוב.';
  }
};
$('#closeBoard').onclick = $('#backBoard').onclick = () => board.close();

input.oninput = () => { note.textContent = hint };
form.onsubmit = async event => {
  event.preventDefault();
  if (save.disabled) return;
  const name = nickname(input.value);
  if (!name) {
    note.textContent = 'כדאי לבחור כינוי עם אותיות או מספרים, עד 20 תווים.';
    input.focus();
    return;
  }
  const current = round;
  const onResult = () => current === round && !$('#results').hidden;
  input.blur();
  input.disabled = save.disabled = true;
  save.textContent = 'שומרים…';
  try {
    if (await isGuest(name)) {
      if (!onResult()) return;
      input.value = '';
      screen('won');
      celebrate();
      return;
    }
    if (!onResult()) return;
    const data = await loadScores({...current, name});
    if (!onResult()) return;
    try { localStorage.setItem('pickle-nickname', name) } catch {}
    save.textContent = 'נשמר ✓';
    note.textContent = 'השיא שלך בטבלה: '+format(data.best);
    ++requestId;
    showBoard(data, name);
  } catch (error) {
    if (!onResult()) return;
    input.disabled = save.disabled = false;
    save.textContent = 'ניסיון נוסף';
    note.textContent = error.message === '429' ? 'יותר מדי ניסיונות. אפשר לנסות שוב בעוד דקה.' :
      'השמירה נכשלה. כדאי לבדוק את החיבור ולנסות שוב.';
  }
};
