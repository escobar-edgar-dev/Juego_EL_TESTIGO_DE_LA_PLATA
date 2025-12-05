window.scenes = {

/* ============================================================
   ACTO 1 — INICIO ABSOLUTO
   ============================================================ */

"ACTO1_00_INTRO": {
    image: "img/acto1/taller_melchor_dibujando.jpg",
    dialogue: [
        "Potosí… ya no canta con plata.",
        "Solo respira polvo… y memoria.",
        "Y yo… yo solo pinto lo que queda.",
        "El vapor de azogue... me nubla la vista. Necesito concentrarme."
    ],
    onEnter: function(ctx) {
        try {
            if (!ctx.state.flags.memoriaJugado) {
                // Mensaje contextual que pasaremos al minijuego
                const contextText = "ERROR NEUROLÓGICO: La intoxicación por mercurio fragmenta tus recuerdos. Une los conceptos para recuperar la lucidez.";


                setTimeout(() => {
                    ctx.launchMinigame('minijuegos/memoria.html', {
                        minigame: 'memoria',
                        contextText: contextText
                    });
                }, 1500);

                return;
            }
        } catch (e) { console.warn('error en memoria', e); }
    },
    next: "ACTO1_01_TALLER"
},


/* ============================================================
   ESCENA 1 — EL TALLER DE SOMBRAS
   ============================================================ */

"ACTO1_01_TALLER": {
    image: "img/acto1/taller_melchor_dibujando.jpg",
    dialogue: [
        "Otra noche… otro boceto.",
        "Los mineros ya no sonríen ni en papel.",
        "Si el arte no puede decir la verdad…",
        "¿Entonces para qué sirve un pincel?"
    ],
    choices: [
        { text: "Seguir dibujando en silencio…", next: "ACTO1_02_RUIDO" }
    ]
},


/* ============================================================
   ESCENA 2 — EL RUIDO EN LA PUERTA
   ============================================================ */

"ACTO1_02_RUIDO": {
    image: "img/acto1/taller_puerta_ruido.jpg",
    dialogue: [
        "Toc… Toc… Toc",
        "¿A estas horas…?",
        "Ese golpe… no trae buenas noticias.",
        "¡Espera! Ese ritmo... no es un cobrador. Es un código secreto. Debo repetirlo para confirmar que es seguro."
    ],
        onEnter: function(ctx) {
            try {
                if (!ctx.state.flags) ctx.state.flags = {};
                if (!ctx.state.flags.simonJugado) {

                    const contextText = "EL CÓDIGO DE LA PUERTA: Alguien toca con un patrón oculto. Escucha y repite la secuencia para descifrar sus intenciones.";

                    // Delay atmosférico
                    setTimeout(() => {
                        ctx.launchMinigame('minijuegos/simon.html', {
                            minigame: 'simon',
                            contextText: contextText
                        }).then(res => {
                            try {
                                if (res && res.result === 'pattern_decoded') {
                                    ctx.state.flags.simonJugado = true;
                                }
                            } catch(e){ console.warn('simon result handling', e); }
                        }).catch(err => {
                            console.warn('launchMinigame rejected', err);
                        });
                    }, 1200);

                    return;
                }
            } catch (e) { console.warn('onEnter ACTO1_02_RUIDO error', e); }
        },
    next: "ACTO1_03_AZOGUERO_ENTRA"
},


/* ============================================================
   ESCENA 3 — EL AZOGUERO ENTRA
   ============================================================ */

"ACTO1_03_AZOGUERO_ENTRA": {
    image: "img/acto1/azoguero_entrando_muppet.jpg",
    dialogue: [
        "¡Holguín! ¡Maestro Holguín!",
        "¡Despierta tu pincel que el destino nos visita!",
        "El Virrey Morcillo llega a Potosí.",
        "¡Y tú lo inmortalizarás como un dios!"
    ],
    choices: [
        { text: "Escuchar en silencio…", next: "ACTO1_04_AZOGUERO_BRILLA" }
    ]
},


/* ============================================================
   ESCENA 4 — EL ENCARGO
   ============================================================ */

"ACTO1_04_AZOGUERO_BRILLA": {
    image: "img/acto1/azoguero_bolsa_monedas.jpg",
    dialogue: [
        "¡Mira bien, Holguín! —dice el Azoguero mientras sacude una bolsa enorme—",
        "Potosí debe brillar otra vez.",
        "El pueblo debe creer en la grandeza.",
        "Y el Rey debe vernos como un tesoro vivo.",
        "Pintarás esplendor.",
        "Pintarás gloria.",
        "Pintarás… lo que te digo."
    ],
    next: "ACTO1_05_DILEMA"
},


/* ============================================================
   ESCENA 5 — PRIMER DILEMA MORAL
   ============================================================ */

"ACTO1_05_DILEMA": {
    image: "img/acto1/melchor_moneda_mano.jpg",
    dialogue: [
        "Una moneda gigante de plata cae en mi mesa…",
        "Pero detrás de ese brillo veo los rostros cansados de los mineros.",
        "Mentir… o decir la verdad.",
        "Gloria… o conciencia.",
        "Es la primera pincelada de un destino."
    ],

    choices: [
        {
            text: "Pintaré la grandeza que deseas, Don Fernando.",
            next: "A2_00_INICIO",
            effect: { p: 10, v: 0, route: "A" }
        },
        {
            text: "Pintaré lo que mis ojos vean. La verdad también merece luz.",
            next: "B2_00_INICIO",
            effect: { v: 10, p: 0, route: "B" }
        },
        {
            text: "Haré lo necesario… pero sin tragar mentiras. Un punto medio.",
            next: "C2_00_INICIO",
            effect: { v: 5, p: 5, route: "C" }
        }
    ]
},

/* ============================================================
   FIN DEL ACTO 1
   ============================================================ */


/* ======================================================================================================================== */


/* ============================================================
   ACTO 2 — RUTA A (PROPAGANDA)
   ============================================================ */

"A2_00_INICIO": {
    image: "img/acto2A/plaza_decorada.jpg",
    dialogue: [
        "El amanecer cae sobre Potosí como un telón dorado.",
        "Los tapices brillan, las callejuelas huelen a flores…",
        "Y yo debo pintar lo que quieren ver, no lo que es."
    ],
    next: "A2_01_FERNANDO_ELOGIA"
},

"A2_01_FERNANDO_ELOGIA": {
    image: "img/acto2A/azoguero_feliz.jpg",
    dialogue: [
        "¡Maestro Holguín! —dice Don Fernando—",
        "Ese pincel suyo vale más que una mina entera.",
        "El Virrey verá una ciudad de gloria, ¡como debe ser!"
    ],
    choices: [
        {
            text: "Sonrío obediente.",
            next: "A2_02_COMPOSICION",
            effect: { p: 5, v: 0 }
        },
        {
            text: "Fuerzo una sonrisa. Algo me pesa dentro.",
            next: "A2_02_COMPOSICION",
            effect: { v: 5 }
        }
    ]
},

"A2_02_COMPOSICION": {
    image: "img/acto2A/melchor_pintando_solemne.jpg",
    dialogue: [
        "El lienzo crece, palio dorado al centro…",
        "soldados impecables… nobles relucientes…",
        "pero algo dentro de mí sigue quieto, muerto."
    ],
    onEnter: function(ctx) {
        try {
            const mode = (ctx.state.truth || 0) > (ctx.state.propaganda || 0) ? 'truth' : 'propaganda';
            if (mode === 'truth') {
                try { window.TTS && window.TTS.speak("Las piezas no encajan. La verdad no quiere ser escondida."); } catch (e) {}
            } else {
                try { window.TTS && window.TTS.speak("El Virrey exige perfección... El cuadro debe ordenar la historia a su manera."); } catch (e) {}
            }

            setTimeout(() => {
                const contextText = mode === 'truth'
                    ? "ENSAMBLANDO REALIDAD: Reordena el lienzo para revelar lo que se oculta bajo el brillo."
                    : "ENSAMBLANDO PROPAGANDA: Reacomoda las partes para componer la imagen que el Virrey exige.";

                try {
                    ctx.launchMinigame('minijuegos/puzzle.html?mode=' + mode, { minigame: 'puzzle', mode, contextText });
                } catch (e) { console.warn('launchMinigame puzzle error', e); }
            }, 1200);
        } catch (e) { console.warn('onEnter A2_02_COMPOSICION error', e); }
    },
    choices: [
        {
            text: "Añadir más estandartes y soldados.",
            next: "A2_03_MINEROS_CALLADOS",
            effect: { p: 10, v: 0 }
        },
        {
            text: "Añadir más brillo al palio del Virrey.",
            next: "A2_03_MINEROS_CALLADOS",
            effect: { p: 15, v: 0 }
        }
    ]
},

"A2_03_MINEROS_CALLADOS": {
    image: "img/acto2A/mineros_silenciosos.jpg",
    dialogue: [
        "Los mineros me miran en silencio.",
        "El Azoguero no los ve… pero yo sí.",
        "Sus ojos suplican otra historia."
    ],
    choices: [
        {
            text: "Ignorarlos. Debo cumplir el encargo.",
            next: "A2_04_PREPARAR_ENTRADA",
            effect: { p: 5 }
        },
        {
            text: "Evito su mirada. La culpa me sigue.",
            next: "A2_04_PREPARAR_ENTRADA",
            effect: { v: 5 }
        }
    ]
},

"A2_04_PREPARAR_ENTRADA": {
    image: "img/acto2A/preparativos_finales.jpg",
    dialogue: [
        "La ciudad hierve de música y color.",
        "El Virrey está por entrar a la plaza.",
        "No queda marcha atrás."
    ],
    next: "A2_05_TRANSICION_ACTO3"
},

"A2_05_TRANSICION_ACTO3": {
    image: "img/acto2A/transicion_virrey.jpg",
    dialogue: [
        "La multitud ruge. El palio dorado se acerca.",
        "La obra se define… me guste o no.",
        "Mi mentira está lista para brillar."
    ],
    next: "ACTO3_00_INICIO"
},



/* ======================================================================================================================== */


/* ============================================================
   ACTO 2 — RUTA B (VERDAD)
   ============================================================ */

"B2_00_INICIO": {
    image: "img/acto2B/plaza_cruda.jpg",
    dialogue: [
        "Sin adornos… la plaza es otra.",
        "Piedras gastadas. Rostros cansados.",
        "Pintar la verdad será mi única ofrenda."
    ],
    next: "B2_01_MUJERES_BALCON"
},

/**/

"B2_01_MUJERES_BALCON": {
    image: "img/acto2B/mujeres_balcon_tristes.jpg",
    dialogue: [
        "Las mujeres del balcón agitan pañuelos.",
        "Pero sus ojos… sus ojos saben la verdad.",
        "Saben que esta fiesta es un espejismo."
    ],
    choices: [
        {
            text: "Pintarlas tal como son.",
            next: "B2_02_PUEBLO_EN_SOMBRAS",
            effect: { v: 10 }
        },
        {
            text: "Pintarlas con menos adornos.",
            next: "B2_02_PUEBLO_EN_SOMBRAS",
            effect: { v: 5 }
        }
    ]
},

"B2_02_PUEBLO_EN_SOMBRAS": {
    image: "img/acto2B/pueblo_sombras.jpg",
    dialogue: [
        "En las sombras… los indígenas observan.",
        "No tienen lugar en la fiesta.",
        "Pero en mi cuadro, sí."
    ],
    onEnter: function(ctx) {
        try {
            const mode = (ctx.state.truth || 0) > (ctx.state.propaganda || 0) ? 'truth' : 'propaganda';
            if (mode === 'truth') {
                try { window.TTS && window.TTS.speak("Las piezas no encajan. La verdad no quiere ser escondida."); } catch (e) {}
            } else {
                try { window.TTS && window.TTS.speak("El Virrey exige perfección... El cuadro debe ordenar la historia a su manera."); } catch (e) {}
            }

            setTimeout(() => {
                const contextText = mode === 'truth'
                    ? "ENSAMBLANDO REALIDAD: Reordena el lienzo para revelar lo que se oculta bajo el brillo."
                    : "ENSAMBLANDO PROPAGANDA: Reacomoda las partes para componer la imagen que el Virrey exige.";

                try {
                    ctx.launchMinigame('minijuegos/puzzle.html?mode=' + mode, { minigame: 'puzzle', mode, contextText });
                } catch (e) { console.warn('launchMinigame puzzle error', e); }
            }, 1200);
        } catch (e) { console.warn('onEnter B2_02_PUEBLO_EN_SOMBRAS error', e); }
    },
    choices: [
        {
            text: "Dibujarlos de forma visible, orgullosa.",
            next: "B2_03_AZOGUERO_ENOJADO",
            effect: { v: 15 }
        },
        {
            text: "Dibujarlos discretos, pero presentes.",
            next: "B2_03_AZOGUERO_ENOJADO",
            effect: { v: 8 }
        }
    ]
},

"B2_03_AZOGUERO_ENOJADO": {
    image: "img/acto2B/azoguero_enojado.jpg",
    dialogue: [
        "¡Holguín! —brama Don Fernando—",
        "¡Eso no es lo que pedí!",
        "¿Por qué ensucias el cuadro con… ellos?"
    ],
    choices: [
        {
            text: "Porque son parte de la historia.",
            next: "B2_04_PREPARAR_ENTRADA",
            effect: { v: 8 }
        },
        {
            text: "Porque alguien debe verlos.",
            next: "B2_04_PREPARAR_ENTRADA",
            effect: { v: 6 }
        }
    ]
},

"B2_04_PREPARAR_ENTRADA": {
    image: "img/acto2B/preparativos_tristes.jpg",
    dialogue: [
        "La ciudad se prepara… pero yo estoy aparte.",
        "No quiero mentir.",
        "Y eso ya cambió mi destino."
    ],
    next: "B2_05_TRANSICION_ACTO3"
},

"B2_05_TRANSICION_ACTO3": {
    image: "img/acto2B/transicion_virrey_sombrio.jpg",
    dialogue: [
        "El palio se acerca…",
        "Sus sombras se alargan sobre mi obra.",
        "Intento respirar, pero todo a mi alrededor se estrecha.",
        "El mismo pensamiento vuelve y vuelve… serpentea… crece.",
        "No puedo detenerlo. No puedo huir.",
        "Antes del acto final… debo atravesar este laberinto."
    ],
    onEnter: function(ctx) {
        try {
            const contextText = "Intento respirar, pero todo a mi alrededor se estrecha. Un mismo pensamiento serpentea y crece.";
            return ctx.launchMinigame('minijuegos/snake.html?mode=B', { minigame: 'snake', mode: 'B', contextText });
        } catch (e) { console.warn('onEnter B2_05_TRANSICION_ACTO3 error', e); }
    },
    next: "ACTO3_00_INICIO"
},



/* ======================================================================================================================== */


/* ============================================================
   ACTO 2 — RUTA C (BALANCE)
   ============================================================ */

"C2_00_INICIO": {
    image: "img/acto2C/plaza_mixta.jpg",
    dialogue: [
        "La ciudad parece hermosa… y triste a la vez.",
        "Quizá no deba pintar extremos.",
        "Quizá deba pintar lo que une, no lo que divide."
    ],
    next: "C2_01_CONTRADICCION"
},

"C2_01_CONTRADICCION": {
    image: "img/acto2C/melchor_duda.jpg",
    dialogue: [
        "Cada trazo es una lucha.",
        "¿Brillo o sombra? ¿Mentira o denuncia?",
        "Soy un artista atrapado entre dos mundos."
    ],
    choices: [
        {
            text: "Pintar un Virrey imponente… pero humano.",
            next: "C2_02_OBSERVAR_PUEBLO",
            effect: { p: 5, v: 5 }
        },
        {
            text: "Pintar al pueblo con dignidad… sin confrontar.",
            next: "C2_02_OBSERVAR_PUEBLO",
            effect: { v: 6 }
        }
    ]
},

"C2_02_OBSERVAR_PUEBLO": {
    image: "img/acto2C/pueblo_equilibrado.jpg",
    dialogue: [
        "Observo a todos.",
        "Nobles ansiosos. Mineros agotados.",
        "Es como si la ciudad misma esperara justicia."
    ],
    onEnter: function(ctx) {
        try {
            const mode = (ctx.state.truth || 0) > (ctx.state.propaganda || 0) ? 'truth' : 'propaganda';
            if (mode === 'truth') {
                try { window.TTS && window.TTS.speak("Las piezas no encajan. La verdad no quiere ser escondida."); } catch (e) {}
            } else {
                try { window.TTS && window.TTS.speak("El Virrey exige perfección... El cuadro debe ordenar la historia a su manera."); } catch (e) {}
            }

            setTimeout(() => {
                const contextText = mode === 'truth'
                    ? "ENSAMBLANDO REALIDAD: Reordena el lienzo para revelar lo que se oculta bajo el brillo."
                    : "ENSAMBLANDO PROPAGANDA: Reacomoda las partes para componer la imagen que el Virrey exige.";

                try {
                    ctx.launchMinigame('minijuegos/puzzle.html?mode=' + mode, { minigame: 'puzzle', mode, contextText });
                } catch (e) { console.warn('launchMinigame puzzle error', e); }
            }, 1200);
        } catch (e) { console.warn('onEnter C2_02_OBSERVAR_PUEBLO error', e); }
    },
    next: "C2_03_AZOGUERO_DUDA"
},

"C2_03_AZOGUERO_DUDA": {
    image: "img/acto2C/azoguero_confundido.jpg",
    dialogue: [
        "Don Fernando me observa en silencio.",
        "No entiende lo que pinto… pero no se atreve a detenerme.",
        "Mis dudas son su miedo."
    ],
    choices: [
        {
            text: "Lo tranquilizo con diplomacia.",
            next: "C2_04_PREPARAR_ENTRADA",
            effect: { p: 4 }
        },
        {
            text: "Sigo pintando sin explicaciones.",
            next: "C2_04_PREPARAR_ENTRADA",
            effect: { v: 5 }
        }
    ]
},

"C2_04_PREPARAR_ENTRADA": {
    image: "img/acto2C/preparativos_equilibrio.jpg",
    dialogue: [
        "La entrada del Virrey comienza.",
        "El cuadro aún respira contradicción.",
        "Pero también… esperanza."
    ],
    next: "C2_05_TRANSICION_ACTO3"
},

"C2_05_TRANSICION_ACTO3": {
    image: "img/acto2C/transicion_equilibrada.jpg",
    dialogue: [
        "El palio dorado entra en escena.",
        "La multitud aplaude, pero sus susurros se mezclan en mi mente.",
        "Es como si cada voz trazara una línea… y otra… y otra.",
        "Todas avanzan, crecen, se entrelazan, buscando un lugar.",
        "Si quiero mostrar ambas verdades, primero debo ordenar este caos.",
        "Avanzar sin chocarme conmigo mismo."
    ],
    onEnter: function(ctx) {
        try {
            const contextText = "Las voces se entrelazan en mi mente; avanzan y buscan lugar. Primero debo ordenar este caos.";
            return ctx.launchMinigame('minijuegos/snake.html?mode=C', { minigame: 'snake', mode: 'C', contextText });
        } catch (e) { console.warn('onEnter C2_05_TRANSICION_ACTO3 error', e); }
    },
    next: "ACTO3_00_INICIO"
},



/* ======================================================================================================================== */


/* ============================================================
   ACTO 3 — INICIO COMÚN
   ============================================================ */

"ACTO3_00_INICIO": {
    image: "img/acto3/plaza_virrey_entrando.jpg",
    dialogue: [
        "El palio dorado se acerca entre trompetas y murmullos.",
        "El Virrey Morcillo avanza rígido, como una estatua viviente.",
        "Mi pincel tiembla en la mano.",
        "Todo lo que pinté… se decidirá ahora."
    ],
    next: "ACTO3_01_DESARROLLO"
},

"ACTO3_01_DESARROLLO": {
    image: "img/acto3/melchor_lienzo_final.jpg",
    dialogue: [
        "El lienzo está casi completo.",
        "Solo falta una última decisión.",
        "La pincelada que definirá quién soy."
    ],

    // Aquí se determina la ruta según qué barra domina:
    choices: [
        {
            text: "Seguir la ruta del esplendor (Propaganda).",
            next: "A3_00_CLIMAX"
        },
        {
            text: "Seguir la ruta de la verdad desnuda.",
            next: "B3_00_CLIMAX"
        },
        {
            text: "Seguir la ruta del equilibrio: la verdad con mirada humana.",
            next: "C3_00_CLIMAX"
        }
    ]
},


/* ======================================================================================================================== */

/* ============================================================
   ACTO 3 — RUTA A (FINAL PROPAGANDA)
   ============================================================ */

"A3_00_CLIMAX": {
    image: "img/acto3A/lienzo_brillante.jpg",
    dialogue: [
        "Pinto más oro… más luz… más gloria falsa.",
        "La multitud aclama al Virrey.",
        "Mi cuadro es un espejo de la mentira.",
        "Pero es hermoso. Tan hermoso… que duele mirarlo."
    ],
    next: "A3_01_AZOGUERO_EUF"
},

"A3_01_AZOGUERO_EUF": {
    image: "img/acto3A/azoguero_euforico.jpg",
    dialogue: [
        "¡Holguín! —grita Don Fernando—",
        "¡Has salvado a Potosí! ¡Has creado un milagro visual!",
        "¡Este cuadro será recordado por siglos!"
    ],
    next: "A3_02_MIRADA_DEL_PUEBLO"
},

"A3_02_MIRADA_DEL_PUEBLO": {
    image: "img/acto3A/pueblo_mira_en_silencio.jpg",
    dialogue: [
        "El pueblo observa mi obra.",
        "No celebran. No sonríen.",
        "Saben que ese cuadro no es suyo.",
        "Ni mío."
    ],
    next: "ENDING_A"
},

"ENDING_A": {
    image: "img/acto3A/cuadro_final_prop.jpg",
    dialogue: [
        "Recibo dinero. Prestigio. Encargos de nobles.",
        "Pinté lo que querían… no lo que era.",
        "Mi nombre sobrevivirá, quizás.",
        "Pero la verdad no."
    ],
    next: null
},

/* ======================================================================================================================== */

/* ============================================================
   ACTO 3 — RUTA B (FINAL VERDAD)
   ============================================================ */

"B3_00_CLIMAX": {
    image: "img/acto3B/lienzo_sombrio.jpg",
    dialogue: [
        "Dibujo los rostros agotados, la opulencia falsa, la súplica silenciosa.",
        "La verdad emerge en cada trazo.",
        "El cuadro ya no me pertenece: pertenece a la historia."
    ],
    next: "B3_01_AZOGUERO_FURIA"
},

"B3_01_AZOGUERO_FURIA": {
    image: "img/acto3B/azoguero_furia.jpg",
    dialogue: [
        "¡Holguín! ¡Traidor!",
        "¡Te pedí gloria y pintaste miseria!",
        "¡Has insultado a Potosí… y al Virrey!"
    ],
    next: "B3_02_EXCLUSION"
},

"B3_02_EXCLUSION": {
    image: "img/acto3B/pueblo_mina_apoyo.jpg",
    dialogue: [
        "Los nobles me desprecian.",
        "Los mineros me miran con gratitud tímida.",
        "He perdido todo… salvo mi conciencia."
    ],
    next: "ENDING_B"
},

"ENDING_B": {
    image: "img/acto3B/cuadro_final_verdad.jpg",
    dialogue: [
        "El cuadro es ocultado por las autoridades.",
        "Pasan años. Muero pobre.",
        "Pero entre los mineros, mi nombre vive como un susurro:",
        "‘Holguín… el que no mintió.’"
    ],
    next: null
},


/* ======================================================================================================================== */


/* ============================================================
   ACTO 3 — RUTA C (FINAL CANÓNICO)
   ============================================================ */

"C3_00_CLIMAX": {
    image: "img/acto3C/lienzo_equilibrio.jpg",
    dialogue: [
        "Decido pintar todo.",
        "La pompa del Virrey. La esperanza rota del pueblo.",
        "Y a mí mismo… pequeño, en la esquina del lienzo.",
        "No como héroe, sino como testigo."
    ],
    next: "C3_01_AZOGUERO_CONF"
},

"C3_01_AZOGUERO_CONF": {
    image: "img/acto3C/azoguero_confundido.jpg",
    dialogue: [
        "Don Fernando observa, confundido.",
        "‘No sé si amarte… o despedirte.’ dice.",
        "Ese es el poder de la verdad cuando se muestra con humanidad."
    ],
    next: "C3_02_REACCION_GENERAL"
},

"C3_02_REACCION_GENERAL": {
    image: "img/acto3C/publico_mirando.jpg",
    dialogue: [
        "El pueblo guarda silencio.",
        "Los nobles murmuran.",
        "El Virrey… asiente apenas. Una sombra de humanidad aparece en su mirada.",
        "Mi obra es ambigua. Compleja. Viva."
    ],
    next: "ENDING_C"
},

"ENDING_C": {
    image: "img/acto3C/cuadro_final_testigo.jpg",
    dialogue: [
        "Mi cuadro no es propaganda.",
        "No es denuncia.",
        "Es memoria.",
        "El tiempo lo conservará… porque es verdad. Y la verdad siempre encuentra su camino."
    ],
    next: null
},


};