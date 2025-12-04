/* credits.js
   Modal de Créditos Retro con scroll tipo "Star Wars".
   Provee: showCredits() y hideCredits()
*/

const CREDITS_TEXT = `
EL TESTIGO DE PLATA
Una Novela Visual Histórica

DIRECCIÓN Y DESARROLLO

Concepto Original, Guion y Programación
Edgar Gabriel Escobar Estrada

Diseño de Juego (Game Design)
Edgar Gabriel Escobar Estrada

Dirección de Arte y Estilo Visual
Edgar Gabriel Escobar Estrada

ARTE Y DISEÑO

Diseño de Personajes (Concepto Muppet)
Basado en la estética de Jim Henson
Adaptación histórica: Edgar Gabriel Escobar Estrada

Escenarios y Dioramas
Generados con asistencia de Inteligencia Artificial
Bajo la dirección artística de Edgar Gabriel Escobar Estrada

Interfaz de Usuario (UI/UX)
Diseño "Pergamino y Teatro" por Edgar Gabriel Escobar Estrada

CONTEXTO HISTÓRICO

Basado en el evento histórico:
"La Entrada del Virrey Morcillo en Potosí" (1716)

Inspirado en la obra del maestro:
Melchor Pérez de Holguín

AGRADECIMIENTOS ACADÉMICOS

Universidad Mayor de San Andrés (UMSA)
Facultad de Ciencias Puras y Naturales
Carrera de Informática

Materia:
TSI - 266 | Técnico Superior en Sistemas Informáticos

Docente y Mentora:
Lic. Brigida Alexandra Carvajal Blanco

La Paz - Bolivia
Noviembre, 2025

HERRAMIENTAS UTILIZADAS

Motor del Juego:
HTML5, CSS3, JavaScript (Vanilla)

Asistencia de IA:
Generación de Assets Visuales
Apoyo en Estructura de Código

"El arte no es un espejo para reflejar la realidad,
sino un martillo para darle forma."
— Bertolt Brecht (y Melchor Pérez de Holguín)

Gracias por jugar.
`;

// Busqueda perezosa de elementos DOM para evitar problemas de orden de carga
let _creditsModal = null;
let _creditsScroll = null;
let _creditsClose = null;
let _creditsInited = false;

function _initCreditsDOM() {
    if (_creditsInited) return;
    _creditsModal = document.getElementById('credits-modal');
    _creditsScroll = _creditsModal ? _creditsModal.querySelector('.credits-scroll') : null;
    _creditsClose = document.getElementById('close-credits');

    // Mover modal al body para evitar problemas de stacking context
    try {
        if (_creditsModal && _creditsModal.parentElement !== document.body) {
            document.body.appendChild(_creditsModal);
        }
    } catch (e) {
        console.warn('credits.js: no se pudo mover modal al body', e);
    }

    // Cerrar al pulsar el botón
    if (_creditsClose) {
        _creditsClose.addEventListener('click', hideCredits);
    }
    // Cerrar al hacer click fuera del marco
    if (_creditsModal) {
        _creditsModal.addEventListener('click', (e) => {
            if (e.target === _creditsModal) hideCredits();
        });
    }

    _creditsInited = true;
}

function _resetScrollAnimation(el) {
    if (!el) return;
    el.style.animation = 'none';
    // fuerza reflow
    // eslint-disable-next-line no-unused-expressions
    el.offsetHeight;
    el.style.animation = '';
}

function showCredits() {
    console.debug('credits.js: showCredits() called');
    _initCreditsDOM();
    if (!_creditsModal || !_creditsScroll) {
        // Si no existe el modal en esta página, mostrar fallback en alerta
        alert('Créditos:\n\n' + CREDITS_TEXT);
        return;
    }
    // rellenar contenido
    _creditsScroll.textContent = CREDITS_TEXT;
    // establecer duración por defecto (se puede sobrescribir con CSS var --credits-duration)
    _creditsModal.style.setProperty('--credits-duration', '72s');
    // Asegurar que el modal sea fijo y esté por encima de todo (inline styles como respaldo)
    try {
        _creditsModal.style.position = 'fixed';
        _creditsModal.style.zIndex = '99999';
        _creditsModal.style.left = '0';
        _creditsModal.style.top = '0';
        _creditsModal.style.right = '0';
        _creditsModal.style.bottom = '0';
    } catch (e) { /* ignore */ }
    // reiniciar animación y forzar reflow
    _creditsScroll.style.animation = 'none';
    // eslint-disable-next-line no-unused-expressions
    _creditsScroll.offsetHeight;
    // aplicar animación de crawl (una vez)
    _creditsScroll.style.animation = 'crawl var(--credits-duration, 48s) linear 1 forwards';

    _creditsModal.classList.remove('hidden');
    // clase para animación de aparición
    _creditsModal.classList.add('show');
    _creditsModal.setAttribute('aria-hidden', 'false');
    // foco en el botón cerrar para accesibilidad
    if (_creditsClose) _creditsClose.focus();
}

function hideCredits() {
    if (!_creditsModal) {
        // intentar inicializar por si fue agregado dinámicamente
        _initCreditsDOM();
        if (!_creditsModal) return;
    }
    // quitar clase de aparición y ocultar
    _creditsModal.classList.remove('show');
    _creditsModal.classList.add('hidden');
    _creditsModal.setAttribute('aria-hidden', 'true');
    if (_creditsScroll) {
        _creditsScroll.style.animation = 'none';
        // forzar reflow ligero
        // eslint-disable-next-line no-unused-expressions
        _creditsScroll.offsetHeight;
    }
}

// Cerrar al pulsar el botón
if (_creditsClose) {
    _creditsClose.addEventListener('click', hideCredits);
}

// Cerrar con ESC
window.addEventListener('keydown', (e) => {
    if (!e) return;
    if (e.key === 'Escape') {
        try { hideCredits(); } catch (err) { /* ignore */ }
    }
});

// Cerrar al hacer click fuera del marco
if (_creditsModal) {
    _creditsModal.addEventListener('click', (e) => {
        if (e.target === _creditsModal) hideCredits();
    });
}

// Exponer funciones globalmente para menu.js y engine.js
window.showCredits = showCredits;
window.hideCredits = hideCredits;
