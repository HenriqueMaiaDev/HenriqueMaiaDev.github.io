// =========================================================
// Efeito de digitação no topo (mesmas linhas do README)
// =========================================================
(function () {
    const alvo = document.getElementById("digitando");
    if (!alvo) return;

    const linhas = [
        '{ "intent": "CONSULTAR_PEDIDO", "confianca": 0.97 }',
        '{ "pedido": 10482, "status": "Em rota", "previsao": "hoje" }',
        '{ "canal": "whatsapp", "transbordo": false }'
    ];

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        alvo.textContent = linhas[0];
        return;
    }

    let linha = 0;
    let letra = 0;
    let apagando = false;

    function passo() {
        const atual = linhas[linha];

        if (!apagando) {
            letra++;
            alvo.textContent = atual.slice(0, letra);
            if (letra === atual.length) {
                apagando = true;
                setTimeout(passo, 2200);
                return;
            }
            setTimeout(passo, 38);
            return;
        }

        letra--;
        alvo.textContent = atual.slice(0, letra);
        if (letra === 0) {
            apagando = false;
            linha = (linha + 1) % linhas.length;
            setTimeout(passo, 400);
            return;
        }
        setTimeout(passo, 14);
    }

    setTimeout(passo, 800);
})();
