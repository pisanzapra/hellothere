const themeMap = {
  main:         { color: '#1a0508', track: 'songs/aria.mp3', song: 'Aria of The Soul', artist: 'Shoji Meguro' },
  stats:        { color: '#2a0a0d', track: 'songs/specialist.mp3', song: 'specialist', artist: 'ATLUS Sound Team' },
  work:         { color: '#34090f', track: 'songs/beneath-the-mask-rain.mp3', song: 'Beneath the Mask -rain-', artist: 'Lyn' },
  edu:          { color: '#400f14', track: 'songs/iwatodai_dorm.mp3', song: 'Iwatodai Dorm', artist: 'Shoji Meguro' },
  equip:        { color: '#24080a', track: 'songs/last_surprise.mp3', song: 'Last Surprise', artist: 'Lyn' },
  quests:       { color: '#3a0d12', track: 'songs/triumph.mp3', song: 'Triumph', artist: 'ATLUS Sound Team' },
  system:       { color: '#2e0b0e', track: 'songs/signs-of-love.mp3', song: 'Signs Of Love', artist: 'Shihoko Hirata' },
  subscription: { color: '#3d0d10', track: 'songs/Heartbeat_Heartbreak.mp3', song: 'Heartbeat, Heartbreak', artist: 'Shihoko Hirata' },
  quit:         { color: '#150304', track: 'songs/time-of-joy.mp3', song: 'Time of Joy', artist: 'SEGA' },
};

const bgm = document.getElementById('bgm');
// ses seviyeleri, çok yüksekti
const MUSIC_VOLUME = 0.3;
const SFX_VOLUME = 0.4;
bgm.volume = MUSIC_VOLUME;
const audioToggleBtn = document.getElementById('audio-toggle');
const trackInfoDiv = document.getElementById('track-info');
let audioOn = true; 
let suppressAudioStateEvents = false; 

bgm.addEventListener('play', () => {
  if (suppressAudioStateEvents) return;
  audioOn = true;
  audioToggleBtn.textContent = '🔊';
});

bgm.addEventListener('pause', () => {
  if (suppressAudioStateEvents) return;
  audioOn = false;
  audioToggleBtn.textContent = '🔇';
});

function applyTheme(id) {
  const theme = themeMap[id];
  if (!theme) return;

  document.body.style.backgroundColor = theme.color;
  
  if (trackInfoDiv) {
    trackInfoDiv.textContent = `♪ ${theme.song} - ${theme.artist}`;
  }

  if (bgm.getAttribute('data-current') !== theme.track) {
    suppressAudioStateEvents = true;
    bgm.setAttribute('data-current', theme.track);
    bgm.src = theme.track;

    if (audioOn) {
      bgm.play()
        .then(() => { suppressAudioStateEvents = false; })
        .catch(() => {
          suppressAudioStateEvents = false;
          console.log("autoplay yemedi, tıklamayı bekliyoz");
        });
    } else {
      suppressAudioStateEvents = false;
    }
  }
}

document.body.addEventListener('click', () => {
  if (audioOn && bgm.paused) {
     bgm.play().catch(() => {});
  }
}, {once: true});

function toggleAudio() {
  if (bgm.paused) {
    bgm.play().catch(() => {});
  } else {
    bgm.pause();
  }
}

// tr/en, şimdilik sadece baloncuklar değişiyor
let lang = 'en';
try { lang = localStorage.getItem('lang') || (navigator.language.startsWith('tr') ? 'tr' : 'en'); } catch (e) {}

function bubble(name) {
  return lang === 'tr' ? 'speech/tr/' + name : 'speech/' + name;
}

// seçenekler ve ödeme ekranı, ingilizcesi html'de duruyor
const trText = {
  learn: 'Onu tanımak istiyorum',
  subq: 'Ona abone olabilir miyim?',
  exit: 'Çıkmak istiyorum',
  subscribe: 'Abone Ol',
  checkout: 'ÖDEME',
  plan: 'Tek Hayran Paketi',
  month: '/ ay',
  method: 'Ödeme yöntemini seç:',
  coffee: 'Bir Kahve',
  tea: 'Bir Bardak Çay',
  tool: 'TOOL Konser Bileti',
  card: 'Kredi Kartı',
  paid: 'ÖDEME ALINDI'
};

