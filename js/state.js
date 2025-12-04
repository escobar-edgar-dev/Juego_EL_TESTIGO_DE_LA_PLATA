/* ============================================================
   state.js — Variables globales del juego
   ============================================================ */

const GameState = {
    scene: "ACTO1_00_INTRO",

    stats: {
        verdad: 0,
        propaganda: 0,
        ruta: null
    },

    reset() {
        this.scene = "ACTO1_00_INTRO";
        this.stats.verdad = 0;
        this.stats.propaganda = 0;
        this.stats.ruta = null;
        this.save();
    },

    applyEffect(effect) {
        if (!effect) return;

        if (effect.v) this.stats.verdad += effect.v;
        if (effect.p) this.stats.propaganda += effect.p;
        if (effect.route) this.stats.ruta = effect.route;

        this.save();
    },

    save() {
        localStorage.setItem("muppetGameState", JSON.stringify({
            scene: this.scene,
            stats: this.stats
        }));
    },

    load() {
        const data = localStorage.getItem("muppetGameState");
        if (data) {
            const saved = JSON.parse(data);
            this.scene = saved.scene;
            this.stats = saved.stats;
        }
    }
};
