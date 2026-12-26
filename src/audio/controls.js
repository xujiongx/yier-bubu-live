export function bindSoundControls(sound) {
  const trigger = document.getElementById('sound');
  const panel = document.getElementById('soundPanel');
  const mute = document.getElementById('mute');
  const sliders = panel.querySelectorAll('input[type=range]');
  const previews = panel.querySelectorAll('[data-preview]');

  function render() {
    const { muted, voice } = sound.settings;
    trigger.classList.toggle('muted', muted);
    trigger.title = muted ? '声音设置（已静音）' : '声音设置';
    trigger.setAttribute('aria-label', trigger.title);
    mute.setAttribute('aria-pressed', String(muted));
    for (const slider of sliders) {
      slider.value = Math.round(sound.settings[slider.name] * 100);
      slider.setAttribute('aria-valuetext', slider.value + '%');
      slider.nextElementSibling.textContent = slider.value + '%';
    }
    for (const button of previews) {
      button.disabled = muted || !voice;
      button.title = muted ? '请先取消静音' : !voice ? '请调高角色语音音量' : '';
    }
  }

  function toggle(open) {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  }
  function closeOutside({ target }) {
    if (!panel.hidden && !trigger.contains(target) && !panel.contains(target)) toggle(false);
  }
  trigger.onclick = () => {
    toggle(panel.hidden);
    if (!panel.hidden) mute.focus({ preventScroll: true });
  };
  document.addEventListener('pointerdown', closeOutside);
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('keydown', (event) => {
    if (panel.hidden) return;
    // Range input arrow keys must not rotate the camera.
    if (event.key.startsWith('Arrow') || ['+', '=', '-', '0'].includes(event.key)) {
      event.stopPropagation();
    }
    if (event.key === 'Escape') {
      event.stopPropagation();
      toggle(false);
      trigger.focus({ preventScroll: true });
    }
  });

  mute.onclick = () => {
    sound.set('muted', !sound.settings.muted);
    render();
  };
  for (const slider of sliders) {
    slider.oninput = () => {
      sound.set(slider.name, slider.valueAsNumber / 100);
      render();
    };
    if (slider.name === 'effects') slider.onchange = () => sound.effect('tap');
  }
  for (const id of ['reset', 'focus', 'sound', 'emotes', 'stopMood']) {
    document.getElementById(id).addEventListener('click', () => sound.effect('tap'));
  }
  for (const button of previews) button.onclick = () => sound.preview(button.dataset.preview);
  render();
}
