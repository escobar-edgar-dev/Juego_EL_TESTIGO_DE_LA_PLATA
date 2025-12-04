/* ============================================================
   transitions.js — Animaciones de pantalla
   ============================================================ */

function fadeOutScreen(callback) {
    const overlay = document.getElementById("transitionLayer");
    overlay.classList.add("fadeOut");

    setTimeout(() => {
        callback();
        overlay.classList.remove("fadeOut");
    }, 600);
}

function fadeInScreen() {
    const overlay = document.getElementById("transitionLayer");
    overlay.classList.add("fadeIn");

    setTimeout(() => {
        overlay.classList.remove("fadeIn");
    }, 600);
}