function applyLang() {
  document.getElementById('lang-toggle').textContent = lang === 'tr' ? 'EN' : 'TR';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    if (!el.dataset.en) el.dataset.en = el.textContent;
    el.textContent = lang === 'tr' ? trText[el.dataset.i18n] : el.dataset.en;
  });
  if (lastPay) document.getElementById('pay-message').textContent = payReplies[lang][lastPay];
  if (typeof updateDate === 'function') updateDate();
  // ekrandaki baloncuğu da anında çevir
  ['igor-scene', 'omer-scene'].forEach(id => {
    const img = document.getElementById(id);
    if (img) img.src = bubble(img.src.split('/').pop());
  });
}

function toggleLang() {
  playSelectSound();
  lang = lang === 'tr' ? 'en' : 'tr';
  try { localStorage.setItem('lang', lang); } catch (e) {}
  applyLang();
}

// igor konuşmaları
let hasLeftMainScreen = false; 

function showChoices() {
  playSelectSound();
  const choicesContainer = document.getElementById('p5-choices');
  if (choicesContainer) {
    choicesContainer.style.display = 'flex';
    choicesContainer.querySelector('.p5-choice-btn').focus({ preventScroll: true });
  }
}

function selectChoice(choice, event) {
  event.stopPropagation(); 
  playSelectSound();

  document.getElementById('p5-choices').style.display = 'none';
  const scene = document.getElementById('igor-scene');

  if (choice === 'gtk') {
    scene.src = bubble('igor-as-you-wish.png');
    scene.onclick = () => { showScreen('gtk'); };
  } else if (choice === 'quit') {
    scene.src = bubble('igor-not-recommend.png');
    scene.onclick = () => { showScreen('quit'); };
  } else if (choice === 'subscription') {
    scene.src = bubble('igor-interesting-choice.png');
    scene.onclick = () => { showScreen('subscription'); };
  }
}

function resetDialogue() {
  const scene = document.getElementById('igor-scene');
  if (!scene) return;

  scene.src = hasLeftMainScreen ? bubble('igor-welcome-back.png') : bubble('igor-welcome.png');
  scene.onclick = showChoices;

  const choicesContainer = document.getElementById('p5-choices');
  if (choicesContainer) choicesContainer.style.display = 'none';
}

// subscription'da ben konuşuyorum
let omerDialogueStep = 0;

function advanceOmerDialogue() {
  if (omerDialogueStep !== 0) return;
  playSelectSound();
  document.getElementById('omer-scene').src = bubble('omer-subscribe-pitch.png');
  document.getElementById('subscribe-actions').classList.add('visible');
  omerDialogueStep = 1;
}

const payReplies = {
  en: {
    coffee: "Buy Me a Coffee is under construction. How about a glass of tea instead?",
    tea: "Accepted. Tulip glass only, I'm not negotiating.",
    tool: "Accepted. See you there in 10,000 days.",
    card: "Card declined. We only take caffeine and concert tickets here."
  },
  tr: {
    coffee: "Buy Me a Coffee yapım aşamasında. Onun yerine bir çaya ne dersin?",
    tea: "Kabul edildi. Sadece ince belli bardakta, pazarlık yok.",
    tool: "Kabul edildi. 10.000 gün sonra konserde görüşürüz.",
    card: "Kart reddedildi. Burada sadece kafein ve konser bileti geçiyor."
  }
};
let lastPay = null;

function openCheckout() {
  playSelectSound();
  document.querySelector('.fake-subscribe-btn').style.display = 'none';
  document.getElementById('checkout').classList.add('visible');
}

function pay(method) {
  playSelectSound();
  lastPay = method;
  document.getElementById('pay-message').textContent = payReplies[lang][method];
  if (method === 'card') return; // kart geçmez
  if (method === 'coffee') { // bmc hesabı açılana kadar çaya yönlendir
    document.querySelector('.pay-btn[data-pay="tea"]').classList.add('nudge');
    return;
  }

  document.querySelectorAll('.pay-btn').forEach(b => { b.disabled = true; b.classList.remove('nudge'); });
  // document.getElementById('pay-stamp').classList.add('visible'); // damga kapalı
}

function resetCheckout() {
  const btn = document.querySelector('.fake-subscribe-btn');
  const box = document.getElementById('checkout');
  if (btn) btn.style.display = '';
  if (box) box.classList.remove('visible');
  lastPay = null;
  document.getElementById('pay-message').textContent = '';
  document.querySelectorAll('.pay-btn').forEach(b => { b.disabled = false; b.classList.remove('nudge'); });
}

