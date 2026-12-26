// Width and height frame a region of the room, leaving the controls outside it.
export const areas = [
  {
    az: 0.34,
    el: 0.47,
    center: [-0.1, 1.82, -0.1],
    width: 10.4,
    height: 8.53,
    items: ['sofa', 'berry', 'peach', 'rug', 'plant', 'floor', 'wallpaper', 'trim'],
  },
  {
    az: 0.31,
    el: 0.41,
    center: [0.35, 1.31, 0.88],
    width: 6.94,
    height: 4.8,
    items: ['table', 'white-cup', 'red-cup', 'cookie', 'white-saucer', 'red-saucer'],
  },
  {
    az: 0.79,
    el: 0.29,
    center: [-2.2, 2.7, -1.47],
    width: 5.9,
    height: 3.72,
    detail: true,
    items: [
      'window',
      'curtains',
      'seed',
      'clock',
      'lights',
      'frame',
      'berry-print',
      'peach-print',
      'heart-print',
    ],
  },
  {
    az: 0.21,
    el: 0.31,
    center: [2.04, 0.98, -1.96],
    width: 4.13,
    height: 2.67,
    detail: true,
    items: ['cabinet', 'door-left', 'door-right', 'chick', 'gift', 'lamp', 'radio'],
  },
  {
    az: 0.16,
    el: 0.18,
    center: [1.98, 2.64, -2.53],
    width: 3.86,
    height: 2.34,
    detail: true,
    items: ['shelf', 'chimes', 'orange', 'art', 'vase', 'flower-1', 'flower-2', 'flower-3'],
  },
  {
    az: 0.085,
    el: 0.28,
    center: [2.02, 1.54, -2.03],
    width: 3.82,
    height: 3.76,
    detail: true,
    items: Array.from({ length: 12 }, (_, i) => 'book-' + (i + 1)),
  },
];

export function explore(actions, activate, onView, effect) {
  const trigger = document.getElementById('explore');
  const panel = document.getElementById('objects');
  const picker = panel.querySelector('.areas');
  const items = panel.querySelector('.items');
  let area, active, timeout;
  function mark(id) {
    if (panel.hidden) return;
    clearTimeout(timeout);
    active?.classList.remove('playing');
    active = items.querySelector('[data-action="' + id + '"]');
    if (!active) return;
    active.classList.add('playing');
    timeout = setTimeout(() => active.classList.remove('playing'), 1100);
  }
  function select(next) {
    area = next;
    for (const [i, btn] of [...picker.children].entries())
      btn.setAttribute('aria-pressed', String(areas[i] === next));
    const buttons = next.items.map((id) => {
      const action = actions.get(id);
      const button = document.createElement('button');
      button.dataset.action = id;
      button.textContent = action.label;
      button.onclick = () => activate(action);
      return button;
    });
    items.replaceChildren(...buttons);
    panel.scrollTop = 0;
    items.classList.toggle('three', next.items.length % 3 === 0 && next.items.length < 12);
    items.setAttribute(
      'aria-label',
      picker.querySelector('[aria-pressed=true]').textContent.trim() + '互动'
    );
    onView(area);
  }
  for (const [i, button] of [...picker.children].entries()) {
    button.onclick = () => {
      effect('tap');
      select(areas[i]);
    };
  }
  function close(focus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    document.body.classList.remove('exploring');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', (trigger.title = '探索屋内物品'));
    trigger.querySelector('span').textContent = '探索';
    onView(null);
    if (focus) trigger.focus({ preventScroll: true });
  }
  trigger.onclick = () => {
    effect('tap');
    if (!panel.hidden) return close(true);
    panel.hidden = false;
    document.body.classList.add('exploring');
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-label', (trigger.title = '返回原视角'));
    trigger.querySelector('span').textContent = '返回';
    select(area ?? areas[0]);
    picker.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  };
  return { close, select, mark };
}
