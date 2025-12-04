/* ------------------------------
   menu.js
   Lógica del menú principal
------------------------------ */

// Usar la misma clave de auto-save que el motor
const AUTO_SAVE_KEY = "etp_saved_state_v1";

// Verificar si existe partida guardada
if (localStorage.getItem(AUTO_SAVE_KEY)) {
    document.getElementById("btn-continue").classList.remove("disabled");
}

// Iniciar nuevo juego -> borrar el guardado del motor y empezar desde cero
document.getElementById("btn-start").addEventListener("click", () => {
    localStorage.removeItem(AUTO_SAVE_KEY);
    window.location.href = "game.html";
});

// Continuar juego
document.getElementById("btn-continue").addEventListener("click", () => {
    if (!localStorage.getItem(AUTO_SAVE_KEY)) return;
    // Marcar que queremos restaurar al entrar en game.html
    localStorage.setItem("etp_restore_now", "1");
    window.location.href = "game.html";
});

// Créditos
document.getElementById("btn-credits").addEventListener("click", () => {
    if (typeof window.showCredits === 'function') {
        window.showCredits();
    } else {
        alert("El Testigo de Plata\nProyecto académico.\nArte Muppet Andino por IA.");
    }
});

// Mostrar / ocultar panel de preferencias
const btnSettings = document.getElementById('btn-settings');
const settingsPanel = document.getElementById('menu-settings');
if (btnSettings && settingsPanel) {
    btnSettings.addEventListener('click', () => {
        settingsPanel.style.display = settingsPanel.style.display === 'none' ? 'block' : 'none';
    });

    // Inicializar controles de TTS con valores guardados
    const chk = document.getElementById('tts-enabled');
    const sel = document.getElementById('tts-gender');
    const rate = document.getElementById('tts-rate');
    const rateLabel = document.getElementById('tts-rate-label');
    const btnTest = document.getElementById('tts-test');
    const btnSave = document.getElementById('tts-save');

    // Cargar preferencias desde localStorage
    const prefEnabled = localStorage.getItem('etp_tts_enabled');
    const prefGender = localStorage.getItem('etp_tts_gender');
    const prefRate = localStorage.getItem('etp_tts_rate');

    if (prefEnabled === null) {
        chk.checked = true; // por defecto activado
    } else {
        chk.checked = prefEnabled === '1';
    }
    if (prefGender) sel.value = prefGender;
    if (prefRate) {
        rate.value = prefRate;
        rateLabel.textContent = parseFloat(prefRate).toFixed(2);
    }

    // Aplicar opciones a TTS si está disponible
    function applyTTSOptions() {
        if (window.TTS && typeof window.TTS.setOptions === 'function') {
            window.TTS.setOptions({
                enabled: chk.checked,
                gender: sel.value,
                rate: parseFloat(rate.value || 1.0)
            });
        } else {
            // si no existe todavía, guardar para que engine lo lea
            localStorage.setItem('etp_tts_enabled', chk.checked ? '1' : '0');
            localStorage.setItem('etp_tts_gender', sel.value);
            localStorage.setItem('etp_tts_rate', rate.value);
        }
    }

    // Eventos
    rate.addEventListener('input', () => { rateLabel.textContent = parseFloat(rate.value).toFixed(2); });
    btnTest.addEventListener('click', () => {
        applyTTSOptions();
        if (window.TTS && typeof window.TTS.speak === 'function') {
            try { window.TTS.speak('Prueba de voz. Esto es una frase de ejemplo.'); } catch (e) { console.warn('TTS test error', e); }
        } else {
            alert('TTS no disponible en este navegador.');
        }
    });

    btnSave.addEventListener('click', () => {
        localStorage.setItem('etp_tts_enabled', chk.checked ? '1' : '0');
        localStorage.setItem('etp_tts_gender', sel.value);
        localStorage.setItem('etp_tts_rate', rate.value);
        applyTTSOptions();
        alert('Preferencias guardadas.');
    });

    // --- Minijuegos: cargar valor guardado y eventos ---
    const mjTrue = document.getElementById('minigames-true');
    const mjFalse = document.getElementById('minigames-false');
    const mjSave = document.getElementById('minigames-save');
    const prefMJ = localStorage.getItem('minijuegosActivos');
    if (prefMJ === null || prefMJ === 'true') {
        if (mjTrue) mjTrue.checked = true;
    } else {
        if (mjFalse) mjFalse.checked = true;
    }

    if (mjSave) {
        mjSave.addEventListener('click', () => {
            const val = (mjTrue && mjTrue.checked) ? 'true' : 'false';
            localStorage.setItem('minijuegosActivos', val);
            alert('Configuración de minijuegos guardada: ' + (val === 'true' ? 'ACTIVADOS' : 'DESACTIVADOS'));
        });
    }

    // Aplicar al cargar
    applyTTSOptions();
}


/* ============================================================
   menu.js — Menú inicial
   ============================================================ */

function startNewGame() {
    localStorage.removeItem(AUTO_SAVE_KEY);
    window.location.href = "game.html";
}

function continueGame() {
    localStorage.setItem("etp_restore_now", "1");
    window.location.href = "game.html";
}

function clearSave() {
    localStorage.removeItem(AUTO_SAVE_KEY);
    alert("Progreso borrado.");
}
