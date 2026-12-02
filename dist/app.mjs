import { formations, styles, makeFormation, buildReplay, stateAt } from './tactics.mjs';

const $ = id => document.getElementById(id);
const pitch = $('pitch');
const canvas = $('ink');
const context = canvas.getContext('2d');
const phaseDuration = 2.4;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
let type, key, preset, replay, pressure, width, position, edits, playing = false;
let animation, previousTime, lastPhase = -1, drag, selected;
const pieces = new Map();

function makeButton(label,handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click',handler);
  return button;
}

function populateLibrary() {
  for (const [category, entries] of [['styles',styles],['formations',formations]]) {
    for (const [id,entry] of Object.entries(entries)) {
      const button = makeButton(entry.title ?? id.replaceAll('-','–'), () => load(category,id));
      const icon = document.createElement('span');
      icon.className = 'library-icon';
      icon.setAttribute('aria-hidden','true');
      icon.textContent = entry.icon ?? '⠿';
      button.prepend(icon);
      button.className = 'library-item';
      button.dataset.key = id;
      $(category).append(button);
    }
  }
}

function load(category,id,settings = {}) {
  stop();
  type = category;
  key = id;
  preset = type === 'styles' ? styles[key] : makeFormation(key);
  pressure = settings.pressure ?? preset.pressure;
  width = settings.width ?? preset.width;
  edits = settings.edits ?? {};
  position = 0;
  selected = undefined;
  lastPhase = -1;
  $('category').textContent = type === 'styles' ? 'PLAYING STYLE' : 'FORMATION';
  $('title').textContent = preset.title;
  $('description').textContent = preset.description;
  $('shape-tag').textContent = preset.shape.replaceAll('-','–');
  $('shape-tag').hidden = type === 'formations';
  for (const button of document.querySelectorAll('.library-item')) {
    button.setAttribute('aria-current',String(button.dataset.key === key));
  }
  $('pressure').value = pressure;
  $('width').value = width;
  $('phase-tabs').replaceChildren(...preset.phases.map(([title],index) => {
    const button = makeButton(String(index+1), () => seek(index));
    button.title = title;
    button.setAttribute('aria-label',title);
    return button;
  }));
  rebuild();
  $('pieces').replaceChildren();
  pieces.clear();
  for (const team of ['h','o']) {
    replay.steps[0][team].forEach((spot,index) => {
      const id = team+':'+index;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'piece '+(team === 'h' ? 'home' : 'away');
      button.textContent = String(index+1);
      button.title = spot.role;
      button.setAttribute('aria-label',(team === 'h' ? 'Your' : 'Opponent')+' '+spot.role+' '+(index+1));
      button.addEventListener('pointerdown',event => startDrag(event,id,button));
      button.addEventListener('pointermove',moveDrag);
      button.addEventListener('lostpointercapture',() => {drag = undefined;syncUrl();});
      button.addEventListener('focus',() => {selected = id;draw();});
      button.addEventListener('keydown',event => keyboardMove(event,id));
      pieces.set(id,button);
      $('pieces').append(button);
    });
  }
  draw();
  syncUrl();
}

function rebuild() {
  replay = buildReplay(preset, type === 'styles' ? key : '', pressure, width, edits);
  $('pressure-val').textContent = pressure+'%';
  $('width-val').textContent = width+'%';
}

function place(element,spot) {
  element.style.left = (5+spot.x*.9)+'%';
  element.style.top = (6+spot.y*.88)+'%';
}

function paintPath(route) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1,2);
  const pixelWidth = Math.round(w*ratio), pixelHeight = Math.round(h*ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(ratio,0,0,ratio,0,0);
  context.clearRect(0,0,w,h);
  if ($('paths').getAttribute('aria-pressed') !== 'true') return;
  const point = ({x,y}) => [w*(.05+x*.009),h*(.06+y*.0088)];
  const [x,y] = point(route.from);
  const [endX,endY] = point(route.end);
  const angle = Math.atan2(endY-y,endX-x);
  context.strokeStyle = route.receiver[0] === 'h' ? '#e3fbac' : '#ffc2a9';
  context.lineWidth = 2;
  if (Math.hypot(endX-x,endY-y) < 11) {
    context.setLineDash([3,4]);
    context.beginPath();
    context.arc(x,y,19,0,Math.PI*2);
    context.stroke();
    return;
  }
  context.setLineDash([5,5]);
  context.beginPath();
  context.moveTo(x,y);
  context.lineTo(endX,endY);
  context.stroke();
  context.setLineDash([]);
  context.beginPath();
  context.moveTo(endX-8*Math.cos(angle-.55),endY-8*Math.sin(angle-.55));
  context.lineTo(endX,endY);
  context.lineTo(endX-8*Math.cos(angle+.55),endY-8*Math.sin(angle+.55));
  context.stroke();
}

const feedback = {
  intercepted:'A player reached the passing lane first and intercepted the ball.',
  escaped:'The opponent escaped the first wave of pressure and found an outlet.',
  regained:'Your team regained the ball with a close presser and nearby support.'
};

function draw() {
  if (!replay) return;
  const state = stateAt(replay,position);
  for (const [id,button] of pieces) {
    place(button,state[id[0]][Number(id.slice(2))]);
    button.classList.toggle('selected',selected === id);
  }
  place($('ball'),state.ball);
  paintPath(state.route);
  const phase = Math.floor(position);
  if (phase !== lastPhase) {
    const [title,note] = preset.phases[phase];
    $('phase-number').textContent = 'PHASE '+(phase+1)+' / '+preset.phases.length;
    $('phase-title').textContent = title;
    $('phase-note').textContent = note;
    Array.from($('phase-tabs').children).forEach((button,index) => button.setAttribute('aria-current',String(index === phase)));
    lastPhase = phase;
  }
  $('possession').textContent = state.carrier[0] === 'h' ? 'Your team' : 'Opponent';
  $('possession-note').textContent = feedback[state.result] ?? 'Current ball carrier';
  $('spread').textContent = state.spread.toFixed(1)+' m';
  $('nearest').textContent = state.nearest.toFixed(1)+' m';
  $('position').value = Math.round(position*100);
  $('position').setAttribute('aria-valuetext',(position*phaseDuration).toFixed(1)+' seconds');
  $('time').textContent = (position*phaseDuration).toFixed(1)+'s';
}

