import { AnimationMixer } from 'three';

// Only clips already present inside this GLB are played. No retargeting.
const aliases = {
  Idle: ['idle', 'rest', 'breathe', 'breathing', 'wait', '呼吸', '待机', '休息'],
  Wave: ['wave', 'hello', 'greet', 'greeting', '挥手', '招手', '打招呼'],
  Walk: [
    'walk',
    'walking',
    'locomotion',
    'entrance',
    'exit',
    '走路',
    '步行',
    '进场',
    '出场',
    '离场',
  ],
  Dance: ['dance', 'dancing', '跳舞', '摇摆'],
  Hug: ['hug', 'cuddle', 'embrace', '拥抱', '抱抱'],
  Tea: [
    'tea',
    'drink',
    'sip',
    'boba',
    'bubbletea',
    'milktea',
    'cola',
    '喝茶',
    '喝热茶',
    '喝珍珠奶茶',
    '喝可乐',
  ],
  Cheer: ['cheer', 'happy', 'celebrate', '开心', '欢呼', '庆祝'],
  Shy: ['shy', 'blush', 'bashful', '害羞', '脸红'],
  Wow: ['wow', 'surprise', '惊讶', '吃惊'],
  Nap: ['nap', 'sleep', 'doze', 'sleepy', '打盹', '打瞌睡', '睡觉'],
  Stretch: ['stretch', 'yawn', '伸懒腰', '打哈欠'],
  Pout: ['pout', 'angry', 'sulk', 'grumpy', '生气', '噘嘴', '嘟嘴'],
};
export function playback(root, clips) {
  const valid = clips.filter(
    (c) => c.duration > 0 && Number.isFinite(c.duration) && c.tracks.length,
  );
  if (!valid.length) return null;
  const mixer = new AnimationMixer(root),
    actions = new Map();
  const normalize = (name) => name.toLowerCase().replace(/[\s_-]+/g, '');
  for (const [tag, names] of Object.entries(aliases)) {
    const clip =
      valid.find((c) => names.some((name) => normalize(name) === normalize(c.name))) ||
      valid.find((c) => names.some((name) => normalize(c.name).startsWith(normalize(name)))) ||
      (tag === 'Idle' ? valid[0] : null);
    if (clip) actions.set(tag, mixer.clipAction(clip));
  }
  const active = new Set(actions.values());
  for (const act of active) {
    act.play();
    act.paused = true;
    act.setEffectiveWeight(0);
  }
  let current = null,
    last = -1;
  return {
    duration(tag) {
      return actions.get(tag)?.getClip().duration ?? 0;
    },
    update(tag, local, idle, now, reduce) {
      const next = actions.get(tag) ?? actions.get('Idle');
      const rate = reduce ? 1 : Math.min(1, Math.max(0, now - last) * 15);
      for (const act of active) {
        const goal = act === next ? 1 : 0,
          alpha = current === null ? 1 : rate;
        let weight = act.weight + (goal - act.weight) * alpha;
        if (Math.abs(weight - goal) < 0.0005) weight = goal;
        act.setEffectiveWeight(weight);
        if (act === next) {
          const sec = act === actions.get('Idle') ? (reduce ? 0 : idle) : local;
          act.time = Math.max(0, sec) % act.getClip().duration;
        }
      }
      last = now;
      current = next;
      mixer.update(0);
      return actions.has(tag);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}
