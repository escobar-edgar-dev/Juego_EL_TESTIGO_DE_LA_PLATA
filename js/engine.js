/* engine.js
   Motor principal para "El Testigo de Plata"
   Requiere:
   - scenes.js que exporte un global `scenes` object
   - ids en DOM: #scene-img, #dialogue-box, #dialogue-text, #dialogue-next, #choices, #truth, #propaganda
   - clases CSS para transiciones ya definidas en transitions.css
*/

/* =========================
   CONFIG / ESTADO GLOBAL
   ========================= */

const ENGINE = (function () {
  // Configuración
  const CONFIG = {
    typeSpeed: 24, // ms por carácter en efecto typewriter
    fastTypeSpeed: 4, // cuando el usuario acelera la escritura
    autoSaveKey: "etp_saved_state_v1", // clave localStorage
    enableAutoSave: true,
    transitionDuration: 600 // ms (para fade in/out)
  };

  // Estado de juego
  let state = {
    currentScene: null,
    dialogueIndex: 0,
    truth: 0,        // valor numérico de VERDAD
    propaganda: 0,   // valor numérico de PROPAGANDA
    route: null,     // 'A' | 'B' | 'C' | null
    reputacion: 0,   // reputación pública (afecta finales)
    flags: {},
    history: []      // array de escenas recorridas (por si se desea retroceder)
  };
  // Estado adicional
  state.ended = false; // true cuando se muestra la pantalla de resultado final

  // Elementos DOM (se inicializan en init)
  const DOM = {
    sceneImg: null,
    sceneVideo: null,
    dialogueBox: null,
    dialogueText: null,
    dialogueNext: null,
    choices: null,
    truth: null,
    propaganda: null,
    gameContainer: null
  };

  // Cache de imagen representativa por acto (p.ej. ACTO1 -> 'img/acto1/xxx')
  // Nota: no usamos un cache estático aquí; resolvemos la imagen representativa
  // dinámicamente para evitar problemas con el orden de las claves.

  // Obtener imagen representativa para un prefijo de acto (lazy, robusta)
  function getActImage(prefix) {
    if (!prefix) return null;
    try {
      const keys = Object.keys(window.scenes || {});
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.split('_')[0] === prefix) {
          const s = window.scenes[k];
          if (s && s.image) {
            return s.image;
          }
        }
      }
    } catch (e) {
      // ignore
    }
    return null;
  }

  // Typewriter control
  let typingTimer = null;
  let isTyping = false;
  let currentTypeResolve = null;

  // Guardar callbacks
  const onSceneChangeCallbacks = [];

  /* =========================
     UTILIDADES INTERNAS
     ========================= */

  function qs(id) { return document.getElementById(id); }

  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function clamp(n, min = -Infinity, max = Infinity) {
    return Math.max(min, Math.min(max, n));
  }

  /* =========================
     INICIALIZACIÓN
     ========================= */

  function init(options = {}) {
    // Permite sobrescribir config
    Object.assign(CONFIG, options);

    // Mapear DOM
    DOM.sceneImg = qs("scene-img");
    DOM.sceneVideo = qs("scene-video");
    DOM.dialogueBox = qs("dialogue-box");
    DOM.dialogueText = qs("dialogue-text");
    DOM.dialogueNext = qs("dialogue-next");
    DOM.choices = qs("choices");
    DOM.truth = qs("truth");
    DOM.propaganda = qs("propaganda");
    DOM.gameContainer = qs("game-container");
    // Resultado
    DOM.resultScreen = qs('result-screen');
    DOM.resultTitle = qs('result-title');
    DOM.resultMessage = qs('result-message');
    DOM.resultRestart = qs('result-restart');
    DOM.resultMenu = qs('result-menu');

    if (!DOM.sceneImg || !DOM.dialogueBox || !DOM.dialogueText || !DOM.choices) {
      console.error("Engine: falta algún elemento DOM requerido. Revisa IDs en game.html");
      return;
    }

    // Las imágenes representativas por acto se resuelven dinámicamente
    // cuando se carga cada escena mediante `getActImage(prefix)`.

    // Eventos
    DOM.dialogueNext.addEventListener("click", handleAdvanceClick);
    DOM.dialogueBox.addEventListener("click", handleAdvanceClick);

    // Teclado: Avanzar con Enter/Space
    window.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        handleAdvanceClick();
      }
      // Números 1..9 para seleccionar opción rápida
      if (/^[1-9]$/.test(e.key)) {
        const index = parseInt(e.key, 10) - 1;
        const btn = DOM.choices.querySelectorAll(".choice-btn")[index];
        if (btn) btn.click();
      }
    });

    // Cargar estado si existe (sin preguntar):
    // Quitamos la ventana de confirmación para evitar interrupciones.
    // El motor no restaurará automáticamente la partida al iniciar; el menú
    // se encargará de redirigir a 'Continuar' si así se desea.
    if (CONFIG.enableAutoSave) {
      // simple comprobación por si el save está corrupto
      const saved = localStorage.getItem(CONFIG.autoSaveKey);
      const restoreRequested = localStorage.getItem("etp_restore_now");
      if (saved) {
        try {
          const obj = JSON.parse(saved);
          // Si el menú indicó restaurar (botón "Continuar"), cargamos silenciosamente
          if (restoreRequested && obj && obj.currentScene) {
            state = obj;
            updateHUD();
            localStorage.removeItem("etp_restore_now");
          }
        } catch (err) {
          console.warn("Engine: error al parsear save:", err);
          // si está corrupto, eliminar para evitar problemas posteriores
          localStorage.removeItem(CONFIG.autoSaveKey);
        }
      }
    }

    // Si no hay escena cargada, buscar la primera definida en scenes (por convención: FIRST)
    // Inicializar flags desde localStorage (minijuegos activos por defecto true)
    try {
      const mj = localStorage.getItem('minijuegosActivos');
      if (mj === null) {
        localStorage.setItem('minijuegosActivos', 'true');
        state.flags.minijuegosActivos = true;
      } else {
        state.flags.minijuegosActivos = mj === 'true';
      }
    } catch (e) {
      state.flags.minijuegosActivos = true;
    }

    // Exponer helper global para lanzar minijuegos desde scenes u otros módulos
    window.launchMinigame = launchMinigame;

    // Registrar listener global para resultados (backup): los iframes enviarán postMessage
    window.addEventListener('message', function (e) {
      if (!e.data) return;
      // Mensajes finales que cierran modal usan `minigameResult` (launchMinigame listener también cubre esto)
      if (e.data.minigameResult) {
        try { applyMinigamePayload(e.data.payload || {}); } catch (err) { console.warn('Engine: applyMinigamePayload error', err); }
        try { saveState(); } catch (err) {}
        return;
      }
      // Mensajes de progreso (no deben cerrar el modal) usan `minigameProgress`.
      if (e.data.minigameProgress) {
        try { applyMinigamePayload(e.data.payload || {}); } catch (err) { console.warn('Engine: applyMinigamePayload error (progress)', err); }
        try { saveState(); } catch (err) {}
        return;
      }
    }, false);

    if (!state.currentScene) {
      const firstScene = Object.keys(window.scenes || {})[0];
      if (firstScene) {
        goToScene(firstScene);
      } else {
        console.error("Engine: no se encontró 'scenes' o está vacío.");
      }
    } else {
      // cargar escena actual
      loadScene(state.currentScene, { skipHistory: true, skipTransition: true });
    }
  }

  /* =========================
     CARGA Y NAVEGACIÓN DE ESCENAS
     ========================= */

  async function loadScene(sceneId, opts = {}) {
    /**
     * opts:
     *  - skipHistory: bool (no push a history)
     *  - skipTransition: no animar transición
     *  - resetDialogueIndex: bool
     */
    const scene = window.scenes && window.scenes[sceneId];
    if (!scene) {
      console.error("Engine: escena no encontrada:", sceneId);
      return;
    }

    // Nota: no ejecutamos aquí el hook onEnter para escenas con diálogo,
    // porque queremos permitir que el jugador lea la escena primero.
    // Si la escena NO tiene diálogo, sí ejecutamos onEnter inmediatamente.
    if ((!scene.dialogue || scene.dialogue.length === 0) && typeof scene.onEnter === 'function') {
      try {
        const res = scene.onEnter.call(null, { state, launchMinigame: window.launchMinigame });
        if (res && typeof res.then === 'function') await res;
      } catch (e) {
        console.warn('Engine: onEnter hook error for', sceneId, e);
      }
    }

    // Push historial
    if (!opts.skipHistory && state.currentScene) {
      state.history.push(state.currentScene);
    }

    state.currentScene = sceneId;
    state.dialogueIndex = opts.resetDialogueIndex ? 0 : 0; // siempre iniciamos diálogo de escena

    // Detener cualquier TTS en reproducción al cambiar de escena
    if (window.TTS && typeof window.TTS.stop === 'function') {
      try { window.TTS.stop(); } catch (e) { console.warn('Engine: TTS.stop error', e); }
    }

    // Notificar callbacks
    onSceneChangeCallbacks.forEach(cb => {
      try { cb(sceneId, state); } catch (e) { console.warn(e); }
    });

    // Transición de imagen: usar la imagen representativa del acto (si existe)
    const prefix = sceneId.split('_')[0];
    // Preferir la imagen explícita de la escena; si no existe, buscar la
    // imagen representativa del acto (primer match para ese prefijo).
    const actImg = scene.image || getActImage(prefix) || null;
    if (!opts.skipTransition) {
      await transitionSceneImage(actImg);
    } else {
      if(actImg) DOM.sceneImg.src = actImg;
      // si no hay actImg, no cambiar la imagen (mantener la previa)
    }

    // Mostrar primer diálogo
    if (scene.dialogue && scene.dialogue.length > 0) {
      renderDialogue(scene.dialogue[state.dialogueIndex]);
    } else {
      // Si no hay diálogo, mostrar opciones o avanzar
        renderChoicesForScene(scene);
    }

    // Guardar automáticamente
    saveState();
  }

