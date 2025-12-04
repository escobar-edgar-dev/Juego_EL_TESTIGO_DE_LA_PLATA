 const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');
        const scoreElement = document.getElementById('score');
        const highScoreElement = document.getElementById('high-score');
        const overlay = document.getElementById('overlay');
        const statusText = document.getElementById('status-text');

        // Configuración del Juego
        const gridSize = 20; // Tamaño de cada cuadrito
        let tileCount = canvas.width / gridSize; // 20x20
        
        let score = 0;
        let highScore = localStorage.getItem('snakeHighScore') || 0;
        highScoreElement.innerText = highScore;

        let gameInterval;
        let gameSpeed = 100; // Velocidad en ms

        // Variables de la Serpiente
        let snake = [];
        let velocity = { x: 0, y: 0 };
        
        // Comida
        let food = { x: 5, y: 5 };

        // Estado
        let isGameRunning = false;

        // Inicialización
        function init() {
            snake = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]; // Cabeza y cuerpo inicial
            velocity = { x: 0, y: -1 }; // Empieza moviéndose hacia arriba
            score = 0;
            scoreElement.innerText = score;
            placeFood();
        }

        function startGame() {
            init();
            isGameRunning = true;
            overlay.style.display = 'none';
            if (gameInterval) clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
        }

        // --- Diegética: TTS y chime sin alterar la lógica del juego ---
        function getQueryParam(name){ const p = new URLSearchParams(window.location.search); return p.get(name); }

        function speakText(text){
            if(!text) return;
            try{
                if(window.TTS && typeof window.TTS.speak === 'function'){
                    window.TTS.speak(text);
                    return;
                }
            }catch(e){}
            try{
                if('speechSynthesis' in window){
                    const u = new SpeechSynthesisUtterance(text);
                    speechSynthesis.cancel();
                    speechSynthesis.speak(u);
                }
            }catch(e){}
        }

        function playChime(){
            try{
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if(!Ctx) return;
                const ac = new Ctx();
                const o = ac.createOscillator();
                const g = ac.createGain();
                o.type = 'sine'; o.frequency.value = 660;
                g.gain.value = 0.0001;
                o.connect(g); g.connect(ac.destination);
                const now = ac.currentTime;
                g.gain.setValueAtTime(0.0001, now);
                g.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
                o.start(now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
                setTimeout(()=>{ try{ o.stop(); ac.close(); }catch(e){} }, 400);
            }catch(e){}
        }

        // Reproducir un mensaje diegético al cargar el minijuego, según la ruta (mode) o contextText del padre
        window.addEventListener('load', function(){
            try{
                const ctxEl = document.getElementById('status-text'); // overlay text disponible
                let contextText = getQueryParam('contextText') || '';
                const mode = getQueryParam('mode') || '';

                // Mensajes por ruta si no hay contextText
                if(!contextText){
                    if(mode === 'b' || mode === 'B' || mode === 'truth'){
                        contextText = 'Intento respirar, pero todo a mi alrededor se estrecha. Un mismo pensamiento serpentea y crece.';
                    } else if(mode === 'c' || mode === 'C'){
                        contextText = 'Las voces se entrelazan en mi mente; avanzan y buscan lugar. Primero debo ordenar este caos.';
                    }
                }

                if(contextText){
                    try{ playChime(); }catch(e){}
                    try{ speakText(contextText); }catch(e){}
                    // también actualizar el overlay si existe para reforzar la narrativa
                    if(ctxEl) ctxEl.innerText = contextText;
                }
            }catch(e){}
        });

        // Escuchar mensajes del padre para recibir contextText dinámico
        window.addEventListener('message', function(ev){
            try{
                const data = ev && ev.data;
                if(!data) return;
                if(data.contextText && typeof data.contextText === 'string'){
                    try{ playChime(); }catch(e){}
                    try{ speakText(data.contextText); }catch(e){}
                    if(document.getElementById('status-text')) document.getElementById('status-text').innerText = data.contextText;
                }
            }catch(e){}
        });

        function gameLoop() {
            update();
            draw();
        }

        function update() {
            // Mover la cabeza
            const head = { x: snake[0].x + velocity.x, y: snake[0].y + velocity.y };

            // 1. Colisión con paredes (Modo "Game Over")
            if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
                gameOver();
                return;
            }

            // 2. Colisión con uno mismo
            for (let i = 0; i < snake.length; i++) {
                if (head.x === snake[i].x && head.y === snake[i].y) {
                    gameOver();
                    return;
                }
            }

            // Añadir nueva cabeza
            snake.unshift(head);

            // 3. Comer comida
            if (head.x === food.x && head.y === food.y) {
                // Puntaje de 1 en 1 por cada comida
                score += 1;
                scoreElement.innerText = score;
                placeFood();
                // Aumentar velocidad ligeramente cada 5 puntos (equivalente a cada 50 antes)
                if (score % 5 === 0 && gameSpeed > 50) {
                    clearInterval(gameInterval);
                    gameSpeed -= 5;
                    gameInterval = setInterval(gameLoop, gameSpeed);
                }
            } else {
                // Si no come, eliminar la cola para mantener el tamaño
                snake.pop();
            }
        }

        function draw() {
            // Limpiar Canvas
            ctx.fillStyle = '#050505'; // Fondo negro profundo
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Dibujar Rejilla (Opcional, para efecto retro)
            ctx.strokeStyle = '#111';
            for(let i=0; i<tileCount; i++) {
                ctx.beginPath();
                ctx.moveTo(i*gridSize, 0);
                ctx.lineTo(i*gridSize, canvas.height);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, i*gridSize);
                ctx.lineTo(canvas.width, i*gridSize);
                ctx.stroke();
            }

            // Dibujar Comida (Efecto Neón Rojo)
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#ff0055';
            ctx.fillStyle = '#ff0055';
            ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize - 2, gridSize - 2);

            // Dibujar Serpiente (Efecto Neón Verde/Azul)
            snake.forEach((part, index) => {
                ctx.shadowBlur = 10;
                if (index === 0) {
                    // Cabeza
                    ctx.shadowColor = '#ffffff';
                    ctx.fillStyle = '#ffffff';
                } else {
                    // Cuerpo
                    ctx.shadowColor = '#00ffcc';
                    ctx.fillStyle = '#00ffcc';
                }
                ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 2, gridSize - 2);
            });

            // Resetear sombras para no afectar otras cosas
            ctx.shadowBlur = 0;
        }

        function placeFood() {
            // Colocar comida en lugar aleatorio que no sea la serpiente
            let valid = false;
            while (!valid) {
                food.x = Math.floor(Math.random() * tileCount);
                food.y = Math.floor(Math.random() * tileCount);

                valid = true;
                for (let part of snake) {
                    if (part.x === food.x && part.y === food.y) {
                        valid = false;
                        break;
                    }
                }
            }
        }

        function gameOver() {
            isGameRunning = false;
            clearInterval(gameInterval);
            
            // Actualizar Récord
            if (score > highScore) {
                highScore = score;
                localStorage.setItem('snakeHighScore', highScore);
                highScoreElement.innerText = highScore;
                statusText.innerText = "¡NUEVO RÉCORD!";
            } else {
                statusText.innerText = "¡Juego Terminado!";
            }
            
            overlay.style.display = 'block';

                // Enviar resultado al parent
                try {
                    // Enviamos 'brush' igual al número de comidas (1:1) para que la "verdad"
                    // aumente de uno en uno según el puntaje del minijuego.
                    const itemsCollected = { brush: score, coin: 0 };
                    parent.postMessage({ minigameResult: true, payload: { minigame: 'snake', score: score, itemsCollected: itemsCollected, collisions: 0 } }, '*');
                } catch (e) { /* ignore */ }
        }

        // Controles de Teclado
        document.addEventListener('keydown', keyDownEvent);

        function keyDownEvent(event) {
            if (!isGameRunning) return;

            // Evitar scroll con las flechas
            if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(event.code) > -1) {
                event.preventDefault();
            }

            switch (event.keyCode) {
                case 37: // Izquierda
                    changeDirection('LEFT');
                    break;
                case 38: // Arriba
                    changeDirection('UP');
                    break;
                case 39: // Derecha
                    changeDirection('RIGHT');
                    break;
                case 40: // Abajo
                    changeDirection('DOWN');
                    break;
            }
        }

        // Función unificada para cambio de dirección (Teclado y Táctil)
        function changeDirection(dir) {
            if (!isGameRunning) return;

            if (dir === 'LEFT' && velocity.x !== 1) {
                velocity = { x: -1, y: 0 };
            } else if (dir === 'UP' && velocity.y !== 1) {
                velocity = { x: 0, y: -1 };
            } else if (dir === 'RIGHT' && velocity.x !== -1) {
                velocity = { x: 1, y: 0 };
            } else if (dir === 'DOWN' && velocity.y !== -1) {
                velocity = { x: 0, y: 1 };
            }
        }