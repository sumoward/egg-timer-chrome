import { PRESETS, initialState, remaining, formatTime, durationMs } from './timer.js';

// getCurrent is undefined in a toolbar popup; full tab/window views can reflow.
chrome.tabs.getCurrent().then(tab => {
  document.documentElement.dataset.context = tab ? 'tab' : 'toolbar';
});

const $ = (selector) => document.querySelector(selector);
let state = initialState();
let busy = false;
let ready = false;
let syncingExpiry = false;
let lastAnnouncement = '';

function primaryAction() {
  if (state.status === 'done' && state.phase === 'cook') return 'cool';
  return state.status === 'done' ? (state.alerting ? 'acknowledge' : 'reset')
    : { idle:'start', running:'pause', paused:'resume' }[state.status];
}

function render() {
  const ms = remaining(state);
  const isActive = state.status === 'running' || state.status === 'paused';
  document.body.dataset.status = state.status;
  for (const button of document.querySelectorAll('[data-preset]')) {
    const selected = button.dataset.preset === state.preset;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.disabled = !ready || isActive;
    button.setAttribute('aria-disabled', String(busy || isActive));
  }
  const cooling = state.phase === 'cool';
  $('#texture').textContent = cooling ? '2-minute ice bath' : PRESETS[state.preset].texture;
  $('#countdown').textContent = formatTime(ms);
  $('#countdown').setAttribute('aria-label', `${formatTime(ms)} remaining`);
  const seconds = Math.ceil(ms / 1000);
  const announcedTime = seconds > 60 ? `${Math.ceil(seconds / 60)} minutes remaining`
    : seconds > 10 ? 'Less than one minute remaining'
    : seconds > 5 ? '10 seconds remaining' : seconds > 0 ? '5 seconds remaining' : 'Your egg is ready';
  const announcement = state.status === 'running' ? announcedTime
    : state.status === 'done' ? (cooling ? 'Ice bath finished. Enjoy your eggs.' : 'Your egg is ready. Start the ice bath.') : '';
  if (announcement !== lastAnnouncement) {
    $('#time-announcement').textContent = announcement;
    lastAnnouncement = announcement;
  }
  const progress = Math.min(100, Math.max(0, 100 * (1 - ms / durationMs(state))));
  $('#progress-fill').style.width = `${progress}%`;
  $('.progress').setAttribute('aria-valuenow', String(Math.round(progress)));
  $('#status').textContent = { idle:'Ready to cook', running:cooling ? 'Cooling down' : 'On the boil', paused:'Timer paused', done:cooling ? 'Ready to eat' : 'Ready for ice bath' }[state.status];
  $('#timer-hint').textContent = (cooling ? {
    running:'Keep your eggs in ice water until the bell rings.',
    paused:'Timer paused. Your eggs are still cooling.',
    done:'Ice bath done. Enjoy your eggs!',
  } : {
    idle:'Lower your eggs into boiling water, then start.',
    running:'A gentle boil. A little patience. A lovely egg.',
    paused:'The timer is paused. Your eggs are still cooking!',
    done:'Move eggs to ice water, then start the ice bath.',
  })[state.status];
  const labels = { idle:'Start cooking', running:'Pause timer', paused:'Resume timer',
    done:!cooling ? 'Start 2-min ice bath' : state.alerting ? 'Stop alarm' : 'Cook another' };
  $('#primary').textContent = labels[state.status];
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = state.status === 'running' ? 'Ⅱ' : '→';
  $('#primary').append(arrow);
  // Keep transiently busy controls focusable: disabling drops keyboard focus.
  $('#primary').disabled = !ready;
  $('#primary').setAttribute('aria-disabled', String(busy));
  $('#reset').hidden = !isActive && !(state.status === 'done' && !cooling);
  $('#reset').textContent = state.status === 'done' && state.alerting ? 'Stop alarm' : 'Reset';
  $('#reset').setAttribute('aria-disabled', String(busy));
  const recipeLabel = { soft:'Soft', medium:'Medium', hard:'Hard' }[state.preset] || 'Soft';
  $('#recipe-link').href = `recipes.html#${state.preset}`;
  $('#recipe-link').textContent = `${recipeLabel} egg recipes →`;
}

async function send(type, preset) {
  if (busy) return;
  const focused = document.activeElement;
  busy = true;
  render();
  try {
    const result = await chrome.runtime.sendMessage({ target:'egg-timer', action:{ type, preset } });
    if (!result?.state) throw new Error(result?.error || 'The timer is unavailable. Reopen the popup to try again.');
    state = result.state;
    ready = true;
    $('#error').hidden = true;
  } catch (error) {
    $('#error').textContent = error.message;
    $('#error').hidden = false;
  } finally {
    busy = false;
    render();
    // Reset intentionally hides its button; hand focus to the next action.
    if (focused === $('#reset') && $('#reset').hidden && document.activeElement === document.body) {
      $('#primary').focus();
    }
  }
}

for (const button of document.querySelectorAll('[data-preset]')) {
  button.addEventListener('click', () => send('select', button.dataset.preset));
}
// One intentional activation must not become Start followed by Pause, whether
// the input is a pointer double-click or a held keyboard key.
for (const button of document.querySelectorAll('button')) {
  button.addEventListener('keydown', (event) => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  });
}
$('#primary').addEventListener('click', (event) => {
  if (event.detail > 1) return;
  send(primaryAction());
});
$('#reset').addEventListener('click', (event) => {
  if (event.detail > 1) return;
  send(state.status === 'done' && state.alerting ? 'acknowledge' : 'reset');
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.timer?.newValue) {
    state = changes.timer.newValue;
    render();
  }
});
setInterval(() => {
  render();
  if (state.status === 'running' && remaining(state) === 0 && !syncingExpiry && !busy) {
    syncingExpiry = true;
    send('get').finally(() => { syncingExpiry = false; });
  }
}, 250);
render();
send('get');