async function transitionSceneImage(src) {
    const img = DOM.sceneImg;
    if (!src) return;

    // 🔹 NO apagamos la imagen antes
    // Primero precargamos la nueva imagen
    await loadImageAsync(src);

    // 🔹 Fade-out suave mientras ya tenemos la nueva imagen lista
    img.classList.add("fade-out");
    await wait(CONFIG.transitionDuration);

    // 🔹 Cambiamos la imagen AHORA, inmediatamente
    img.src = src;

    // 🔹 Y hacemos fade-in suave
    img.classList.remove("fade-out");
    img.classList.add("fade-in");
    await wait(CONFIG.transitionDuration);
    img.classList.remove("fade-in");
}


  function loadImageAsync(src) {
    return new Promise((resolve, reject) => {
      if (!src) return resolve();
      const tmp = new Image();
      tmp.onload = () => resolve();
      tmp.onerror = () => {
        console.warn("Engine: error cargando imagen:", src);
        resolve(); // resolvemos para no bloquear el juego
      };
      tmp.src = src;
    });
  }

  /* =========================
     DIÁLOGO (TYPEWRITER) Y AVANCE
     ========================= */

  // Aplicar efectos recibidos desde un minijuego
  function applyMinigamePayload(p) {
    if (!p || typeof p !== 'object') return;
    // MEMORIA
    if (p.minigame === 'memoria') {
      // Si el minijuego reporta explícitamente 'restored', otorgar verdad fija
      if (p.result === 'restored') {
        state.truth = (state.truth || 0) + 15;
      } else {
        const acc = parseFloat(p.accuracy || 0) || 0;
        state.truth = (state.truth || 0) + Math.round(acc * 15);
        if (acc < 0.4) state.propaganda = (state.propaganda || 0) + 6;
      }
      state.flags.memoriaJugado = true;
    }
    // SIMON: nuevos contratos posibles:
    // - { result: 'cycle_success', level } -> se completó un ciclo correctamente (sumar +1 truth)
    // - { result: 'pattern_decoded', level } -> minijuego resuelto (mayor recompensa)
    // - { result: 'defeat', level } -> fallo final (no restar truth)
    if (p.minigame === 'simon') {
      const lvl = parseInt(p.level || 0, 10) || 0;
      if (p.result === 'pattern_decoded' || p.result === 'victory' || p.result === 'win') {
        // recompensa sustancial por descifrar el patrón
        state.truth = (state.truth || 0) + Math.min(20, Math.max(2, lvl * 2));
        state.reputacion = (state.reputacion || 0) + 3;
        state.flags.simonJugado = true;
      } else if (p.result === 'cycle_success') {
        // cada ciclo completado correctamente otorga 1 punto de verdad
        state.truth = (state.truth || 0) + 1;
      } else if (p.result === 'defeat') {
        // fallo: no restamos puntos de verdad, solo marcamos que se jugó
        state.flags.simonJugado = true;
      } else {
        // casos desconocidos: ignorar pero marcar jugado
        state.flags.simonJugado = true;
      }
    }
    // PUZZLE
    if (p.minigame === 'puzzle') {
      if (p.solved) {
        if (p.mode === 'propaganda') state.propaganda = (state.propaganda || 0) + 18;
        if (p.mode === 'truth') state.truth = (state.truth || 0) + 20;
        if (p.moves && p.threshold && p.moves < p.threshold) state.reputacion = (state.reputacion || 0) + 2;
      } else if (p.solved === false) {
        // pérdida del puzzle: direccionar puntos a propaganda
        state.propaganda = (state.propaganda || 0) + 12;
      }
      state.flags.puzzleJugado = true;
    }
    // SNAKE
    if (p.minigame === 'snake') {
      const items = p.itemsCollected || {};
      // Ajuste: sumar la 'verdad' 1:1 por cada unidad de 'brush' enviada
      // (antes se multiplicaba por 5, lo que producía incrementos desproporcionados).
      state.truth = (state.truth || 0) + (items.brush || 0);
      state.propaganda = (state.propaganda || 0) + (items.coin || 0) * 3;
      if (p.collisions && p.collisions > 5) state.reputacion = (state.reputacion || 0) - 2;
      state.flags.snakeJugado = true;
    }
    // Si el payload contiene flags explícitos
    if (p.flags && typeof p.flags === 'object') {
      state.flags = Object.assign({}, state.flags, p.flags);
    }
    updateHUD();
  }

  // Lanzar minijuego en un iframe modal; devuelve una promesa que resuelve con el payload
  function launchMinigame(url, opts = {}) {
    return new Promise((resolve) => {
      if (!state.flags.minijuegosActivos) {
        // aplicar efectos neutros según tipo en opts.minigame
        const neutral = opts.minigame || null;
        if (neutral === 'memoria') { state.truth = (state.truth||0) + 5; }
        if (neutral === 'simon') { state.truth = (state.truth||0) + 2; state.reputacion = (state.reputacion||0) + 1; }
        if (neutral === 'puzzle') { if (opts.mode === 'truth') state.truth = (state.truth||0) + 10; else state.propaganda = (state.propaganda||0) + 10; }
        if (neutral === 'snake') { state.truth = (state.truth||0) + 4; state.propaganda = (state.propaganda||0) + 2; }
        saveState();
        resolve({ skipped: true });
        return;
      }

      // Crear overlay modal
      const modal = document.createElement('div');
      modal.id = 'minigame-modal';
      modal.style.position = 'fixed';
      modal.style.inset = '0';
      modal.style.display = 'flex';
      modal.style.alignItems = 'center';
      modal.style.justifyContent = 'center';
      modal.style.background = 'rgba(0,0,0,0.8)';
      modal.style.zIndex = 3000;

      const frameWrap = document.createElement('div');
      frameWrap.style.width = 'min(1000px, 94%)';
      frameWrap.style.height = 'min(700px, 86%)';
      frameWrap.style.background = '#000';
      frameWrap.style.border = '6px solid #fff';
      frameWrap.style.boxShadow = '0 12px 0 rgba(0,0,0,0.6)';
      frameWrap.style.position = 'relative';

      const iframe = document.createElement('iframe');
      iframe.src = url;
      iframe.style.width = '100%';
      iframe.style.height = '100%';
      iframe.style.border = '0';
      iframe.setAttribute('allow', 'autoplay;');

      // Botón cerrar
      const closeBtn = document.createElement('button');
      closeBtn.textContent = 'Cerrar (salir)';
      closeBtn.style.position = 'absolute';
      closeBtn.style.right = '8px';
      closeBtn.style.top = '8px';
      closeBtn.style.zIndex = 4000;
      closeBtn.onclick = () => {
        document.body.removeChild(modal);
        resolve({ canceled: true });
      };

      frameWrap.appendChild(iframe);
      frameWrap.appendChild(closeBtn);
      modal.appendChild(frameWrap);
      document.body.appendChild(modal);

      // Enviar contexto al iframe poco después de insertarlo (si se proporcionó)
      try {
        const contextoPayload = opts && (opts.contexto || opts.context || opts.contextText);
        if (contextoPayload) {
          // esperar a que el iframe cargue un poco
          setTimeout(() => {
            try {
              iframe.contentWindow.postMessage({ contextText: contextoPayload }, '*');
            } catch (e) { /* ignore */ }
          }, 200);
        }
      } catch (e) { /* ignore */ }

      // Listener temporal para recibir el resultado
      function onMsg(e) {
        if (!e.data || !e.data.minigameResult) return;
        try {
          applyMinigamePayload(e.data.payload || {});
        } catch (err) { console.warn('Engine launchMinigame apply error', err); }
        // limpiar
        window.removeEventListener('message', onMsg);
        try { if (modal && modal.parentElement) modal.parentElement.removeChild(modal); } catch (err) {}
        saveState();
        resolve(e.data.payload || {});
      }

      window.addEventListener('message', onMsg, false);
    });
  }

  function renderDialogue(text) {
    // Limpia opciones visibles
    DOM.choices.innerHTML = "";
    // Aplica clase para animación de diálogo
    DOM.dialogueBox.classList.remove("dialogue-appear");
    void DOM.dialogueBox.offsetWidth; // reflow
    DOM.dialogueBox.classList.add("dialogue-appear");

    // Ocultar icono de next mientras escribe
    showDialogueNextIcon(false);

    // Detener cualquier lectura previa y leer la línea actual (si hay TTS)
    if (window.TTS && typeof window.TTS.stop === 'function') {
      try { window.TTS.stop(); } catch (e) { /* ignore */ }
    }
    if (window.TTS && typeof window.TTS.speak === 'function') {
      try { window.TTS.speak(text); } catch (e) { console.warn('Engine: TTS.speak error', e); }
    }

    // Si existe implementación externa (dialogue.js), delegar la escritura a ella
    if (typeof window.writeText === 'function') {
      console.debug('Engine: delegando escritura a window.writeText (long=', (text||'').length, ')');
      try {
        window.writeText(text, () => {
          // cuando termine, mostrar next
          console.debug('Engine: callback de window.writeText completado');
          showDialogueNextIcon(true);
        });
      } catch (e) {
        console.warn('Engine: error delegando writeText:', e);
        // fallback interno
        typeWriter(text);
      }
    } else {
      // Escribir con tipo máquina interno
      console.debug('Engine: usando typeWriter interno (long=', (text||'').length, ')');
      typeWriter(text);
    }
  }

  function typeWriter(text) {
    // Si ya estaba tipeando, cancelar
    if (isTyping && currentTypeResolve) {
      // Forzar mostrar texto completo
      cancelTyping();
      return;
    }

    isTyping = true;
    DOM.dialogueText.textContent = "";
    let i = 0;
    const speed = CONFIG.typeSpeed;

    return new Promise((resolve) => {
      console.debug('Engine.typeWriter: starting internal typing (len=', (text||'').length, ', speed=', speed, ')');
      currentTypeResolve = resolve;
      typingTimer = setInterval(() => {
        const char = text.charAt(i);
        DOM.dialogueText.textContent += char;
        i++;
        if (i >= text.length) {
          clearInterval(typingTimer);
          typingTimer = null;
          isTyping = false;
          currentTypeResolve = null;
          showDialogueNextIcon(true);
          console.debug('Engine.typeWriter: finished internal typing');
          resolve();
        }
      }, speed);
    });
  }

  function cancelTyping() {
    if (!isTyping) return;
    console.debug('Engine.cancelTyping: cancelling internal typing');
    clearInterval(typingTimer);
    isTyping = false;
    // Mostrar texto completo inmediatamente
    const scene = window.scenes[state.currentScene];
    const text = (scene && scene.dialogue && scene.dialogue[state.dialogueIndex]) || "";
    DOM.dialogueText.textContent = text;
    // Detener TTS al forzar mostrar texto completo
    if (window.TTS && typeof window.TTS.stop === 'function') {
      try { window.TTS.stop(); } catch (e) { /* ignore */ }
    }
    showDialogueNextIcon(true);
    if (currentTypeResolve) {
      currentTypeResolve();
      currentTypeResolve = null;
    }
  }

  function showDialogueNextIcon(show) {
    DOM.dialogueNext.style.visibility = show ? "visible" : "hidden";
  }

  /* =========================
     AVANZAR (click en diálogo) O manejar el next
     ========================= */

  async function handleAdvanceClick() {
    // Si el juego ya terminó y se mostró el resultado, no permitimos avanzar
    if (state.ended) return;
    // Si se está tipeando (interno) o escribiendo (externo) => saltar
    if (isTyping || (window && window.isWriting)) {
      // detener TTS cuando el usuario salta/skip
      if (window.TTS && typeof window.TTS.stop === 'function') {
        try { window.TTS.stop(); } catch (e) { /* ignore */ }
      }
      if (isTyping) {
        cancelTyping();
      } else if (typeof window.skipText === 'function') {
        try { window.skipText(); } catch (e) { console.warn('Engine: skipText error', e); }
      }
      return;
    }

    const scene = window.scenes[state.currentScene];
    if (!scene) return;

    // Si la escena tiene más líneas de diálogo, avanzar índice
    const nextIndex = state.dialogueIndex + 1;
    if (scene.dialogue && nextIndex < scene.dialogue.length) {
      state.dialogueIndex = nextIndex;
      renderDialogue(scene.dialogue[state.dialogueIndex]);
      return;
    }

    // Si no quedan diálogos, mostrar elecciones o ir a next automático
    // Antes de renderizar elecciones, si la escena definió onEnter y aún no se ejecutó,
    // lo ejecutamos aquí (esto permite que el jugador lea la escena primero)
    try {
      const hookKey = 'onEnter:' + state.currentScene;
      if (typeof scene.onEnter === 'function' && !state.flags[hookKey]) {
        // marcaremos la ejecución para no repetirla
        state.flags[hookKey] = true;
        const res = scene.onEnter.call(null, { state, launchMinigame: window.launchMinigame });
        if (res && typeof res.then === 'function') await res;
      }
    } catch (e) {
      console.warn('Engine: error running onEnter for', state.currentScene, e);
    }

    renderChoicesForScene(scene);
  }

  /* =========================
     RENDERIZAR OPCIONES / ELECCIONES
     ========================= */

  function renderChoicesForScene(scene) {
    DOM.choices.innerHTML = "";
    showDialogueNextIcon(false);

    // Si la escena define forcedNext (navegar sin opciones)
    if (scene.choices && scene.choices.length > 0) {
      // Mostrar opciones
      scene.choices.forEach((choice, index) => {
        const btn = document.createElement("button");
        btn.className = "choice-btn choice-appear";
        btn.innerHTML = `<strong>${index + 1}.</strong> ${choice.text}`;
        btn.addEventListener("click", () => {
          applyChoice(choice);
        });
        DOM.choices.appendChild(btn);
        // pequeñas pausas para animación escalonada
        btn.style.animationDelay = `${index * 80}ms`;
      });
    } else if (scene.next) {
      // No hay opciones: escena tiene next automático
      // Si next apunta a una escena válida, navegamos; si no, mostramos resultado
      wait(300).then(() => {
        if (window.scenes && window.scenes[scene.next]) {
          goToScene(scene.next);
        } else {
          console.warn('Engine: next apunta a escena no encontrada, mostrando resultado en su lugar', scene.next);
          showResult();
        }
      });
    } else {
      // No choices and no next: final de rama
      // Mostrar botón "Continuar" que abre la pantalla de resultados
      const btn = document.createElement("button");
      btn.className = "choice-btn";
      btn.textContent = "Continuar";
      btn.addEventListener("click", () => {
        // Mostrar pantalla de resultado / ending
        showResult();
      });
      DOM.choices.appendChild(btn);
    }
  }

  /* =========================
     APLICAR EFECTOS DE UNA ELECCIÓN
     ========================= */

  function applyChoice(choice) {
    // choice puede tener: next, effect: { v: number, p: number, route: 'A'/'B'/'C' }
    if (choice.effect) {
      if (typeof choice.effect.v === "number") {
        state.truth = clamp(state.truth + choice.effect.v, -9999, 9999);
      }
      if (typeof choice.effect.p === "number") {
        state.propaganda = clamp(state.propaganda + choice.effect.p, -9999, 9999);
      }
      if (choice.effect.route) {
        // permitir setear route si existe
        state.route = choice.effect.route;
      }
    }

    // Si la elección tiene una propiedad 'setRoute' por compatibilidad
    if (choice.setRoute) state.route = choice.setRoute;

    // Si la elección tiene un callback (función) la ejecutamos
    if (typeof choice.onChoose === "function") {
      try { choice.onChoose(state); } catch (e) { console.warn(e); }
    }

    // Actualizar HUD visual
    updateHUD();

    // Guardar
    saveState();

    // Ir a siguiente escena
    const next = choice.next || choice.goto || null;
    if (next) {
      if (window.scenes && window.scenes[next]) {
        goToScene(next);
      } else {
        // si next es falso o apunta fuera, considerarlo final
        console.warn('Engine.applyChoice: next no encontrado, mostrando resultado', next);
        showResult();
      }
    } else {
      // Si la elección no especifica next, intentamos cerrar la escena actual
      const scene = window.scenes[state.currentScene];
      // si escena tiene nextAfterChoice...
      if (scene && scene.nextAfterChoice) {
        goToScene(scene.nextAfterChoice);
      } else {
        // fallback: limpiar opciones
        DOM.choices.innerHTML = "";
      }
    }
  }

  /* =========================
     NAVEGACIÓN: ir a escena
     ========================= */

  function goToScene(sceneId) {
    // Guardar en historial y cargar
    loadScene(sceneId);
  }

  /* =========================
     HUD / Actualización visual
     ========================= */

  function updateHUD() {
    DOM.truth.textContent = state.truth;
    DOM.propaganda.textContent = state.propaganda;

    // También podemos colorear indicadores según valores
    const tEl = DOM.truth.parentElement;
    const pEl = DOM.propaganda.parentElement;
    // Color simple: si truth > propaganda -> tintado plateado, viceversa dorado
    if (state.truth > state.propaganda) {
      tEl.style.background = "rgba(10,20,40,0.6)";
      pEl.style.background = "rgba(50,10,0,0.4)";
    } else if (state.propaganda > state.truth) {
      pEl.style.background = "rgba(40,30,10,0.6)";
      tEl.style.background = "rgba(10,10,20,0.4)";
    } else {
      tEl.style.background = "rgba(0,0,0,0.35)";
      pEl.style.background = "rgba(0,0,0,0.35)";
    }
  }

  /* =========================
     RESULT / ENDING
     ========================= */

  function showResult() {
    // Detener TTS y cualquier video
    try { if (window.TTS && typeof window.TTS.stop === 'function') window.TTS.stop(); } catch (e) {}
    try { if (DOM.sceneVideo) { DOM.sceneVideo.pause(); } } catch (e) {}

    // Marcar estado terminado para bloquear entradas posteriores
    state.ended = true;

    // Ocultar elementos de escena para mostrar una pantalla negra retro
    try { if (DOM.sceneImg) DOM.sceneImg.style.display = 'none'; } catch (e) {}
    try { if (DOM.sceneVideo) DOM.sceneVideo.style.display = 'none'; } catch (e) {}
    try { if (DOM.dialogueBox) DOM.dialogueBox.style.display = 'none'; } catch (e) {}

    // Calcular ganador y decidir ending según umbrales
    const t = state.truth || 0;
    const p = state.propaganda || 0;
    const r = state.reputacion || 0;
    let title = '';
    let message = '';
    let endingKey = null;

    if (p >= 60) {
      endingKey = 'ENDING_A';
      title = 'PROPAGANDA';
      message = 'La propaganda ganó. La imagen brilló mientras la verdad fue silenciada.';
    } else if (t >= 60) {
      endingKey = 'ENDING_C';
      title = 'VERDAD';
      message = 'La verdad ganó. Tus decisiones privilegiaron memoria y justicia.';
    } else if (r >= 40 && t >= 30) {
      endingKey = 'ENDING_C';
      title = 'VERDAD';
      message = 'La verdad prevaleció respaldada por reputación y coraje.';
    } else {
      // fallback por comparación simple
      if (t > p) {
        endingKey = 'ENDING_C';
        title = 'VERDAD';
        message = 'La verdad ganó. Tus decisiones privilegiaron memoria y justicia.';
      } else if (p > t) {
        endingKey = 'ENDING_A';
        title = 'PROPAGANDA';
        message = 'La propaganda ganó. La imagen brilló mientras la verdad fue silenciada.';
      } else {
        endingKey = 'ENDING_B';
        title = 'EMPATE';
        message = 'Estado neutro. Ni la verdad ni la propaganda dominaron completamente.';
      }
    }

    if (DOM.resultTitle) DOM.resultTitle.textContent = title;
    if (DOM.resultMessage) DOM.resultMessage.textContent = message;

    // Mostrar overlay
    if (DOM.resultScreen) DOM.resultScreen.style.display = 'flex';

    // Ocultar choices/dialogue next
    if (DOM.choices) DOM.choices.style.display = 'none';
    if (DOM.dialogueNext) DOM.dialogueNext.style.visibility = 'hidden';

    // Handlers de botones
    if (DOM.resultRestart) {
      DOM.resultRestart.onclick = () => {
        // Borrar save y reiniciar
        try { localStorage.removeItem(CONFIG.autoSaveKey); } catch (e) {}
        window.location.href = 'game.html';
      };
    }
    if (DOM.resultMenu) {
      DOM.resultMenu.onclick = () => {
        window.location.href = 'index.html';
      };
    }

    // Añadir botón para ver el epílogo narrativo (ir a escena ENDING_X)
    try {
      const actions = qs('result-actions');
      if (actions) {
        // eliminar previo si existe
        const prev = document.getElementById('result-epilogue');
        if (prev) prev.parentElement.removeChild(prev);
        const btn = document.createElement('button');
        btn.id = 'result-epilogue';
        btn.className = 'menu-btn';
        btn.textContent = 'Créditos';
        btn.onclick = () => {
          // mostrar modal de créditos sin salir de la pantalla de resultado
          try {
            if (typeof window.showCredits === 'function') {
              window.showCredits();
            } else {
              // fallback: si no existe, abrir epílogo como antes
              hideResult();
              if (endingKey && window.scenes && window.scenes[endingKey]) {
                state.ended = false;
                goToScene(endingKey);
              }
            }
          } catch (e) { console.warn('Engine: showCredits error', e); }
        };
        actions.appendChild(btn);
      }
    } catch (e) { /* ignore */ }
  }

  function hideResult() {
    if (DOM.resultScreen) DOM.resultScreen.style.display = 'none';
    if (DOM.choices) DOM.choices.style.display = '';
    if (DOM.dialogueNext) DOM.dialogueNext.style.visibility = 'visible';
    try { if (DOM.sceneImg) DOM.sceneImg.style.display = ''; } catch (e) {}
    try { if (DOM.sceneVideo) DOM.sceneVideo.style.display = ''; } catch (e) {}
    try { if (DOM.dialogueBox) DOM.dialogueBox.style.display = ''; } catch (e) {}
    // permitir que el juego continúe si se oculta la pantalla de resultado
    state.ended = false;
  }

  /* =========================
     GUARDADO / CARGA (localStorage)
     ========================= */

  function saveState() {
    if (!CONFIG.enableAutoSave) return;
    try {
      const copy = JSON.parse(JSON.stringify(state));
      localStorage.setItem(CONFIG.autoSaveKey, JSON.stringify(copy));
    } catch (err) {
      console.warn("Engine: saveState error:", err);
    }
  }

  function clearSave() {
    localStorage.removeItem(CONFIG.autoSaveKey);
  }

  /* =========================
     UTIL: retroceder escena
     ========================= */

  function goBack() {
    if (state.history && state.history.length > 0) {
      const prev = state.history.pop();
      loadScene(prev, { skipHistory: true });
    } else {
      console.warn("Engine: no hay historial para retroceder");
    }
  }

  /* =========================
     API pública
     ========================= */

  return {
    init,
    goToScene,
    loadScene,
    applyChoice,
    saveState,
    clearSave,
    goBack,
    showResult,
    hideResult,
    getState: () => JSON.parse(JSON.stringify(state)),
    onSceneChange: (cb) => { if (typeof cb === "function") onSceneChangeCallbacks.push(cb); }
  };

})(); // fin ENGINE módulo

/* =========================
   Inicialización automática
   ========================= */
// Si quieres inicializar desde aquí, descomenta:
window.addEventListener("DOMContentLoaded", () => {
  // Espera que scenes.js esté definido
  if (!window.scenes) {
    console.warn("Engine: 'scenes' no encontrado en window.scenes. Inicializar manualmente con ENGINE.init()");
    return;
  }
  ENGINE.init();
});


/* __________________________________________________________ */ 

