// js/tts.js
// Módulo simple para TTS usando Web Speech API (navegador)
(function(){
  const TTS = {
    speaking: false,
    // opciones configurables
    options: {
      enabled: true,
      gender: 'system', // 'system' | 'male' | 'female'
      rate: 1.0,
      pitch: 1.0,
      volume: 1.0,
      lang: 'es-ES'
    },
    preferredNameHint: 'Spanish',

    _getVoice() {
      const voices = (typeof speechSynthesis !== 'undefined') ? speechSynthesis.getVoices() : [];
      if (!voices || voices.length === 0) return null;
      const langPref = (this.options.lang || 'es-ES').slice(0,2).toLowerCase();

      // Heurística simple para preferir voces masculinas/femeninas por fragmentos de nombre
      const maleNames = ['Carlos','Juan','Diego','Jorge','Enrique','Francisco','Miguel','Antonio','Pablo','David','Pedro','Luis','Manuel'];
      const femaleNames = ['Lucia','Laura','Maria','Isabella','Sofia','Ana','Marta','Carmen','Rosa','Elena','Clara','Isabel'];

      // Filtrar por idioma primero
      let candidates = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith(langPref));
      if (candidates.length === 0) candidates = voices.slice();

      // Si el usuario pidió gender específico, intentar matchear por nombre
      if (this.options.gender === 'male') {
        let v = candidates.find(vv => maleNames.some(n => vv.name && vv.name.includes(n)));
        if (v) return v;
      } else if (this.options.gender === 'female') {
        let v = candidates.find(vv => femaleNames.some(n => vv.name && vv.name.includes(n)));
        if (v) return v;
      }

      // Fallback: buscar por hint en el nombre
      let v = candidates.find(vv => vv.name && vv.name.includes(this.preferredNameHint));
      if (v) return v;

      // Último recurso: primera candidate
      return candidates[0] || null;
    },

    // Permite ajustar opciones desde el menú
    setOptions(opts = {}) {
      this.options = Object.assign({}, this.options, opts);
      this.options.rate = typeof this.options.rate === 'number' ? this.options.rate : 1.0;
      // actualizar bandera enabled
      try { this.options.enabled = !!this.options.enabled; } catch (e) { this.options.enabled = true; }
    },

    speak(text, opts = {}) {
      if (!this.options.enabled) return;
      if (!text || typeof SpeechSynthesisUtterance === 'undefined') return;

      // Cancel previo
      try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }

      // guardar la última petición para reintentar tras interacción del usuario
      try { this._lastRequested = text; this._replayed = false; } catch(e){}

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = opts.lang || this.options.lang || 'es-ES';
      utter.rate = typeof opts.rate === 'number' ? opts.rate : this.options.rate;
      utter.pitch = typeof opts.pitch === 'number' ? opts.pitch : this.options.pitch;
      utter.volume = typeof opts.volume === 'number' ? opts.volume : this.options.volume;

      // Intentar seleccionar voz adecuada
      const voice = this._getVoice();
      if (voice) utter.voice = voice;

      this.speaking = true;

      utter.onend = () => { this.speaking = false; };
      utter.onerror = (e) => { console.warn('TTS: onerror', e); this.speaking = false; };

      try {
        speechSynthesis.speak(utter);
      } catch (e) {
        console.warn('TTS: speak error', e);
        this.speaking = false;
      }
    },

    stop() {
      try {
        speechSynthesis.cancel();
      } catch (e) { /* ignore */ }
      this.speaking = false;
    }
  };

  // Exponer globalmente
  window.TTS = TTS;

  // Inicializar opciones desde localStorage si existen
  try {
    const prefEnabled = localStorage.getItem('etp_tts_enabled');
    const prefGender = localStorage.getItem('etp_tts_gender');
    const prefRate = localStorage.getItem('etp_tts_rate');
    const opts = {};
    if (prefEnabled !== null) opts.enabled = prefEnabled === '1';
    if (prefGender) opts.gender = prefGender;
    if (prefRate) opts.rate = parseFloat(prefRate) || 1.0;
    TTS.setOptions(opts);
  } catch (e) { /* ignore */ }

  // Intentar refrescar voces cuando estén disponibles en el navegador
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.onvoiceschanged = () => {
      // noop — solo asegúranos de que getVoices() esté poblado
      console.debug('TTS: voices changed, count=', speechSynthesis.getVoices().length);
    };
  }

  // Reintentar hablar la última petición TTS tras la primera interacción del usuario
  (function setupFirstInteractionReplay(){
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    function onFirst(){
      try {
        if (TTS._lastRequested && !TTS._replayed) {
          TTS._replayed = true;
          try { speechSynthesis.cancel(); } catch(e){}
          // reproducir usando la misma API
          const u = new SpeechSynthesisUtterance(TTS._lastRequested);
          u.lang = TTS.options.lang; u.rate = TTS.options.rate; u.pitch = TTS.options.pitch; u.volume = TTS.options.volume;
          const voice = TTS._getVoice(); if (voice) u.voice = voice;
          try { speechSynthesis.speak(u); } catch(e) { /* ignore */ }
        }
      } catch(e){}
      document.removeEventListener('pointerdown', onFirst);
      document.removeEventListener('touchstart', onFirst);
    }
    document.addEventListener('pointerdown', onFirst, { once: true });
    document.addEventListener('touchstart', onFirst, { once: true, passive:true });
  })();
})();
