/* ============================================================
   dialogue.js — Sistema de escritura progresiva
   ============================================================ */

let isWriting = false;
let writeTimer = null;
let lastText = "";
let lastCallback = null;

function _getDialogueBox() {
    // soportar ambos IDs por compatibilidad
    return document.getElementById("dialogueText") || document.getElementById("dialogue-text") || null;
}

function writeText(text, callback) {
    const box = _getDialogueBox();
    if (!box) return;

    // limpiar cualquier timer previo
    if (writeTimer) {
        clearInterval(writeTimer);
        writeTimer = null;
    }

    lastText = String(text || "");
    lastCallback = (typeof callback === 'function') ? callback : null;

    console.debug("dialogue.js: writeText() called — length=", lastText.length);
    box.textContent = "";
    isWriting = true;

    let i = 0;
    writeTimer = setInterval(() => {
        if (i < lastText.length) {
            box.textContent += lastText.charAt(i);
            i++;
        } else {
            clearInterval(writeTimer);
            writeTimer = null;
            isWriting = false;
            console.debug("dialogue.js: finished writing");
            if (lastCallback) {
                try { lastCallback(); } catch (e) { console.warn(e); }
            }
            // intentar mostrar el icono/botón de 'next' si existe
            const next = document.getElementById('dialogue-next') || document.getElementById('dialogueNext');
            if (next) next.style.visibility = 'visible';
        }
    }, 25);
}

function skipText() {
    if (!isWriting) return;

    console.debug("dialogue.js: skipText() called — revealing full text");
    if (writeTimer) {
        clearInterval(writeTimer);
        writeTimer = null;
    }
    isWriting = false;

    const box = _getDialogueBox();
    if (box) box.textContent = lastText;

    if (lastCallback) {
        try { lastCallback(); } catch (e) { console.warn(e); }
        lastCallback = null;
    }

    const next = document.getElementById('dialogue-next') || document.getElementById('dialogueNext');
    if (next) next.style.visibility = 'visible';
}
