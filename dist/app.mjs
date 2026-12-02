import { createAnalysis } from './analysis-ui.mjs';
import { formations, styles, makeFormation, buildReplay, stateAt } from './tactics.mjs';

const $ = id => document.getElementById(id);
const pitch = $('pitch');
const canvas = $('ink');
const context = canvas.getContext('2d');
const phaseDuration = 2.4;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
let type, key, preset, replay, pressure, width, position, edits, playing = false;
let animation, previousTime, lastPhase = -1, drag, selected, fieldSize;
let placing = false;
const pieces = new Map();
const analysis = createAnalysis({
  frameAt: at => stateAt(replay,at),
  seek,draw,stop,
  showBoard: () => {
    $('board').focus({preventScroll:true});
    $('board').scrollIntoView({block:'start'});
  }
});

function makeButton(label,handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click',handler);
  return button;
}

function populateLibrary() {
  for (const [category, entries] of [['styles',styles],['formations',formations]]) {
    const optionGroup = document.createElement('optgroup');
    optionGroup.label = category === 'styles' ? 'Playing styles' : 'Formations';
    for (const [id,entry] of Object.entries(entries)) {
      const label = entry.title ?? id.replaceAll('-','–');
      optionGroup.append(new Option(label,id));
      const button = makeButton(label, () => selectPreset(category,id));
      const icon = document.createElement('span');
      icon.className = 'library-icon';
      icon.setAttribute('aria-hidden','true');
      icon.textContent = entry.icon ?? '⠿';
      button.prepend(icon);
      button.className = 'library-item';
      button.dataset.key = id;
      $(category).append(button);
    }
    $('tactic-picker').append(optionGroup);
  }
}

function selectPreset(category,id) {
  if (id !== key) load(category,id,{},true);
}

function load(category,id,settings = {},recordNavigation = false) {
  stop();
  analysis.cancelProbe();
  type = category;
  key = id;
  preset = type === 'styles' ? styles[key] : makeFormation(key);
  pressure = settings.pressure ?? preset.pressure;
  width = settings.width ?? preset.width;
  edits = settings.edits ?? {};
  position = 0;
  selected = undefined;
  placing = false;
  lastPhase = -1;
  $('tactic-picker').value = key;
  $('position').max = 100*(preset.phases.length-1);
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
    const item = document.createElement('li');
    const button = makeButton(title, () => seek(index));
    const number = document.createElement('span');
    number.className = 'phase-index';
    number.setAttribute('aria-hidden','true');
    number.textContent = index+1;
    button.prepend(number);
    item.append(button);
    return item;
  }));
  rebuild();
  $('pieces').replaceChildren();
  pieces.clear();
  const picker = $('player-picker');
  picker.replaceChildren(new Option('Choose player',''));
  for (const team of ['h','o']) {
    const group = document.createElement('optgroup');
    group.label = team === 'h' ? 'Your team' : 'Opponent';
    replay.steps[0][team].forEach((spot,index) => {
      const id = team+':'+index;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'piece '+(team === 'h' ? 'home' : 'away');
      button.textContent = String(index+1);
      button.title = spot.role;
      group.append(new Option((index+1)+' · '+spot.role,id));
      button.setAttribute('aria-label',(team === 'h' ? 'Your' : 'Opponent')+' '+spot.role+' '+(index+1));
      button.addEventListener('pointerdown',event => startDrag(event,id,button));
      button.addEventListener('pointermove',moveDrag);
      button.addEventListener('lostpointercapture',event => {
        if (drag?.pointerId === event.pointerId) {
          drag = undefined;
          syncUrl();
        }
      });
      button.addEventListener('click',() => {
        if (placing || analysis.isProbing()) return;
        selected = id;
        draw();
      });
      button.addEventListener('keydown',event => keyboardMove(event,id));
      pieces.set(id,button);
      $('pieces').append(button);
    });
    picker.append(group);
  }
  draw();
  syncUrl(recordNavigation);
}

