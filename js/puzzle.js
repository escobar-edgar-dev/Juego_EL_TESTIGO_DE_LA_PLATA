(function(){
    // Restauración: puzzle numérico (8-puzzle) con integración narrativa mínima
    // Estado del juego
    // Representamos el tablero como un array de 9 números. 
    // 1-8 son las fichas, 0 es el espacio vacío.
    let boardState = [1,2,3,4,5,6,7,8,0];
    const solvedState = [1,2,3,4,5,6,7,8,0];
    let moveCount = 0;
    let isGameActive = true;
    let puzzleTime = 40;
    let puzzleInterval = null;

    // Elementos DOM (se asume que existen en el HTML original)
    const boardElement = () => document.getElementById('board');
    const movesElement = () => document.getElementById('moves');
    const winMessage = () => document.getElementById('win-message');
    const loseMessage = () => document.getElementById('lose-message');
    const timerElement = () => document.getElementById('puzzle-timer');

    // Leer params narrativos
    function getQueryParam(name){ const p = new URLSearchParams(window.location.search); return p.get(name); }

    // Reproduce texto usando wrapper TTS si existe, o SpeechSynthesis como fallback
    function speakText(text){
        if(!text) return;
        try{
            if(window.TTS && typeof window.TTS.speak === 'function'){
                window.TTS.speak(text);
                return;
            }
        }catch(e){ /* continue to fallback */ }

        try{
            if('speechSynthesis' in window){
                const utter = new SpeechSynthesisUtterance(text);
                speechSynthesis.cancel();
                speechSynthesis.speak(utter);
            }
        }catch(e){ /* ignore speech failures */ }
    }

    // Pequeño chime para acompañar la voz (no altera lógica del juego)
    function playChime(){
        try{
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if(!Ctx) return;
            const ac = new Ctx();
            const o = ac.createOscillator();
            const g = ac.createGain();
            o.type = 'sine';
            o.frequency.value = 880;
            g.gain.value = 0.0001;
            o.connect(g); g.connect(ac.destination);
            // ramp a small click -> tone
            const now = ac.currentTime;
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
            o.start(now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
            setTimeout(()=>{ try{ o.stop(); ac.close(); }catch(e){} }, 400);
        }catch(e){ /* ignore audio errors */ }
    }
    function initGame(){
        boardState = [...solvedState];
        moveCount = 0;
        isGameActive = true;
        if(movesElement()) movesElement().innerText = moveCount;
        if(winMessage()) winMessage().style.display = 'none';

        // reset timer
        puzzleTime = 40;
        if(timerElement()) timerElement().innerText = puzzleTime;
        if(puzzleInterval) { clearInterval(puzzleInterval); puzzleInterval = null; }
        puzzleInterval = setInterval(() => {
            puzzleTime--;
            if(timerElement()) timerElement().innerText = puzzleTime;
            if(puzzleTime <= 0) {
                clearInterval(puzzleInterval); puzzleInterval = null;
                handleTimeoutLoss();
            }
        }, 1000);

        shuffleBoard();
        renderBoard();
    }

    function shuffleBoard(){
        for(let i=0;i<150;i++){
            const emptyIndex = boardState.indexOf(0);
            const neighbors = getNeighbors(emptyIndex);
            const randomNeighbor = neighbors[Math.floor(Math.random()*neighbors.length)];
            [boardState[emptyIndex], boardState[randomNeighbor]] = [boardState[randomNeighbor], boardState[emptyIndex]];
        }
    }

    function getNeighbors(index){
        const neighbors = [];
        const row = Math.floor(index/3);
        const col = index%3;
        if(row>0) neighbors.push(index-3);
        if(row<2) neighbors.push(index+3);
        if(col>0) neighbors.push(index-1);
        if(col<2) neighbors.push(index+1);
        return neighbors;
    }

    function renderBoard(){
        const board = boardElement(); if(!board) return;
        board.innerHTML = '';
        boardState.forEach((number,index)=>{
            const tile = document.createElement('div');
            tile.classList.add('tile');
            if(number === 0){ tile.classList.add('empty'); }
            else { tile.innerText = number; tile.onclick = ()=> handleTileClick(index); }
            board.appendChild(tile);
        });
        if(movesElement()) movesElement().innerText = moveCount;
    }

    function handleTileClick(index){
        if(!isGameActive) return;
        const emptyIndex = boardState.indexOf(0);
        if(isNeighbor(index, emptyIndex)){
            [boardState[index], boardState[emptyIndex]] = [boardState[emptyIndex], boardState[index]];
            moveCount++;
            renderBoard();
            checkWin();
        }
    }

    function isNeighbor(i1,i2){
        const r1 = Math.floor(i1/3), c1 = i1%3; const r2 = Math.floor(i2/3), c2 = i2%3;
        return (Math.abs(r1-r2) + Math.abs(c1-c2)) === 1;
    }

    function checkWin(){
        if(boardState.toString() === solvedState.toString()){
            isGameActive = false;
            // stop timer
            if(puzzleInterval) { clearInterval(puzzleInterval); puzzleInterval = null; }
            setTimeout(()=>{
                if(winMessage()) winMessage().style.display = 'block';
                // notificar al padre con el modo si existe
                try{
                    const mode = getQueryParam('mode') || 'propaganda';
                    parent.postMessage({ minigameResult: true, payload: { minigame: 'puzzle', solved: true, mode: mode, moves: moveCount, threshold: 150 } }, '*');
                }catch(e){ /* ignore */ }
            }, 200);
        }
    }

    function handleTimeoutLoss(){
        isGameActive = false;
        // mostrar mensaje de derrota
        try{ if(loseMessage()) loseMessage().style.display = 'block'; }catch(e){}
        try{
            const mode = getQueryParam('mode') || 'propaganda';
            parent.postMessage({ minigameResult: true, payload: { minigame: 'puzzle', solved: false, mode: mode, moves: moveCount, timeout: true } }, '*');
        }catch(e){}
    }

    function closeWinMessage(){ initGame(); }

    function closeLoseMessage(){
        try{ if(loseMessage()) loseMessage().style.display = 'none'; }catch(e){}
        initGame();
    }

    window.onload = function(){
        const ctxEl = document.getElementById('context-display');

        // Intentar leer contextText desde querystring, localStorage o mensaje del padre
        let ctxText = getQueryParam('contextText') || localStorage.getItem('contextText') || '';
        if(ctxEl && ctxText) ctxEl.textContent = ctxText;

        // Si no hay contextText, usar un texto corto según el modo para acompañar la escena
        const mode = getQueryParam('mode') || 'propaganda';
        const fallbackText = mode === 'truth'
            ? 'ENSAMBLANDO REALIDAD: Reordena el lienzo para revelar lo que se oculta.'
            : 'ENSAMBLANDO PROPAGANDA: Reacomoda las partes para componer la imagen deseada.';

        // Reproducir chime y voz si hay texto
        const speakCandidate = ctxText || fallbackText;
        if(speakCandidate){
            try{ playChime(); }catch(e){}
            try{ speakText(speakCandidate); }catch(e){}
        }

        // Escuchar mensajes del padre (engine) para recibir contextText si se envía por postMessage
        window.addEventListener('message', function(ev){
            try{
                const data = ev && ev.data;
                if(!data) return;
                // aceptar estructura flexible: { contextText: '...', minigameInit: true }
                if(data.contextText && typeof data.contextText === 'string'){
                    ctxText = data.contextText;
                    try{ localStorage.setItem('contextText', ctxText); }catch(e){}
                    if(ctxEl) ctxEl.textContent = ctxText;
                    // acompañamiento sonoro cuando llega contexto
                    playChime();
                    speakText(ctxText);
                }
            }catch(e){ /* ignore message handler errors */ }
        });

        initGame();
    };

    // Exponer funciones globales esperadas por el HTML (initGame, closeWinMessage)
    window.initGame = initGame;
    window.closeWinMessage = closeWinMessage;
    window.closeLoseMessage = closeLoseMessage;

})();