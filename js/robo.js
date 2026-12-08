// =========================================================
// Robô que acompanha a rolagem
// No topo ele fica grande, girando nos anéis. Ao descer, encolhe e
// voa pela pista da direita: fica um pouco para trás quando a página
// anda rápido e depois alcança (subindo ou descendo junto).
// Ao chegar numa seção nova, solta o feixe e "pega" a informação.
// =========================================================
(function () {
    const raiz = document.documentElement;
    const robo = document.getElementById("robo");
    if (!robo) return;

    const escala = robo.querySelector(".robo-escala");
    const fala = document.getElementById("robo-fala");
    const principal = document.querySelector("main");
    const estacoes = Array.prototype.slice.call(document.querySelectorAll("[data-robo-fala]"));
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const comMouse = window.matchMedia("(pointer: fine)").matches;

    raiz.classList.add("robo-ativo");

    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function suave(t) { return t * t * (3 - 2 * t); }

    // ---------- onde o robô deve estar ----------
    function posicoes() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const m = principal.getBoundingClientRect();

        if (vw >= 1280) {
            return {
                topo: { x: m.right - 250, y: vh * 0.52, s: 1.45 },
                pista: { x: m.right - 170, y: vh * 0.5, s: 0.72 }
            };
        }
        if (vw >= 900) {
            return {
                topo: { x: vw - 190, y: vh * 0.5, s: 1.0 },
                pista: { x: vw - 64, y: vh - 98, s: 0.42 }
            };
        }
        return {
            topo: { x: vw / 2, y: 190, s: 0.72 },
            pista: { x: vw - 52, y: vh - 86, s: 0.34 }
        };
    }

    // ---------- estações (uma por seção) ----------
    let topos = [];

    function medirEstacoes() {
        topos = estacoes.map(function (el) {
            let y = 0;
            let atual = el;
            while (atual) {
                y += atual.offsetTop;
                atual = atual.offsetParent;
            }
            return y;
        });
    }

    function estacaoNaTela() {
        const linha = window.scrollY + window.innerHeight * 0.5;
        let indice = 0;
        topos.forEach(function (topo, i) {
            if (topo <= linha) indice = i;
        });
        // fim da página: a última seção também conta
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
            indice = estacoes.length - 1;
        }
        return indice;
    }

    // ---------- fala e gestos ----------
    let timerFala = null;
    let timerPega = null;
    let pegando = false;

    function falar(texto) {
        fala.textContent = texto;
        fala.classList.add("mostrar");
        clearTimeout(timerFala);
        timerFala = setTimeout(function () { fala.classList.remove("mostrar"); }, 2800);
    }

    function pegar() {
        pegando = true;
        robo.classList.add("pegando");
        clearTimeout(timerPega);
        timerPega = setTimeout(function () {
            pegando = false;
            robo.classList.remove("pegando");
        }, 1400);
    }

    let estacaoAtual = -1;
    let liberado = false; // espera a chegada girando terminar

    function conferirEstacao() {
        if (!liberado) return;
        const i = estacaoNaTela();
        if (i === estacaoAtual) return;
        estacaoAtual = i;

        const el = estacoes[i];
        falar(el.dataset.roboFala);
        robo.classList.toggle("acenando", el.id === "contato");
        if (i > 0 && el.id !== "contato") pegar();
    }

    // ---------- olhos seguem o mouse ----------
    let mouse = null;
    if (comMouse) {
        window.addEventListener("pointermove", function (ev) {
            mouse = { x: ev.clientX, y: ev.clientY };
        }, { passive: true });
        document.addEventListener("pointerleave", function () { mouse = null; });
    }

    // ---------- movimento ----------
    const inicio = posicoes().topo;
    let x = inicio.x;
    let y = inicio.y;
    let s = inicio.s;
    let giro = 0;
    let anterior = window.scrollY;
    let velocidade = 0;

    function quadro() {
        const vh = window.innerHeight;
        const p = posicoes();

        // quanto já saímos do topo (0 = topo, 1 = já na pista)
        const saida = suave(limitar(window.scrollY / (vh * 0.7), 0, 1));

        // velocidade da rolagem, suavizada
        const passo = window.scrollY - anterior;
        anterior = window.scrollY;
        velocidade = velocidade * 0.86 + passo * 0.14;

        let alvoX = p.topo.x + (p.pista.x - p.topo.x) * saida;
        let alvoY = p.topo.y + (p.pista.y - p.topo.y) * saida;
        const alvoS = p.topo.s + (p.pista.s - p.topo.s) * saida;

        // fica para trás e depois alcança: descendo ele sobe um pouco na tela,
        // subindo ele desce um pouco; a mola traz de volta
        const atraso = semMovimento ? 0 : limitar(-velocidade * 5, -130, 130);
        alvoY += atraso;

        const forca = semMovimento ? 1 : 0.085;
        x += (alvoX - x) * forca;
        y += (alvoY - y) * forca;
        s += (alvoS - s) * forca;

        const alvoGiro = semMovimento ? 0 : limitar(-velocidade * 0.9, -16, 16);
        giro += (alvoGiro - giro) * 0.12;

        // propulsor: forte subindo, fraco descendo
        const empuxo = limitar(1 - velocidade * 0.045, 0.45, 2.1);

        robo.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
        escala.style.transform = "scale(" + s.toFixed(3) + ") rotate(" + giro.toFixed(2) + "deg)";
        robo.style.setProperty("--s", s.toFixed(3));
        robo.style.setProperty("--empuxo", empuxo.toFixed(2));
        robo.style.setProperty("--heroi", (1 - saida).toFixed(3));

        // olhos
        let ox = 0;
        let oy = 0;
        if (pegando) {
            ox = -7;
            oy = 1;
        } else if (mouse) {
            ox = limitar((mouse.x - x) / 160, -1, 1) * 7;
            oy = limitar((mouse.y - (y - 50 * s)) / 160, -1, 1) * 5;
        } else {
            oy = limitar(velocidade * 0.4, -4, 4);
        }
        robo.style.setProperty("--ox", ox.toFixed(1) + "px");
        robo.style.setProperty("--oy", oy.toFixed(1) + "px");

        conferirEstacao();
        requestAnimationFrame(quadro);
    }

    medirEstacoes();
    window.addEventListener("resize", medirEstacoes);
    // a página muda de altura (chaves do perfil abrindo, prévias carregando)
    if (window.ResizeObserver) new ResizeObserver(medirEstacoes).observe(document.body);
    window.addEventListener("load", medirEstacoes);
    if (document.fonts) document.fonts.ready.then(medirEstacoes);

    requestAnimationFrame(quadro);

    // libera as falas depois da chegada girando
    setTimeout(function () { liberado = true; }, semMovimento ? 0 : 1900);
})();
