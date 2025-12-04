

        (function(){
            // utilidades
            function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
            function typeWriter(text, el, speed=22){
                return new Promise(resolve=>{
                    let i=0; el.textContent = '';
                    (function write(){ if(i < text.length){ el.textContent += text.charAt(i++); setTimeout(write, speed);} else resolve(); })();
                });
            }

            // audio (creado en el primer gesto)
            let audioCtx = null;
            function ensureAudio(){
                if(audioCtx) return audioCtx;
                try{ audioCtx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ audioCtx = null; }
                return audioCtx;
            }
            function playToneForIndex(i){
                const ctx = ensureAudio(); if(!ctx) return;
                if (ctx.state === 'suspended') try{ ctx.resume(); }catch(e){}
                const tones = [261.63,329.63,392.00,523.25];
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'sine'; o.frequency.value = tones[i];
                o.connect(g); g.connect(ctx.destination);
                g.gain.setValueAtTime(0.12, ctx.currentTime);
                o.start(); setTimeout(()=>{ try{ o.stop(); }catch(e){} }, 220);
            }

            // para reintentar hablar el contextText si el navegador bloqueó TTS hasta interacción
            let pendingContextText = null;
            function trySpeakOnce(text){
                if(!text) return;
                try{
                    // preferir wrapper global si existe
                    if(window.TTS && typeof window.TTS.speak === 'function'){
                        try{ window.TTS.speak(text); pendingContextText = null; return; }catch(e){ /* fallback below */ }
                    }
                    if(typeof speechSynthesis !== 'undefined'){
                        const u = new SpeechSynthesisUtterance(text);
                        u.lang = 'es-ES'; u.rate = 0.95; u.pitch = 0.95; u.volume = 1.0;
                        try{ speechSynthesis.cancel(); speechSynthesis.speak(u); pendingContextText = null; }catch(e){ pendingContextText = text; }
                    }
                }catch(e){ pendingContextText = text; }
            }

            // estado
            let pattern = [], playerPattern = [], level = 1, playing = false;
            let timeouts = [];
            function clearAllTimeouts(){ timeouts.forEach(t=>clearTimeout(t)); timeouts = []; }

            // DOM helpers
            function el(id){ return document.getElementById(id); }

            async function startRound(){
                pattern.push(Math.floor(Math.random()*4));
                await playSequence();
            }

            async function highlightButton(i, duration=420){
                const btn = el('btn-'+i); if(!btn) return;
                btn.classList.add('active'); playToneForIndex(i);
                await sleep(duration);
                btn.classList.remove('active');
                await sleep(120);
            }

            async function playSequence(){
                playing = true; const ctxEl = el('context-display');
                for(const s of pattern){ await highlightButton(s); await sleep(250); }
                playing = false; if(el('current-step')) el('current-step').innerText = pattern.length;
                playerPattern = [];
            }

            function onPlayerClick(i){
                if(playing) return;
                playerPattern.push(i);
                const idx = playerPattern.length - 1;
                playToneForIndex(i);
                const btn = el('btn-'+i); if(btn){ btn.classList.add('active'); setTimeout(()=>btn.classList.remove('active'), 180); }

                if(pattern[idx] !== i){
                    // Fin inmediato al primer error
                    const ctxEl = el('context-display'); if(ctxEl){ ctxEl.textContent = "> ERROR: SEÑAL INCORRECTA."; ctxEl.classList.add('error'); }
                    setTimeout(()=>{ if(ctxEl) ctxEl.classList.remove('error'); }, 900);
                    onDefeat();
                    return;
                }

                if(playerPattern.length === pattern.length){
                    // ciclo completado correctamente: aumentar nivel y notificar al padre
                    level++;
                    if(el('level')) el('level').innerText = level;
                    if(el('current-step')) el('current-step').innerText = pattern.length;
                    try {
                        const payload = { minigame: 'simon', result: 'cycle_success', level: level, patternLength: pattern.length };
                        parent.postMessage({ minigameProgress:true, payload }, '*');
                    } catch(e){ /* ignore */ }
                    // continuar con siguiente ronda
                    setTimeout(()=> startRound(), 700);
                }
            }

            function onVictory(){
                const ctxEl = el('context-display'); if(ctxEl){ ctxEl.textContent = "> PATRÓN DESCIFRADO. PROCEDER CON PRECAUCIÓN."; ctxEl.style.color = 'var(--primario)'; }
                const payload = { minigame: 'simon', result: 'pattern_decoded', level: level };
                try { parent.postMessage({ minigameResult:true, payload }, '*'); } catch(e){}
                // leave modal open — engine will close it
            }

            function onDefeat(){
                const ctxEl = el('context-display'); if(ctxEl){ ctxEl.textContent = "> ERROR: SEÑAL CONFUSA. ADVERTENCIA DE PELIGRO."; ctxEl.classList.add('error'); }
                // notificar al padre que hubo un fallo (fin del minijuego)
                try { parent.postMessage({ minigameResult:true, payload: { minigame:'simon', result:'defeat', level } }, '*'); } catch(e){}

                const rb = el('restart-btn'); if(rb){ rb.style.display = 'inline-block'; rb.onclick = () => {
                    // reiniciar localmente si el jugador quiere intentarlo de nuevo
                    pattern = []; playerPattern = []; level = 1;
                    if(el('fails')) el('fails').innerText = 0; if(el('level')) el('level').innerText = level; if(el('current-step')) el('current-step').innerText = 0;
                    rb.style.display = 'none'; if(ctxEl) { ctxEl.classList.remove('error'); ctxEl.textContent = '> REINICIANDO SECUENCIA...'; }
                    setTimeout(()=> startRound(), 700);
                }; }
            }

            // setup DOM and buttons
            function setupButtons(){
                const grid = el('simon-grid'); if(!grid) return;
                // If HTML already contains buttons (circular layout), keep them; otherwise create
                const existing = grid.querySelectorAll('button.btn');
                if(existing.length < 4){
                    grid.innerHTML = '';
                    for(let i=0;i<4;i++){
                        const b = document.createElement('button');
                        b.id = 'btn-'+i; b.className = 'btn'; b.setAttribute('aria-label','sensor '+(i+1)); b.tabIndex = 0;
                        b.addEventListener('click', ()=> onPlayerClick(i));
                        b.addEventListener('keydown', (e)=>{ if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlayerClick(i); }});
                        b.addEventListener('touchstart', (e)=>{ e.preventDefault(); onPlayerClick(i); });
                        grid.appendChild(b);
                    }
                } else {
                    // attach handlers
                    existing.forEach((b, i)=>{
                        b.id = b.id || ('btn-'+i);
                        b.addEventListener('click', ()=> onPlayerClick(i));
                        b.addEventListener('keydown', (e)=>{ if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlayerClick(i); }});
                        b.addEventListener('touchstart', (e)=>{ e.preventDefault(); onPlayerClick(i); });
                    });
                }
            }

            // load contextText
            async function loadContext(){
                const params = new URLSearchParams(window.location.search);
                const contextText = params.get('contextText') || localStorage.getItem('contextText') || 'EL CÓDIGO DE LA PUERTA: Alguien toca con un patrón oculto. Escucha y repite la secuencia para descifrar sus intenciones.';
                const ctxEl = el('context-display'); if(ctxEl) await typeWriter(contextText, ctxEl, 20);
                // Intentar reproducción TTS del contexto (puede necesitar interacción)
                try{
                    trySpeakOnce(contextText);
                }catch(e){ pendingContextText = contextText; }
            }

            // reintentar al primer gesto del usuario: resume audioContext y speak pending text
            function onFirstInteraction(){
                try{ const ctx = ensureAudio(); if(ctx && ctx.state === 'suspended') ctx.resume(); }catch(e){}
                if(pendingContextText){ trySpeakOnce(pendingContextText); pendingContextText = null; }
                document.removeEventListener('pointerdown', onFirstInteraction);
                document.removeEventListener('touchstart', onFirstInteraction);
            }

            // init
            document.addEventListener('DOMContentLoaded', async ()=>{
                try{ setupButtons(); await loadContext();
                    // start first round shortly
                    setTimeout(()=> startRound(), 600);
                }catch(e){ console.warn('simon init error', e); }
            });

            document.addEventListener('pointerdown', onFirstInteraction);
            document.addEventListener('touchstart', onFirstInteraction, {passive:true});

            // cleanup
            window.addEventListener('beforeunload', ()=>{ clearAllTimeouts(); try{ if(audioCtx) audioCtx.close(); }catch(e){} });

        })();

 