function resetOmerDialogue() {
  omerDialogueStep = 0;
  resetCheckout();
  const scene = document.getElementById('omer-scene');
  const actions = document.getElementById('subscribe-actions');
  if (scene) scene.src = bubble('omer-hello.png');
  if (actions) actions.classList.remove('visible');
}

// ekran geçişleri
function showScreen(screenId) {
  playSelectSound();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('screen-' + screenId);
  if (target) target.classList.add('active');
  document.body.dataset.screen = screenId;
  const menu = document.querySelector('.menu-container');
  if (menu) menu.classList.remove('kb-open');

  if (screenId === 'main') {
    resetDialogue(); 
  } else {
    hasLeftMainScreen = true;
  }

  if (screenId === 'subscription') {
    resetOmerDialogue();
  }

  if (screenId === 'gtk') {
    const activeInner = document.querySelector('#screen-gtk .section-content.active');
    applyTheme(activeInner ? activeInner.id : 'stats');
  } else {
    applyTheme(screenId);
  }
}

function showSection(sectionId) {
  playSelectSound();
  document.querySelectorAll('.section-content').forEach(el => {
    el.classList.remove('active');
  });
  const activeSection = document.getElementById(sectionId);
  if (activeSection) {
    activeSection.classList.add('active');
  }
  applyTheme(sectionId);
}

function flipCard() {
  playSelectSound();
  const card = document.querySelector('.quest-card-inner');
  if (card) {
    card.classList.toggle('is-flipped');
  }
}

function openModal(imgSrc) {
  document.getElementById('modal-img').src = imgSrc;
  document.getElementById('cert-modal').classList.add('active');
}

function closeModal() {
  document.getElementById('cert-modal').classList.remove('active');
}

function attemptQuit() {
  const messages = [
    "You shall not pass!",
    "You really thought it'd be that easy?",
    "Quitting requires a boss key. You don't have one. Or do you??",
    "Error 404: exit not found."
  ];
  document.getElementById('quit-message').textContent = messages[Math.floor(Math.random() * messages.length)];
  try { window.close(); } catch (e) {}
}

// her seste yeni context açınca bir süre sonra ses kesiliyordu, tek tane yeter
let sfxCtx = null;
let sfxOut = null; // bütün efektler buradan geçiyor, tek yerden kısılsın
function getSfxCtx() {
  if (!sfxCtx) {
    sfxCtx = new (window.AudioContext || window.webkitAudioContext)();
    sfxOut = sfxCtx.createGain();
    sfxOut.gain.value = SFX_VOLUME;
    sfxOut.connect(sfxCtx.destination);
  }
  if (sfxCtx.state === 'suspended') sfxCtx.resume();
  return sfxCtx;
}

