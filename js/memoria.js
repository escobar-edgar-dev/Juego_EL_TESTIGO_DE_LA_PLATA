/* js/memoria.js - versión refactorizada y limpia */

// Iconos narrativos (Virreinato)
const icons = ['👑','💀','🎨','✝️','🧠','👁️','🩸','🌫️'];

// Estado
let cardsArray = [...icons, ...icons];
let flippedCards = [];
let matchedPairs = 0;
let timer = 40;
let timerInterval = null;
let isGameActive = false;

// DOM
const grid = document.getElementById('grid');
const scoreEl = document.getElementById('score');
const timerEl = document.getElementById('timer');
const restartBtn = document.getElementById('restart-btn');
const contextDisplay = document.getElementById('context-display');

// Audio ambiente (WebAudio)
let audioCtx = null;
let ambientGain = null;
let ambientOsc = null;

function startAmbient() {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        ambientOsc = audioCtx.createOscillator();
        ambientGain = audioCtx.createGain();
        ambientOsc.type = 'sine';
        ambientOsc.frequency.value = 60; // low hum
        ambientGain.gain.value = 0.02; // very subtle
        ambientOsc.connect(ambientGain);
        ambientGain.connect(audioCtx.destination);
        ambientOsc.start();
    } catch (e) {
        console.warn('Ambient audio not available', e);
    }
}

function stopAmbient() {
    try {
        if (ambientOsc) { ambientOsc.stop(); ambientOsc.disconnect(); ambientOsc = null; }
        if (ambientGain) { ambientGain.disconnect(); ambientGain = null; }
    } catch (e) {}
}

// Typewriter simple
function typeWriter(el, text, speed = 28, cb) {
    if (!el) return;
    el.textContent = '';
    let i = 0;
    const t = setInterval(() => {
        el.textContent += text.charAt(i);
        i++;
        if (i >= text.length) {
            clearInterval(t);
            if (typeof cb === 'function') cb();
        }
    }, speed);
}

// Escuchar contextText desde el padre
window.addEventListener('message', (ev) => {
    try {
        const d = ev.data || {};
        if (d && d.contextText) {
            // mostrar con efecto typewriter
            typeWriter(contextDisplay, `> ${d.contextText}`, 18);
            // iniciar voz de fondo (murmullo onírico)
            startSpeechLoop(d.contextText);
        }
    } catch (e) {}
}, false);

// Also read from URL param or localStorage as fallback
function readContextFallback() {
    const params = new URLSearchParams(window.location.search);
    const ct = params.get('contextText') || localStorage.getItem('memoria_context') || "ERROR NEUROLÓGICO: La intoxicación por mercurio fragmenta tus recuerdos. Une los conceptos para recuperar la lucidez.";
    typeWriter(contextDisplay, `> ${ct}`, 18);
    // empezar también la voz si no llegó por postMessage
    startSpeechLoop(ct);
    // iniciar el juego automáticamente después de mostrar contexto
    setTimeout(() => {
        if (typeof initGame === 'function') initGame();
    }, 200);
}

// SpeechSynthesis: reproducir fragmentos en loop como murmullo onírico
let speechLoopTimer = null;
function startSpeechLoop(text) {
    stopSpeechLoop();
    try {
        if (!('speechSynthesis' in window)) return;
        // reproducir una primera vez inmediatamente
        speakText(text, { rate: 0.9, pitch: 0.8, volume: 0.12, lang: 'es-ES' });
        // luego repetir fragmentos cada ~10s (sutil)
        speechLoopTimer = setInterval(() => {
            // tomar una frase corta del texto para no interrumpir el juego
            const frag = extractShortFragment(text);
            speakText(frag, { rate: 0.95, pitch: 0.85, volume: 0.12, lang: 'es-ES' });
        }, 10000);
    } catch (e) { console.warn('speech loop failed', e); }
}

