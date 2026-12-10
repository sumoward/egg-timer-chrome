const alarm = new Audio(chrome.runtime.getURL('audio/alarm.wav'));
alarm.loop = true;
alarm.volume = 0.7;
chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.target !== 'egg-alarm') return false;
  if (message.type === 'play') {
    (alarm.paused ? alarm.play() : Promise.resolve()).then(
      () => respond({ ok: true }), (error) => respond({ error: error.message }),
    );
    return true;
  }
  return false;
});
