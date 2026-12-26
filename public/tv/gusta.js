// The host: a windmill whose sails double as the question timer.
export function makeGusta(el) {
  const sail = (r) => `<g transform="rotate(${r})"><rect x="-3" y="-92" width="6" height="92" rx="2" fill="#7A4A21"/><path d="M4-88h24v62H4z" fill="#F6F9FF" stroke="#16307F" stroke-width="3"/><path d="M4-72h24M4-57h24M4-41h24M16-88v62" stroke="#16307F" stroke-width="2"/></g>`;
  el.innerHTML = `<svg viewBox="0 0 240 330" role="img" aria-label="Gusta the windmill">
    <g class="g-body"><ellipse cx="92" cy="315" rx="28" ry="12" fill="#FFC72E" stroke="#0E1B4D" stroke-width="4"/><ellipse cx="150" cy="315" rx="28" ry="12" fill="#FFC72E" stroke="#0E1B4D" stroke-width="4"/>
    <path d="M78 116h84l22 188H56z" fill="#F6F9FF" stroke="#0E1B4D" stroke-width="5" stroke-linejoin="round"/>
    <path d="M58 288h124M60 268h120" stroke="#1F3FA8" stroke-width="4"/><g fill="none" stroke="#1F3FA8" stroke-width="3">${[78, 106, 134, 162].map((x) => `<path d="M${x - 9} 278q9-9 18 0q-9 9-18 0"/>`).join('')}</g>
    <path d="M70 120q50-74 100 0z" fill="#E8402A" stroke="#0E1B4D" stroke-width="5" stroke-linejoin="round"/>
    <g class="g-face"><circle cx="100" cy="224" r="13" fill="#fff" stroke="#0E1B4D" stroke-width="4"/><circle cx="140" cy="224" r="13" fill="#fff" stroke="#0E1B4D" stroke-width="4"/><g class="g-eyes"><circle cx="100" cy="224" r="6" fill="#0E1B4D"/><circle cx="140" cy="224" r="6" fill="#0E1B4D"/></g><g class="g-lids" fill="#C9D6FA"><circle cx="100" cy="224" r="14"/><circle cx="140" cy="224" r="14"/></g>
    <circle cx="84" cy="245" r="8" fill="#FF9D8F"/><circle cx="156" cy="245" r="8" fill="#FF9D8F"/><path class="g-mouth" d="M105 243q15 15 30 0q-15 7-30 0z" fill="#7A1420" stroke="#0E1B4D" stroke-width="4" stroke-linejoin="round"/></g></g>
    <circle class="g-track" cx="120" cy="92" r="90" fill="none" stroke="#ffffff2b" stroke-width="9"/><circle class="g-time" cx="120" cy="92" r="90" fill="none" stroke="#FFC72E" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 120 92)"/>
    <g transform="translate(120 92)"><g transform="scale(.9)"><g class="g-sails">${[45, 135, 225, 315].map(sail).join('')}</g></g><circle r="10" fill="#FFC72E" stroke="#0E1B4D" stroke-width="4"/></g></svg>`;
  const sails = el.querySelector('.g-sails'), time = el.querySelector('.g-time'), track = el.querySelector('.g-track'), eyes = el.querySelector('.g-eyes'); let a = 0, speed = 20, target = 20, last = performance.now();
  setInterval(() => { eyes.style.transform = `translate(${Math.random() * 8 - 4}px,${Math.random() * 6 - 3}px)`; }, 1900);
  return {
    frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; speed += (target - speed) * dt * 3; a = (a + speed * dt) % 360; sails.setAttribute('transform', `rotate(${a.toFixed(1)})`); },
    wind(v) { target = v; }, talk(on) { el.classList.toggle('talking', on); }, mood(m) { el.dataset.mood = m; },
    timer(f) { time.style.display = track.style.display = f === null ? 'none' : ''; if (f !== null) { time.setAttribute('stroke-dashoffset', String(100 - f * 100)); time.setAttribute('stroke', f < 0.25 ? '#FF5A4A' : '#FFC72E'); } },
  };
}