function seek(value) {
  stop();
  position = clamp(value,0,preset.phases.length-1);
  draw();
}

function renderPlayButton() {
  $('play').innerHTML = playing ? '<span aria-hidden="true">Ⅱ</span> Pause' : '<span aria-hidden="true">▶</span> Play';
}

function stop() {
  if (!playing) return;
  playing = false;
  cancelAnimationFrame(animation);
  renderPlayButton();
}

function frame(time) {
  if (!playing) return;
  if (previousTime !== undefined) {
    position = Math.min(preset.phases.length-1,position+(time-previousTime)*Number($('speed').value)/(phaseDuration*1000));
  }
  previousTime = time;
  draw();
  if (position >= preset.phases.length-1) stop();
  else animation = requestAnimationFrame(frame);
}

function togglePlayback() {
  if (playing) {
    stop();
    return;
  }
  if (position >= preset.phases.length-1) position = 0;
  playing = true;
  previousTime = undefined;
  renderPlayButton();
  animation = requestAnimationFrame(frame);
}

function changePlayer(id,x,y) {
  edits[id] = [clamp(x,-48,48),clamp(y,-48,48)].map(value => Math.round(value*10)/10);
  rebuild();
  draw();
}

function startDrag(event,id,button) {
  if (event.button !== 0) return;
  stop();
  selected = id;
  drag = {id,startX:event.clientX,startY:event.clientY,offset:edits[id] ?? [0,0]};
  button.setPointerCapture(event.pointerId);
  draw();
}

function moveDrag(event) {
  if (!drag) return;
  const [x,y] = drag.offset;
  changePlayer(drag.id,x+(event.clientX-drag.startX)/(pitch.clientWidth*.009),y+(event.clientY-drag.startY)/(pitch.clientHeight*.0088));
}

function keyboardMove(event,id) {
  const delta = {ArrowUp:[0,-2],ArrowDown:[0,2],ArrowLeft:[-2,0],ArrowRight:[2,0]}[event.key];
  if (!delta) return;
  event.preventDefault();
  stop();
  const [x,y] = edits[id] ?? [0,0];
  changePlayer(id,x+delta[0],y+delta[1]);
  syncUrl();
}

function syncUrl() {
  const url = new URL(location.href);
  url.searchParams.set('example',key);
  for (const [name,value] of [['pressure',pressure],['width',width]]) {
    if (value !== preset[name]) url.searchParams.set(name,value);
    else url.searchParams.delete(name);
  }
  if (Object.keys(edits).length) url.searchParams.set('players',JSON.stringify(edits));
  else url.searchParams.delete('players');
  if (url.href !== location.href) history.replaceState(null,'',url);
}

function initialSettings() {
  const params = new URLSearchParams(location.search);
  const id = params.get('example') ?? 'gegenpress';
  const settings = {};
  for (const name of ['pressure','width']) {
    const value = params.get(name);
    if (value !== null && /^\d{1,3}$/.test(value)) settings[name] = clamp(Number(value),0,100);
  }
  try {
    const players = JSON.parse(params.get('players'));
    if (players && typeof players === 'object') {
      settings.edits = Object.fromEntries(Object.entries(players).filter(([id,coords]) =>
        /^[ho]:(?:[0-9]|10)$/.test(id) && Array.isArray(coords) && coords.length === 2 &&
          coords.every(value => Number.isFinite(value) && Math.abs(value) <= 48)));
    }
  } catch {
    // Invalid shared player edits fall back to preset positions.
  }
  if (Object.hasOwn(formations,id)) return ['formations',id,settings];
  return ['styles',Object.hasOwn(styles,id) ? id : 'gegenpress',settings];
}

for (const id of ['paths','zones']) {
  $(id).addEventListener('click', () => {
    const active = $(id).getAttribute('aria-pressed') === 'true';
    $(id).setAttribute('aria-pressed',String(!active));
    if (id === 'zones') $('zone-grid').hidden = active;
    draw();
  });
}
for (const id of ['pressure','width']) {
  $(id).addEventListener('input', () => {
    if (id === 'pressure') pressure = Number($(id).value);
    else width = Number($(id).value);
    rebuild();
    draw();
  });
  $(id).addEventListener('change',syncUrl);
}
$('position').addEventListener('input',() => seek(Number($('position').value)/100));
$('reset').addEventListener('click',() => seek(0));
$('back').addEventListener('click',() => seek(Math.ceil(position)-1));
$('next').addEventListener('click',() => seek(Math.floor(position)+1));
$('play').addEventListener('click',togglePlayback);
$('restore').addEventListener('click',() => load(type,key));
$('share').addEventListener('click',() => {
  syncUrl();
  $('share-url').value = location.href;
  $('copy').textContent = 'Copy link';
  $('share-dialog').showModal();
});
$('copy').addEventListener('click',async () => {
  try {
    await navigator.clipboard.writeText($('share-url').value);
    $('copy').textContent = 'Copied';
  } catch {
    $('share-url').select();
    $('copy').textContent = 'Link selected';
  }
});
new ResizeObserver(draw).observe(pitch);
populateLibrary();
load(...initialSettings());
