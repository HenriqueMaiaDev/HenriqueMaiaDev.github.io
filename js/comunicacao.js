// =========================================================
// Comunicação: uma conversa de exemplo com uma cliente
// No computador a seção fica presa e as mensagens chegam conforme a
// rolagem (com "digitando" antes de cada uma). No celular, ou com
// "reduzir movimento", vira uma lista que aparece quando entra na tela.
// =========================================================
(function () {
    const secao = document.getElementById("comunicacao");
    const lista = document.getElementById("comunica-conversa");
    const resultado = document.getElementById("comunica-resultado");
    if (!secao || !lista) return;

    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const itens = Array.prototype.slice.call(lista.children);

    const digitando = document.createElement("li");
    digitando.className = "cm cm-digitando";
    digitando.setAttribute("aria-hidden", "true");
    digitando.innerHTML = "<i></i><i></i><i></i>";

    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function topoNaPagina(el) {
        let y = 0;
        while (el) {
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return y;
    }

    let modo = null;
    let topo = 0;
    let curso = 1;
    let mostrados = -1;
    let falou = false;
    let observador = null;

    function medir() {
        topo = topoNaPagina(secao);
        curso = Math.max(1, secao.offsetHeight - window.innerHeight);
    }

    // ---------- modo lista (celular / sem movimento) ----------
    function modoLista() {
        itens.forEach(function (li) { li.classList.remove("vis"); });
        if (digitando.parentNode) digitando.remove();
        if (semMovimento || !window.IntersectionObserver) {
            itens.forEach(function (li) { li.classList.add("vis"); });
            if (resultado) resultado.classList.add("vis");
            return;
        }
        observador = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (e) {
                if (e.isIntersecting) {
                    e.target.classList.add("vis");
                    observador.unobserve(e.target);
                }
            });
        }, { threshold: 0.6 });
        itens.forEach(function (li) { observador.observe(li); });
        if (resultado) observador.observe(resultado);
    }

    function decidirModo() {
        const novo = semMovimento || window.innerWidth < 900 ? "lista" : "preso";
        if (novo === modo) {
            medir();
            return;
        }
        modo = novo;
        if (observador) {
            observador.disconnect();
            observador = null;
        }
        secao.classList.toggle("comunica-presa", modo === "preso");
        secao.style.setProperty("--passos", itens.length);
        mostrados = -1;
        medir();
        if (modo === "lista") modoLista();
    }

    // ---------- modo preso (computador) ----------
    function atualizar() {
        if (modo !== "preso") return;
        const p = (window.scrollY - topo) / curso;
        const n = itens.length;
        const pos = limitar(p, 0, 1) * (n - 0.2) + 1.05;
        const qtd = Math.min(n, Math.floor(pos));

        if (qtd !== mostrados) {
            const chegou = qtd > mostrados && mostrados >= 0;
            itens.forEach(function (li, i) { li.classList.toggle("vis", i < qtd); });
            mostrados = qtd;
            if (chegou && window.Som) window.Som.tocar("bloco");
        }

        // "digitando" antes da próxima mensagem chegar
        const proxima = itens[qtd];
        const meio = pos - Math.floor(pos);
        if (proxima && proxima.classList.contains("cm") && meio > 0.35) {
            digitando.classList.toggle("cm-eu", proxima.classList.contains("cm-eu"));
            digitando.classList.toggle("cm-cliente", proxima.classList.contains("cm-cliente"));
            if (digitando.nextSibling !== proxima) lista.insertBefore(digitando, proxima);
        } else if (digitando.parentNode) {
            digitando.remove();
        }

        const fim = p > 0.9;
        if (resultado) resultado.classList.toggle("vis", fim);
        if (fim && p < 1.2 && !falou) {
            falou = true;
            if (window.Robo) {
                window.Robo.emocao("feliz", 1600);
                window.Robo.falar("Conversa boa dá nisso.", 2400, true);
            }
        }
        if (p < 0.5) falou = false;
    }

    function quadro() {
        atualizar();
        requestAnimationFrame(quadro);
    }

    decidirModo();
    window.addEventListener("resize", decidirModo);
    window.addEventListener("load", medir);
    if (document.fonts) document.fonts.ready.then(medir);
    if (window.ResizeObserver) new ResizeObserver(medir).observe(document.body);
    requestAnimationFrame(quadro);
})();