function rebuild() {
  replay = buildReplay(preset, type === 'styles' ? key : '', pressure, width, edits);
  analysis.rebuild(replay);
  for (const [id,value] of [['pressure',pressure],['width',width]]) {
    $(id+'-val').textContent = value+'%';
    $(id).setAttribute('aria-valuetext',value+'%');
  }
}

function place(element,spot) {
  element.style.left = (5+spot.x*.9)+'%';
  element.style.top = (6+spot.y*.88)+'%';
}

function paintPath(route) {
  if (!fieldSize) return;
  const {width:w,height:h} = fieldSize;
  const ratio = Math.min(window.devicePixelRatio || 1,2);
  const pixelWidth = Math.round(w*ratio), pixelHeight = Math.round(h*ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(ratio,0,0,ratio,0,0);
  context.clearRect(0,0,w,h);
  const point = ({x,y}) => [w*(.05+x*.009),h*(.06+y*.0088)];
  analysis.paint(context,point,w,h);
  if (route.action === 'restart' || $('paths').getAttribute('aria-pressed') !== 'true' || $('pitch-layer').value !== 'none' || analysis.isProbing()) return;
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

function setText(element,text) {
  if (element.textContent !== text) element.textContent = text;
}

function draw(at = position) {
  if (!replay) return;
  const state = stateAt(replay,at);
  for (const [id,button] of pieces) {
    place(button,state[id[0]][Number(id.slice(2))]);
    button.classList.toggle('selected',selected === id);
    button.setAttribute('aria-pressed',String(selected === id));
  }
  const ball = $('ball');
  place(ball,state.ball);
  ball.classList.toggle('at-feet',state[state.carrier[0]][Number(state.carrier.slice(2))] === state.ball);
  analysis.render(state,at);
  paintPath(state.route);
  const phase = Math.floor(at);
  if (phase !== lastPhase) {
    $('phase-note').textContent = preset.phases[phase][1];
    Array.from($('phase-tabs').querySelectorAll('button')).forEach((button,index) => {
      if (index === phase) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    lastPhase = phase;
  }
  const currentTeam = state.carrier[0] === 'h' ? 'Your team' : 'Opponent';
  setText($('possession'),currentTeam);
  setText($('possession-note'),feedback[state.result] ?? 'Current ball carrier');
  setText($('replay-status'),preset.phases[phase][0]+'. '+currentTeam+' has possession. '+(feedback[state.result] ?? ''));
  $('spread').textContent = state.spread.toFixed(1)+' m';
  $('nearest').textContent = state.nearest.toFixed(1)+' m';
  const picker = $('player-picker');
  if (picker.value !== (selected ?? '')) picker.value = selected ?? '';
  const mover = $('place-player');
  mover.hidden = !selected;
  mover.setAttribute('aria-pressed',String(placing));
  setText(mover,placing ? 'Cancel' : 'Place player');
  pitch.classList.toggle('placing',placing);
  const selectedLabel = selected ? pieces.get(selected).getAttribute('aria-label') : '';
  setText($('player-instructions'),analysis.isProbing() ? 'Choose a shot location on the pitch.' : placing ? 'Choose a spot on the pitch for '+selectedLabel.toLowerCase()+'.' :
    analysis.shotSummary() || (selected ? selectedLabel+' selected.' : 'Drag a marker or choose a player.'));
  $('position').value = Math.round(at*100);
  $('position').setAttribute('aria-valuetext',(at*phaseDuration).toFixed(1)+' seconds');
  $('time').textContent = (at*phaseDuration).toFixed(1)+'s';
}

function seek(value) {
  stop();
  placing = false;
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
  const visiblePosition = reducedMotion.matches ? Math.floor(position) : position;
  if (!reducedMotion.matches || visiblePosition !== lastPhase) draw(visiblePosition);
  if (position >= preset.phases.length-1) stop();
  else animation = requestAnimationFrame(frame);
}

function togglePlayback() {
  if (playing) {
    stop();
    return;
  }
  if (position >= preset.phases.length-1) position = 0;
  placing = false;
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
  if (placing || drag || analysis.isProbing()) return;
  stop();
  selected = id;
  drag = {id,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,offset:edits[id] ?? [0,0]};
  button.setPointerCapture(event.pointerId);
  draw();
}

function moveDrag(event) {
  if (!drag || drag.pointerId !== event.pointerId) return;
  const [x,y] = drag.offset;
  changePlayer(drag.id,x+(event.clientX-drag.startX)/(pitch.clientWidth*.009),y+(event.clientY-drag.startY)/(pitch.clientHeight*.0088));
}

function keyboardMove(event,id) {
  const delta = {ArrowUp:[0,-2],ArrowDown:[0,2],ArrowLeft:[-2,0],ArrowRight:[2,0]}[event.key];
  if (!delta) return;
  event.preventDefault();
  stop();
  placing = false;
  selected = id;
  const [x,y] = edits[id] ?? [0,0];
  changePlayer(id,x+delta[0],y+delta[1]);
  syncUrl();
}

function syncUrl(recordNavigation = false) {
  const url = new URL(location.href);
  url.searchParams.set('example',key);
  for (const [name,value] of [['pressure',pressure],['width',width]]) {
    if (value !== preset[name]) url.searchParams.set(name,value);
    else url.searchParams.delete(name);
  }
  if (Object.keys(edits).length) url.searchParams.set('players',JSON.stringify(edits));
  else url.searchParams.delete('players');
  if (url.href === location.href) return;
  if (recordNavigation === true) history.pushState(null,'',url);
  else history.replaceState(null,'',url);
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

$('tactic-picker').addEventListener('change',event => {
  const id = event.target.value;
  selectPreset(Object.hasOwn(styles,id) ? 'styles' : 'formations',id);
});
$('player-picker').addEventListener('change',event => {
  stop();
  selected = event.target.value || undefined;
  placing = false;
  draw();
});
$('place-player').addEventListener('click',() => {
  analysis.cancelProbe();
  if (placing) {
    placing = false;
  } else {
    seek(0);
    placing = true;
  }
  draw();
});
pitch.addEventListener('click',event => {
  if (event.detail === 0) return;
  if (analysis.probe(event)) {
    event.stopPropagation();
    return;
  }
  if (!placing) return;
  event.stopPropagation();
  placing = false;
  const bounds = pitch.getBoundingClientRect();
  const originEdits = {...edits};
  delete originEdits[selected];
  const origin = buildReplay(preset,type === 'styles' ? key : '',pressure,width,originEdits).steps[0];
  const spot = origin[selected[0]][Number(selected.slice(2))];
  const x = ((event.clientX-bounds.left)/bounds.width-.05)/.009;
  const y = ((event.clientY-bounds.top)/bounds.height-.06)/.0088;
  changePlayer(selected,x-spot.x,y-spot.y);
  syncUrl();
  $('place-player').focus();
},true);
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
  $('copy-status').textContent = '';
  $('share-dialog').showModal();
});
$('copy').addEventListener('click',async () => {
  try {
    await navigator.clipboard.writeText($('share-url').value);
    $('copy').textContent = 'Copied';
    $('copy-status').textContent = 'Setup link copied.';
  } catch {
    $('share-url').select();
    $('copy-status').textContent = 'Setup link selected. Copy it using your browser.';
  }
});
window.addEventListener('keydown',event => {
  if (event.key === 'Escape' && analysis.isProbing()) {
    analysis.cancelProbe();
    draw();
  }
});
window.addEventListener('popstate',() => load(...initialSettings()));
new ResizeObserver(([entry]) => {fieldSize = entry.contentRect;draw();}).observe(pitch);
populateLibrary();
load(...initialSettings());
