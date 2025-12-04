/* ============================================================
   choices.js — Sistema de decisiones
   ============================================================ */

function renderChoices(choices) {
    const box = document.getElementById("choicesBox");
    box.innerHTML = "";

    choices.forEach(choice => {
        const btn = document.createElement("button");
        btn.classList.add("choiceButton");
        btn.innerText = choice.text;

        btn.onclick = () => {
            if (choice.effect) GameState.applyEffect(choice.effect);
            GameState.scene = choice.next;
            GameState.save();
            loadScene(choice.next);
        };

        box.appendChild(btn);
    });
}