function playHoverSound() {
  try {
    const ctx = getSfxCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(sfxOut);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch(e) {}
}

function playSelectSound() {
  try {
    const ctx = getSfxCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(sfxOut);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch(e) {}
}

document.querySelectorAll('.menu-item, .p5-choice-btn').forEach(item => {
  item.addEventListener('mouseenter', playHoverSound);
  item.addEventListener('focus', () => { if (item.matches(':focus-visible')) playHoverSound(); });
});

// ZA WARUDO efekti
function playTimeStopSound() {
  try {
    const ctx = getSfxCtx();
    const now = ctx.currentTime;
    const duration = 3; 

    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(70, now);
    bassGain.gain.setValueAtTime(0.35, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    bass.connect(bassGain);
    bassGain.connect(sfxOut);
    bass.start(now);
    bass.stop(now + duration);

    const tickInterval = 1; 
    const tickCount = Math.floor(duration / tickInterval);
    for (let i = 0; i < tickCount; i++) {
      const t = now + i * tickInterval;
      const isTick = i % 2 === 0; 
      const tickOsc = ctx.createOscillator();
      const tickGain = ctx.createGain();
      tickOsc.type = 'square';
      tickOsc.frequency.setValueAtTime(isTick ? 1400 : 1000, t);
      tickGain.gain.setValueAtTime(0.12, t);
      tickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      tickOsc.connect(tickGain);
      tickGain.connect(sfxOut);
      tickOsc.start(t);
      tickOsc.stop(t + 0.05);
    }
  } catch (e) {}
}

let timeStopAudioInstance = null;
let timeStopAudioStopTimer = null;

function playTimeStopAudioFile() {
  try {
    const timeStopAudio = new Audio('songs/timestop2.mp3');
    timeStopAudio.volume = SFX_VOLUME;
    timeStopAudioInstance = timeStopAudio;
    timeStopAudio.play().catch(() => {});

    if (timeStopAudioStopTimer) clearTimeout(timeStopAudioStopTimer);
    timeStopAudioStopTimer = setTimeout(() => {
      timeStopAudio.pause();
      timeStopAudio.currentTime = 0;
      timeStopAudioStopTimer = null;
    }, 17000);
  } catch (e) {}
}

let timeStopVisualTimeout = null;
let timeStopVisualDelayTimer = null;
let timeStopMusicPrevVolume = null;

function triggerTimeStopEffect() {
  const jojoText = document.getElementById('jojo-text');

  if (timeStopAudioStopTimer) clearTimeout(timeStopAudioStopTimer);
  if (timeStopAudioInstance) {
    timeStopAudioInstance.pause();
    timeStopAudioInstance.currentTime = 0;
  }

  playTimeStopAudioFile();

  if (timeStopVisualDelayTimer) clearTimeout(timeStopVisualDelayTimer);
  if (timeStopVisualTimeout) clearTimeout(timeStopVisualTimeout);
  document.body.classList.remove('time-stop-invert');
  if (jojoText) jojoText.classList.remove('visible');

  if (timeStopMusicPrevVolume === null) {
    timeStopMusicPrevVolume = bgm.volume;
  }
  bgm.volume = 0;

  timeStopVisualDelayTimer = setTimeout(() => {
    document.body.classList.add('time-stop-invert');
    if (jojoText) jojoText.classList.add('visible');

    timeStopVisualTimeout = setTimeout(() => {
      document.body.classList.remove('time-stop-invert');
      if (jojoText) jojoText.classList.remove('visible');

      if (timeStopMusicPrevVolume !== null) {
        bgm.volume = timeStopMusicPrevVolume;
        timeStopMusicPrevVolume = null;
      }
      sudoMode = false;
      timeStopVisualTimeout = null;
    }, 15650);

    timeStopVisualDelayTimer = null;
  }, 1000);
}

// "sudo quit" ve ":q"
let keyBuffer = "";
let sudoMode = false;

document.addEventListener('keydown', (e) => {
  if(!e.key) return; 
  if (e.key === 'Escape') closeModal();
  keyBuffer += e.key.toLowerCase();
  if (keyBuffer.length > 20) keyBuffer = keyBuffer.slice(-20);

  if (keyBuffer.endsWith("theworld") || keyBuffer.endsWith("zawarudo") || keyBuffer.endsWith("the world") || keyBuffer.endsWith("za warudo")) {
    sudoMode = true;
    triggerTimeStopEffect();
  }
  
if (keyBuffer.endsWith("sudo quit") || keyBuffer.endsWith(":q")) {
  document.body.innerHTML = "<h1 style='color: white; text-align: center; margin-top: 20vh;'>[Process Completed]</h1>";
  document.body.style.backgroundColor = "black";
  document.head.innerHTML = "<title>Closed</title>"; 
}
});

// Daraltılmış Kaçış Alanı 
let trollBtnX = 0;
let trollBtnY = 0;
let dodgeCount = 0;

function updateQuitMessage(count) {
  const msgEl = document.getElementById('quit-message');
  if (!msgEl) return;

  if (count === 2112) {
    msgEl.textContent = "Did you know Rush has an album called 2112 which is exactly the same amount you have been dealing with this button? Stop it.";
  } else if (count === 1903) {
    msgEl.textContent = "En Büyük Beşiktaş";
  } else if (count === 987) {
    msgEl.textContent = "Did you know TOOL have used Fibonacci Sequence in their song Lateralus?";
  } else if (count > 55) {
    msgEl.textContent = "Eine halbe Tasse Staubzucker, Einen Viertel Teelöffel Salz, Eine Messerspitze türkisches Haschisch, Ein halbes Pfund Butter, Ein'n Teelöffel Vanillenzucker, Ein halbes Pfund Mehl, Einhundertfünfzig Gramm gemahlene Nüsse, Ein wenig extra Staubzucker, Und keine Eier";
  } else if (count > 46) {
    msgEl.textContent = "...Bite my tongue, I wait my turn. I waited for a century. Waste my breath, no lessons learned...";
  } else if (count > 30) {
    msgEl.textContent = "Just write 'sudo quit' to quit if you don't have a stand to stop the button.";
  } else if (count > 20) {
    msgEl.textContent = "Stop messing around.";
  } else if (count > 10) {
    msgEl.textContent = "Quitting may require a certain command. You don't have one. Or do you??";
  } else if (count > 5) {
    const pool = ["You shall not pass!"];
    msgEl.textContent = pool[Math.floor(Math.random() * pool.length)];
  }
}

function dodgeQuit(btn) {
  dodgeCount++;
  updateQuitMessage(dodgeCount);

  // telefonda ekrandan kaçıp kaybolmasın diye sınırlı
  const r = btn.getBoundingClientRect();
  const baseX = r.left - trollBtnX;
  const baseY = r.top - trollBtnY;
  const pick = (base, size, max, range) => {
    const lo = Math.max(10 - base, -range);
    const hi = Math.min(max - size - 10 - base, range);
    return hi > lo ? Math.floor(lo + Math.random() * (hi - lo)) : 0;
  };
  trollBtnX = pick(baseX, r.width, window.innerWidth, 200);
  trollBtnY = pick(baseY, r.height, window.innerHeight, 150);

  btn.style.transition = 'none';
  btn.style.position = 'relative';
  btn.style.transform = `translate(${trollBtnX}px, ${trollBtnY}px)`;
  playHoverSound();
}

const trollBtn = document.querySelector('.btn-troll-yes');
if (trollBtn) {
  trollBtn.addEventListener('mouseenter', function() {
    if (sudoMode) return;
    dodgeQuit(this);
  });
  // telefonda parmak değince kaç, tıklama hiç gerçekleşmesin
  trollBtn.addEventListener('touchstart', function(e) {
    if (sudoMode) return;
    e.preventDefault();
    dodgeQuit(this);
  }, { passive: false });
}

// klavyeyle gezme: oklar, enter, esc
function currentScreen() {
  const s = document.querySelector('.screen.active');
  return s ? s.id.replace('screen-', '') : 'main';
}

function moveFocus(list, dir) {
  const i = list.indexOf(document.activeElement);
  const next = i === -1 ? 0 : (i + dir + list.length) % list.length;
  list[next].focus({ preventScroll: true });
  return list[next];
}

document.addEventListener('keydown', (e) => {
  if (document.getElementById('cert-modal').classList.contains('active')) return;
  const screen = currentScreen();
  const dir = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
  const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON';

  if (e.key === 'Escape' && screen !== 'main') {
    showScreen('main');
    return;
  }

  if (screen === 'main') {
    const choices = document.getElementById('p5-choices');
    if (dir && choices.style.display === 'flex') {
      e.preventDefault();
      moveFocus([...choices.querySelectorAll('.p5-choice-btn')], dir);
    } else if (e.key === 'Enter' && !onButton) {
      e.preventDefault(); // yoksa aynı enter yeni odaklanan seçeneğe de basıyor
      document.getElementById('igor-scene').click();
    }
  }

  if (screen === 'gtk' && dir) {
    e.preventDefault();
    // çiçek menü normalde hover'da açılıyor, gizliyken odaklanılamıyor
    document.querySelector('.menu-container').classList.add('kb-open');
    const items = [...document.querySelectorAll('.persona-menu .menu-item')];
    if (!items.includes(document.activeElement)) {
      // ilk basışta açık olan bölümden başla
      const activeId = document.querySelector('.section-content.active').id;
      const current = items.find(b => b.getAttribute('onclick').includes(`'${activeId}'`));
      current.focus({ preventScroll: true });
    } else {
      moveFocus(items, dir).click();
    }
  }

  if (screen === 'subscription' && e.key === 'Enter' && !onButton) {
    e.preventDefault();
    document.getElementById('omer-scene').click();
  }
}, true); // capture: sertifika açıkken esc önce onu kapatsın, ana menüye atmasın

// fare kullanılınca klavye modunu kapat
document.addEventListener('mousedown', () => {
  const menu = document.querySelector('.menu-container');
  if (menu) menu.classList.remove('kb-open');
});

// p5 tarzı tarih
function updateDate() {
  const now = new Date();
  const days = lang === 'tr'
    ? ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT']
    : ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const m = now.getMonth() + 1;
  const d = now.getDate();
  document.getElementById('p5-date-num').textContent = lang === 'tr' ? `${d}/${m}` : `${m}/${d}`;
  document.getElementById('p5-date-day').textContent = days[now.getDay()];
}
setInterval(updateDate, 60000);

document.body.dataset.screen = 'main';
applyLang();
applyTheme('main');
