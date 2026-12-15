'use strict';
const themes = [
  [50, 0.43, [0, 7, 12, 16, 14, 12, 9, 7, 5, 9, 12, 19, 16, 12, 7, 4]],
  [45, 0.58, [0, 7, 8, 3, 0, 12, 11, 7, 3, 7, 2, 3]],
  [38, 0.28, [0, 0, 7, 1, 0, 12, 6, 7, 0, 3, 1, 6]],
  [54, 0.49, [0, 12, 19, 14, 15, 10, 7, 17, 12, 19, 22, 14]],
  [41, 0.36, [0, 3, 7, 10, 6, 3, 0, 12, 13, 10, 7, 3]],
];
let audio, bus, master, beat, next;
function changeScore() {
  if (!audio) return;
  const t = audio.currentTime;
  if (bus) {
    const old = bus;
    old.gain.setTargetAtTime(0, t, 0.25);
    setTimeout(() => old.disconnect(), 1700);
  }
  bus = audio.createGain();
  bus.gain.value = 0;
  bus.connect(master);
  bus.gain.setTargetAtTime(1, t, 0.3);
  next = t + 0.03;
  beat = 0;
}
function pluck(note, t, length, level, wave) {
  const o = audio.createOscillator(),
    g = audio.createGain();
  o.type = wave;
  o.frequency.value = 440 * 2 ** ((note - 69) / 12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(level, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + length + 0.02);
}
function play() {
  if (document.hidden || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
    master.gain.value = s.muted ? 0 : s.volume;
    changeScore();
    setInterval(() => {
      if (audio.state !== 'running') return;
      if (next < audio.currentTime) next = audio.currentTime + 0.01;
      const [root, step, notes] = themes[stage];
      while (next < audio.currentTime + 0.18) {
        const n = notes[beat % notes.length];
        pluck(root + n + 12, next, step * 3, 0.14, stage === 2 ? 'triangle' : 'sine');
        if (beat % 4 === 0) {
          pluck(root - 12, next, step * 6, 0.21, 'triangle');
          pluck(root + 7, next, step * 5, 0.075, 'sine');
        }
        beat++;
        next += step;
      }
    }, 70);
  }
  if (audio.state === 'suspended') audio.resume();
}
function volume() {
  document.getElementById('mute').textContent = s.muted ? 'Sound off' : 'Sound on';
  document.getElementById('volume').value = s.volume;
  if (master) master.gain.setTargetAtTime(s.muted ? 0 : s.volume, audio.currentTime, 0.06);
}
addEventListener('DOMContentLoaded', () => {
  volume();
  document.getElementById('mute').onclick = () => {
    s.muted = !s.muted;
    volume();
    save();
  };
  document.getElementById('volume').oninput = (e) => {
    s.volume = +e.target.value;
    volume();
    save();
  };
  addEventListener('pointerdown', play, true);
  addEventListener('keydown', play, true);
});

// Never let the score follow a player into the arcade or another tab.
// The next input in this game resumes playback through play().
function quietScore() {
  if (audio && audio.state !== 'closed') audio.suspend().catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) quietScore();
});
addEventListener('pagehide', quietScore);
