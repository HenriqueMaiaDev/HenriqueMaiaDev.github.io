// =========================================================
// Narrativa da rolagem
// 1. Letras do título: ao descer, o feixe do Bit suga uma a uma
//    (as mais perto primeiro). Subindo, ele devolve.
// 2. Manifesto: a frase fica presa na tela e acende palavra por palavra.
// 3. "Como um bot nasce": a seção prende e corre na horizontal. Os blocos
//    saem do contorno tracejado, os fios se desenham com uma mensagem
//    viajando, e o Bit voa até cada bloco para montar.
// Tudo é guiado pela posição da rolagem (vai e volta junto).
// =========================================================
(function () {
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SVG = "http://www.w3.org/2000/svg";

    function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function suave(t) { return t * t * (3 - 2 * t); }
    function robo() { return window.Robo || null; }

    function posNaPagina(el, ate) {
        let x = 0;
        let y = 0;
        while (el && el !== ate) {
            x += el.offsetLeft;
            y += el.offsetTop;
            el = el.offsetParent;
        }
        return { x: x, y: y };
    }

    // =====================================================
    // 1. LETRAS SUGADAS PELO FEIXE
    // =====================================================
    const titulo = document.getElementById("titulo");
    const heroConteudo = document.querySelector(".hero-conteudo");
    let letras = [];

    if (titulo && heroConteudo && !semMovimento && titulo.querySelector(".palavra")) {
        titulo.querySelectorAll(".palavra").forEach(function (palavra) {
            const texto = palavra.textContent;
            palavra.textContent = "";
            Array.from(texto).forEach(function (ch) {
                const s = document.createElement("span");
                s.className = "letra";
                s.textContent = ch;
                palavra.appendChild(s);
            });
        });
        letras = Array.prototype.map.call(titulo.querySelectorAll(".letra"), function (el) {
            return { el: el, giro: (Math.random() - 0.5) * 320, rx: 0, ry: 0, ordem: 0 };
        });
        document.documentElement.classList.add("letras-sugadas");
    }

    function medirLetras() {
        if (!letras.length) return;
        letras.forEach(function (l) {
            // posição dentro do .hero-conteudo, sem transform
            const p = posNaPagina(l.el, heroConteudo);
            l.rx = p.x + l.el.offsetWidth / 2;
            l.ry = p.y + l.el.offsetHeight / 2;
        });

        // ordem: as letras mais perto do robô vão primeiro
        const base = posNaPagina(heroConteudo, null);
        const r = robo() ? robo().topo() : { x: window.innerWidth, y: window.innerHeight / 2 };
        const dist = letras.map(function (l) {
            return Math.hypot(base.x + l.rx - r.x, base.y + l.ry - r.y);
        });
        const min = Math.min.apply(null, dist);
        const max = Math.max.apply(null, dist);
        letras.forEach(function (l, i) { l.ordem = (dist[i] - min) / Math.max(1, max - min); });
    }

    let letrasEstado = "";

    function atualizarLetras() {
        if (!letras.length) return;
        const vh = window.innerHeight;
        const q = limitar(window.scrollY / (vh * 0.75), 0, 1);
        const b = robo();

        // feixe ligado enquanto suga (no celular o robô fica em cima do título: sem feixe)
        if (b) b.feixe(window.innerWidth >= 900 && q > 0.03 && q < 0.9);

        if (q === 0) {
            if (letrasEstado !== "repouso") {
                letras.forEach(function (l) { l.el.style.transform = ""; l.el.style.opacity = ""; });
                letrasEstado = "repouso";
            }
            return;
        }
        if (q === 1) {
            if (letrasEstado !== "fim") {
                letras.forEach(function (l) { l.el.style.opacity = "0"; });
                letrasEstado = "fim";
            }
            return;
        }
        letrasEstado = "";

        const r = b ? b.posicao() : { x: window.innerWidth * 0.8, y: vh * 0.4, s: 1 };
        const alvoX = r.x;
        const alvoY = r.y - 20 * r.s;
        // o .hero-conteudo também anda e encolhe (profundidade.js): compensa
        const c = heroConteudo.getBoundingClientRect();
        const k = c.width / Math.max(1, heroConteudo.offsetWidth);

        letras.forEach(function (l) {
            const t = limitar((q - l.ordem * 0.55) / 0.45, 0, 1);
            if (t === 0) {
                if (l.el.style.transform) {
                    l.el.style.transform = "";
                    l.el.style.opacity = "";
                }
                return;
            }
            const e = t * t; // acelera ao ser puxada
            const bx = c.left + l.rx * k;
            const by = c.top + l.ry * k;
            const dx = (alvoX - bx) / k * e;
            const dy = (alvoY - by) / k * e;
            l.el.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) rotate(" +
                (l.giro * e).toFixed(1) + "deg) scale(" + (1 - 0.85 * e).toFixed(3) + ")";
            l.el.style.opacity = (1 - limitar((e - 0.7) / 0.3, 0, 1)).toFixed(3);
        });
    }

    // =====================================================
    // 2. MANIFESTO
    // =====================================================
    const manifesto = document.getElementById("manifesto");
    const frase = document.getElementById("manifesto-frase");
    let palavrasM = [];
    let manifestoTopo = 0;
    let manifestoCurso = 1;
    let ouviu = false;

    if (manifesto && frase) {
        const completo = frase.textContent.trim().replace(/\s+/g, " ");
        const visual = document.createElement("span");
        visual.setAttribute("aria-hidden", "true");

        Array.from(frase.childNodes).forEach(function (no) {
            const rosa = no.nodeType === 1;
            no.textContent.split(/(\s+)/).forEach(function (parte) {
                if (!parte) return;
                if (/^\s+$/.test(parte)) {
                    if (visual.childNodes.length) visual.appendChild(document.createTextNode(" "));
                    return;
                }
                const s = document.createElement("span");
                s.className = "mpal" + (rosa ? " rosa" : "");
                s.textContent = parte;
                visual.appendChild(s);
            });
        });

        // leitores de tela leem a frase inteira, uma vez
        const leitor = document.createElement("span");
        leitor.className = "so-leitor";
        leitor.textContent = completo;
        frase.textContent = "";
        frase.appendChild(leitor);
        frase.appendChild(visual);

        palavrasM = Array.prototype.map.call(visual.querySelectorAll(".mpal"), function (el) {
            return { el: el, l: -1 };
        });
        if (semMovimento) manifesto.classList.add("estatico");
    }

    function medirManifesto() {
        if (!manifesto) return;
        manifestoTopo = posNaPagina(manifesto, null).y;
        manifestoCurso = Math.max(1, manifesto.offsetHeight - window.innerHeight);
    }

    function atualizarManifesto() {
        if (!palavrasM.length || semMovimento) return;
        const p = (window.scrollY - manifestoTopo) / manifestoCurso;
        const n = palavrasM.length;
        const aceso = limitar((p - 0.04) / 0.74, 0, 1) * (n + 0.8);

        palavrasM.forEach(function (w, i) {
            const l = Math.round(limitar(aceso - i, 0, 1) * 100) / 100;
            if (l !== w.l) {
                w.l = l;
                w.el.style.setProperty("--l", l);
            }
        });

        // a frase fala de robô... e o Bit está ouvindo
        if (p > 0.84 && p < 1.1 && !ouviu) {
            ouviu = true;
            const b = robo();
            if (b) {
                b.emocao("susto", 900);
                b.falar("Ei, eu ouvi isso!", 2600, true);
            }
        }
        if (p < 0.3) ouviu = false;
    }

    // =====================================================
    // 3. COMO UM BOT NASCE
    // =====================================================
    const nasce = document.getElementById("nasce");
    const janela = document.getElementById("nasce-janela");
    const trilho = document.getElementById("nasce-trilho");
    const fios = document.getElementById("nasce-fios");
    const contador = document.getElementById("nasce-atual");
    const passos = trilho ? Array.prototype.slice.call(trilho.querySelectorAll(".passo")) : [];
    const blocos = passos.map(function (p) { return p.querySelector(".bloco"); }).filter(Boolean);
    const N = blocos.length;
    const finalTexto = passos[N] ? passos[N].querySelector(".passo-texto") : null;
    const FALAS = [null, "Agora o mapa!", "Bloco por bloco...", "Plugando na API!", "Sem loop: chama gente!", "No ar!"];

    let conexoes = [];
    let centros = [];
    let nasceTopo = 0;
    let nasceCurso = 1;
    let nasceAtiva = false;
    let indiceRobo = -1;
    let comemorou = false;
    let ultimoA = null;

    function criar(tag, atributos) {
        const el = document.createElementNS(SVG, tag);
        Object.keys(atributos).forEach(function (k) { el.setAttribute(k, atributos[k]); });
        return el;
    }

    function medirNasce() {
        if (!nasce || !N) return;
        nasce.style.setProperty("--passos", N);
        nasceTopo = posNaPagina(nasce, null).y;
        nasceCurso = Math.max(1, nasce.offsetHeight - window.innerHeight);
        centros = passos.map(function (p) { return p.offsetLeft + p.offsetWidth / 2; });

        const largura = trilho.scrollWidth;
        const altura = trilho.offsetHeight;
        fios.setAttribute("width", largura);
        fios.setAttribute("height", altura);
        fios.setAttribute("viewBox", "0 0 " + largura + " " + altura);
        fios.innerHTML = "";
        conexoes = [];

        for (let i = 0; i < N - 1; i++) {
            const a = posNaPagina(blocos[i], trilho);
            const b = posNaPagina(blocos[i + 1], trilho);
            const x1 = a.x + blocos[i].offsetWidth;
            const y1 = a.y + blocos[i].offsetHeight / 2;
            const x2 = b.x;
            const y2 = b.y + blocos[i + 1].offsetHeight / 2;
            const meio = (x2 - x1) / 2;
            const d = "M" + x1 + " " + y1 + " C" + (x1 + meio) + " " + y1 + " " + (x2 - meio) + " " + y2 + " " + x2 + " " + y2;

            fios.appendChild(criar("path", { d: d, class: "fio-base" }));
            const luz = criar("path", { d: d, class: "fio-luz" });
            fios.appendChild(luz);
            const saida = criar("circle", { cx: x1, cy: y1, r: 5, class: "fio-porta" });
            const entrada = criar("circle", { cx: x2, cy: y2, r: 5, class: "fio-porta" });
            const ponto = criar("circle", { cx: x1, cy: y1, r: 5.5, class: "fio-ponto" });
            fios.appendChild(saida);
            fios.appendChild(entrada);
            fios.appendChild(ponto);

            const comp = luz.getTotalLength();
            luz.style.strokeDasharray = comp;
            luz.style.strokeDashoffset = comp;
            conexoes.push({ luz: luz, ponto: ponto, saida: saida, entrada: entrada, comp: comp, f: -1 });
        }
        ultimoA = null;
    }

    function desenharConexao(c, f) {
        if (f === c.f) return;
        c.f = f;
        c.luz.style.strokeDashoffset = (c.comp * (1 - f)).toFixed(1);
        c.saida.classList.toggle("ligada", f > 0);
        c.entrada.classList.toggle("ligada", f >= 1);
        if (f > 0 && f < 1) {
            const p = c.luz.getPointAtLength(c.comp * f);
            c.ponto.setAttribute("cx", p.x.toFixed(1));
            c.ponto.setAttribute("cy", p.y.toFixed(1));
            c.ponto.classList.add("viajando");
        } else {
            c.ponto.classList.remove("viajando");
        }
    }

    function aplicarPasso(a) {
        // blocos: saem do contorno quando a linha chega
        blocos.forEach(function (bloco, k) {
            const montado = a >= k - 0.38;
            bloco.classList.toggle("montado", montado);
            passos[k].classList.toggle("ativo", montado);
        });
        if (passos[N]) passos[N].classList.toggle("ativo", a >= N - 0.3);

        // fios: o fio k nasce no bloco k e chega no k+1
        conexoes.forEach(function (c, k) {
            desenharConexao(c, Math.round(limitar((a - k - 0.08) / 0.56, 0, 1) * 1000) / 1000);
        });
    }

    function atualizarNasce() {
        if (!nasce || !N) return;
        const vw = window.innerWidth;

        if (semMovimento) {
            if (ultimoA === null) {
                nasce.classList.add("estatico");
                aplicarPasso(N);
                ultimoA = N;
            }
            return;
        }

        const p = (window.scrollY - nasceTopo) / nasceCurso;
        nasceAtiva = p > -0.18 && p < 1.04;
        const a = limitar(p * N, -1, N);
        if (a === ultimoA) return;
        ultimoA = a;

        // câmera: anda de bloco em bloco e "para" um pouco em cada um
        const ac = limitar(a, 0, N);
        const i0 = Math.floor(ac);
        const i1 = Math.min(N, i0 + 1);
        const f = suave(limitar((ac - i0 - 0.18) / 0.64, 0, 1));
        const x = centros[i0] + (centros[i1] - centros[i0]) * f;
        const deslocamento = vw / 2 - x;
        trilho.style.transform = "translate3d(" + deslocamento.toFixed(1) + "px,0,0)";
        janela.style.backgroundPosition = deslocamento.toFixed(1) + "px 0";

        aplicarPasso(a);

        // bloco em destaque e contador
        const atual = limitar(Math.floor(a + 0.38), 0, N - 1);
        blocos.forEach(function (b, k) { b.classList.toggle("atual", k === atual && a < N - 0.3); });
        if (contador) contador.textContent = String(Math.min(atual + 1, N)).padStart(2, "0");

        // o Bit monta: muda de bloco, fala e solta o feixe
        const novo = a >= N - 0.3 ? N : (a < -0.38 ? -1 : atual);
        if (novo !== indiceRobo) {
            const anterior = indiceRobo;
            indiceRobo = novo;
            const b = robo();
            if (b && nasceAtiva && novo >= 0) {
                if (novo === N) {
                    if (!comemorou) {
                        comemorou = true;
                        b.comemorar("Bot pronto!");
                    }
                } else if (novo > anterior) {
                    if (FALAS[novo]) b.falar(FALAS[novo], 2000);
                    if (vw >= 760) b.pegar(1200);
                    if (window.Som) window.Som.tocar("bloco");
                }
            }
        }
        if (a < N - 1) comemorou = false;
    }

    function alvoDoRobo() {
        if (!nasceAtiva || indiceRobo < 0) return null;
        const el = indiceRobo < N ? blocos[indiceRobo] : finalTexto;
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (vw < 760) {
            return { x: limitar(r.right - 26, 40, vw - 40), y: limitar(r.top - 42, 96, vh - 60), s: 0.36 };
        }
        return {
            x: limitar(r.right + 86, 90, vw - 70),
            y: limitar(r.top + Math.min(r.height / 2, 110), 130, vh - 120),
            s: 0.56
        };
    }

    // =====================================================
    // laço e medidas
    // =====================================================
    function medirTudo() {
        medirLetras();
        medirManifesto();
        medirNasce();
    }

    function quadro() {
        atualizarLetras();
        atualizarManifesto();
        atualizarNasce();
        requestAnimationFrame(quadro);
    }

    if (robo() && !semMovimento) robo().seguir(alvoDoRobo);

    medirTudo();
    window.addEventListener("resize", medirTudo);
    window.addEventListener("load", medirTudo);
    if (document.fonts) document.fonts.ready.then(medirTudo);
    if (window.ResizeObserver) new ResizeObserver(medirTudo).observe(document.body);
    requestAnimationFrame(quadro);
})();