function stopSpeechLoop() {
    try {
        if (speechLoopTimer) { clearInterval(speechLoopTimer); speechLoopTimer = null; }
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
}

function speakText(text, opts = {}) {
    try {
        if (!('speechSynthesis' in window)) return;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = opts.lang || 'es-ES';
        u.rate = typeof opts.rate === 'number' ? opts.rate : 1;
        u.pitch = typeof opts.pitch === 'number' ? opts.pitch : 1;
        u.volume = typeof opts.volume === 'number' ? opts.volume : 1;
        // evitar que se interrumpa la experiencia principal: speak en background
        window.speechSynthesis.speak(u);
    } catch (e) { console.warn('speakText failed', e); }
}

function extractShortFragment(text) {
    if (!text) return '';
    // dividir en frases por puntos, comas o saltos y elegir una corta
    const parts = text.split(/[\.\,\n]/).map(s=>s.trim()).filter(Boolean);
    if (parts.length === 0) return text.slice(0,60);
    // elegir aleatoriamente una parte corta
    const cand = parts.find(p => p.length > 20 && p.length < 120) || parts[0];
    // limitar longitud
    return cand.length > 120 ? cand.slice(0,120) : cand;
}

window.addEventListener('load', () => {
    // ensure DOM present
    if (!contextDisplay) return;
    // small delay to allow parent postMessage
    setTimeout(() => {
        readContextFallback();
    }, 80);
});

function initGame() {
    isGameActive = true;
    matchedPairs = 0;
    flippedCards = [];
    timer = 40;
    scoreEl.textContent = '0%';
    timerEl.textContent = timer;
    restartBtn.style.display = 'none';
    grid.innerHTML = '';

    // preparar cartas
    cardsArray = [...icons, ...icons].sort(() => 0.5 - Math.random());
    cardsArray.forEach((icon, idx) => {
        const c = document.createElement('div');
        c.className = 'card';
        c.dataset.icon = icon;
        c.dataset.idx = idx;
        c.addEventListener('click', onCardClick);
        grid.appendChild(c);
    });

    startTimer();
    startAmbient();
}

function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timer--;
        timerEl.textContent = timer;
        if (timer <= 0) {
            clearInterval(timerInterval);
            gameOver(false);
        }
    }, 1000);
}

function onCardClick(e) {
    if (!isGameActive) return;
    const card = e.currentTarget;
    if (card.classList.contains('flipped') || flippedCards.length >= 2) return;
    card.classList.add('flipped');
    card.textContent = card.dataset.icon;
    flippedCards.push(card);
    if (flippedCards.length === 2) {
        checkMatch();
    }
}

function checkMatch() {
    const [a,b] = flippedCards;
    if (!a || !b) return;
    if (a.dataset.icon === b.dataset.icon) {
        a.classList.add('matched'); b.classList.add('matched');
        matchedPairs++;
        const pct = Math.floor((matchedPairs / icons.length) * 100);
        scoreEl.textContent = pct + '%';
        flippedCards = [];
        if (matchedPairs === icons.length) {
            gameOver(true);
        }
    } else {
        setTimeout(() => {
            a.classList.remove('flipped'); a.textContent = '';
            b.classList.remove('flipped'); b.textContent = '';
            flippedCards = [];
        }, 700);
    }
}

function gameOver(won) {
    isGameActive = false;
    clearInterval(timerInterval);
    stopAmbient();
    stopSpeechLoop();
    if (won) {
        contextDisplay.innerHTML = `<span style="color:var(--primario)">&gt; ESTADO: LUCIDEZ RECUPERADA. VOLVIENDO...</span>`;
        // notificar al padre que el minijuego fue resuelto
        setTimeout(() => {
            try { parent.postMessage({ minigameResult: true, payload: { minigame: 'memoria', result: 'restored', accuracy: 1 } }, '*'); } catch (e) {}
        }, 1200);
    } else {
        // fallo: aumentar contador de intentos
        let attempts = parseInt(sessionStorage.getItem('memoria_attempts') || '0', 10) || 0;
        attempts++;
        sessionStorage.setItem('memoria_attempts', String(attempts));
        if (attempts >= 2) {
            // notificar al padre que el jugador agotó intentos
            contextDisplay.innerHTML = `<span style="color:var(--alert-red)">&gt; INTENTOS AGOTADOS. CONTINUANDO HISTORIA...</span>`;
            setTimeout(() => {
                try { parent.postMessage({ minigameResult: true, payload: { minigame: 'memoria', result: 'failed', attempts: attempts } }, '*'); } catch (e) {}
            }, 1000);
        } else {
            contextDisplay.innerHTML = `<span style="color:var(--alert-red)">&gt; ERROR CRÍTICO: DESMAYO INMINENTE.</span>`;
            restartBtn.style.display = '';
            restartBtn.onclick = () => { initGame(); };
        }
    }
}

// Exponer initGame para el botón inline del HTML
window.initGame = initGame;

