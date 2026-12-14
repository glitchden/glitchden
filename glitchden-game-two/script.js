document.getElementById('year').textContent = new Date().getFullYear();

const starField = document.getElementById('stars');
const asteroidField = document.getElementById('asteroids');

if (starField && asteroidField && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const random = (min, max) => Math.random() * (max - min) + min;

  for (let i = 0; i < 52; i++) {
    const star = document.createElement('span');
    star.className = 'star';
    star.style.left = random(2, 98) + '%';
    star.style.top = random(2, 98) + '%';
    star.style.setProperty('--duration', random(2.5, 6) + 's');
    star.style.setProperty('--delay', random(-6, 0) + 's');
    starField.appendChild(star);
  }

  for (let i = 0; i < 6; i++) {
    const asteroid = document.createElement('span');
    asteroid.className = 'asteroid';
    asteroid.style.setProperty('--size', random(13, 31) + 'px');
    asteroid.style.setProperty('--top', random(12, 88) + '%');
    asteroid.style.setProperty('--duration', random(38, 65) + 's');
    asteroid.style.setProperty('--delay', random(-65, 0) + 's');
    asteroidField.appendChild(asteroid);
  }
}