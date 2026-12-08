// =========================================================
// Rolagem
// 1. Inércia com Lenis (se carregou do CDN e não há "reduzir movimento").
//    O toque no celular continua nativo. Caixas com rolagem própria
//    (conversas, log, chat do Bit) ficam de fora.
// 2. window.rolarPara(y): usado pelos links internos e pelo Bit.
// 3. Trilha: o progresso da página desenhado como um fluxo de blocos.
// =========================================================
(function () {
    const raiz = document.documentElement;
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ALTURA_TOPO = 72; // mesmo valor do scroll-padding-top

    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function topoNaPagina(el) {
        let y = 0;
        while (el) {
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return y;
    }

    // ---------- Lenis ----------
    const CAIXAS_COM_ROLAGEM = ".cel-conversa, .log, .flow-corpo, .bit-conversa";
    document.querySelectorAll(CAIXAS_COM_ROLAGEM).forEach(function (el) {
        el.setAttribute("data-lenis-prevent", "");
    });

    let lenis = null;
    if (!semMovimento && typeof window.Lenis === "function") {
        try {
            lenis = new window.Lenis({
                lerp: 0.09,
                smoothWheel: true,
                wheelMultiplier: 1,
                prevent: function (no) {
                    return !!(no && no.closest && no.closest(CAIXAS_COM_ROLAGEM));
                }
            });
            raiz.classList.add("com-inercia");
            const passo = function (t) {
                lenis.raf(t);
                requestAnimationFrame(passo);
            };
            requestAnimationFrame(passo);
        } catch (e) {
            lenis = null;
        }
    }

    window.rolarPara = function (destino) {
        const y = typeof destino === "number" ? destino : topoNaPagina(destino) - ALTURA_TOPO;
        if (lenis) {
            lenis.scrollTo(Math.max(0, y), { duration: 1.5, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
        } else {
            window.scrollTo({ top: Math.max(0, y), behavior: semMovimento ? "auto" : "smooth" });
        }
    };

    // links internos (#secao) passam pela mesma rolagem
    document.addEventListener("click", function (ev) {
        const link = ev.target.closest && ev.target.closest('a[href^="#"]');
        if (!link || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey) return;
        const id = link.getAttribute("href").slice(1);
        const alvo = id ? document.getElementById(id) : null;
        if (!alvo) return;
        ev.preventDefault();
        window.rolarPara(id === "inicio" ? 0 : alvo);
        history.replaceState(null, "", "#" + id);
    });

    // botões que pedem para o Bit guiar (ex.: fim do "Como um bot nasce")
    document.addEventListener("click", function (ev) {
        const botao = ev.target.closest && ev.target.closest("[data-guiar]");
        if (!botao) return;
        const id = botao.getAttribute("data-guiar");
        if (window.Robo) window.Robo.guiar(id, "Aqui! Manda um oi no chat.");
        else window.rolarPara(document.getElementById(id));
    });

    // ---------- trilha de blocos ----------
    const trilha = document.getElementById("trilha");
    const PARTES = [
        { id: "inicio", rotulo: "Início" },
        { id: "manifesto", rotulo: "Manifesto" },
        { id: "sobre", rotulo: "Sobre" },
        { id: "nasce", rotulo: "Como nasce" },
        { id: "demos", rotulo: "Demos" },
        { id: "automacao", rotulo: "Automação" },
        { id: "projetos", rotulo: "Projetos" },
        { id: "contato", rotulo: "Contato" }
    ].filter(function (p) { return document.getElementById(p.id); });

    if (!trilha || !PARTES.length) return;

    const itens = [];
    PARTES.forEach(function (parte, i) {
        if (i > 0) {
            const fio = document.createElement("i");
            fio.className = "trilha-fio";
            fio.setAttribute("aria-hidden", "true");
            trilha.appendChild(fio);
            itens[i - 1].fio = fio;
        }
        const a = document.createElement("a");
        a.className = "trilha-bloco";
        a.href = "#" + parte.id;
        a.innerHTML = '<span class="trilha-rotulo">' + parte.rotulo + "</span>";
        a.setAttribute("aria-label", parte.rotulo);
        trilha.appendChild(a);
        itens.push({ el: a, alvo: document.getElementById(parte.id), fio: null, topo: 0 });
    });

    function medir() {
        itens.forEach(function (item) { item.topo = topoNaPagina(item.alvo); });
        const topo = document.querySelector(".topo");
        if (topo) raiz.style.setProperty("--topo-h", topo.offsetHeight + "px");
    }

    let atual = -1;

    function atualizar() {
        const linha = window.scrollY + window.innerHeight * 0.45;
        const fim = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
        let indice = 0;
        itens.forEach(function (item, i) { if (item.topo <= linha) indice = i; });
        if (fim) indice = itens.length - 1;

        itens.forEach(function (item, i) {
            if (item.fio) {
                const proximo = itens[i + 1];
                const f = fim ? 1 : limitar((linha - item.topo) / Math.max(1, proximo.topo - item.topo), 0, 1);
                item.fio.style.setProperty("--f", f.toFixed(3));
            }
        });

        if (indice !== atual) {
            atual = indice;
            itens.forEach(function (item, i) {
                item.el.classList.toggle("passou", i < indice);
                item.el.classList.toggle("atual", i === indice);
                if (i === indice) item.el.setAttribute("aria-current", "true");
                else item.el.removeAttribute("aria-current");
            });
        }
    }

    medir();
    atualizar();
    window.addEventListener("scroll", atualizar, { passive: true });
    window.addEventListener("resize", function () { medir(); atualizar(); });
    window.addEventListener("load", function () { medir(); atualizar(); });
    if (window.ResizeObserver) new ResizeObserver(function () { medir(); atualizar(); }).observe(document.body);
    requestAnimationFrame(function () { trilha.classList.add("pronta"); });
})();
