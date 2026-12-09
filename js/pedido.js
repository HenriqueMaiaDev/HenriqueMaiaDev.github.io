// =========================================================
// Pedido pelo WhatsApp
// O Bit faz poucas perguntas (botões ou texto), a comanda ao lado se
// preenche e no fim um botão abre o WhatsApp do Henrique com a mensagem
// escrita. Tudo no navegador: sem servidor, sem formulário, sem IA.
// Abre por qualquer elemento com data-pedido (data-pedido="site" já
// começa sabendo que a pessoa quer um site).
// =========================================================
(function () {
    const raiz = document.getElementById("pedido");
    if (!raiz) return;

    const caixa = raiz.querySelector(".pedido-caixa");
    const conversa = document.getElementById("pedido-conversa");
    const opcoes = document.getElementById("pedido-opcoes");
    const form = document.getElementById("pedido-form");
    const input = document.getElementById("pedido-input");
    const status = document.getElementById("pedido-status");
    const campos = document.getElementById("pedido-campos");
    const numero = document.getElementById("pedido-num");
    const carimbo = document.getElementById("pedido-carimbo");
    const enviar = document.getElementById("pedido-enviar");
    const recomecar = document.getElementById("pedido-recomecar");

    // o número montado aos pedaços, só na hora de gerar o link
    const ZAP = ["55", "16", "99344", "4939"];
    const STATUS = "monta seu pedido para o Henrique";

    const QUER = {
        site: "Um site",
        bot: "Um chatbot",
        dois: "Os dois",
        conversa: "Só quero conversar"
    };

    let respostas = {};
    let passo = 0;
    let sessao = 0;          // cancela conversas antigas ao recomeçar
    let aguardando = null;   // o passo que espera texto
    let ultimoFoco = null;

    function robo() { return window.Robo || null; }
    function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function primeiroNome() { return (respostas.nome || "").split(" ")[0]; }

    // ---------- os passos da conversa ----------
    const PASSOS = [
        {
            campo: "quer",
            pergunta: function () { return "O que você precisa?"; },
            opcoes: function () { return [QUER.site, QUER.bot, QUER.dois, QUER.conversa]; },
            reacao: function (v) {
                if (v === QUER.site) return "Boa! Site feito sob medida, nada de modelo pronto.";
                if (v === QUER.bot) return "Opa, essa é a especialidade dele.";
                if (v === QUER.dois) return "Combo completo. Gostei.";
                return "Claro! Só preciso de duas coisinhas.";
            }
        },
        {
            campo: "tipo",
            pula: function () { return respostas.quer === QUER.conversa; },
            pergunta: function () { return respostas.quer === QUER.bot ? "Pra que seria o bot?" : "Que tipo de site?"; },
            opcoes: function () {
                return respostas.quer === QUER.bot
                    ? ["Atendimento", "Vendas", "Agendamento", "Outra coisa"]
                    : ["Apresentação da empresa", "Cardápio ou catálogo", "Agendamento", "Outra coisa"];
            }
        },
        {
            campo: "ideia",
            pula: function () { return respostas.quer === QUER.conversa; },
            pergunta: function () { return "Me conta em uma frase o que você imagina."; },
            texto: "Ex.: o cliente vê o cardápio e pede pelo WhatsApp",
            opcoes: function () { return ["Prefiro explicar pra ele"]; },
            semValor: "Prefiro explicar pra ele"
        },
        {
            campo: "empresa",
            pergunta: function () { return "Qual o nome da empresa?"; },
            texto: "Nome da empresa",
            opcoes: function () { return ["Ainda não tem nome"]; },
            semValor: "Ainda não tem nome"
        },
        {
            campo: "nome",
            pergunta: function () { return "E o seu nome?"; },
            texto: "Seu nome",
            obrigatorio: true
        },
        {
            campo: "prazo",
            pula: function () { return respostas.quer === QUER.conversa; },
            pergunta: function () { return "Prazer, " + primeiroNome() + "! Tem prazo?"; },
            opcoes: function () { return ["Pra ontem", "Este mês", "Sem pressa"]; },
            reacao: function (v) {
                if (v === "Pra ontem") return "Anotado. Vou avisar que é urgente.";
                return null;
            }
        }
    ];

    // ---------- conversa ----------
    function rolarParaFim() { conversa.scrollTop = conversa.scrollHeight; }

    function balao(texto, deQuem) {
        const el = document.createElement("div");
        el.className = "bit-msg " + (deQuem === "eu" ? "bit-meu" : "bit-dele");
        el.textContent = texto;
        conversa.appendChild(el);
        rolarParaFim();
        return el;
    }

    async function botFala(texto, s) {
        const d = document.createElement("div");
        d.className = "bit-msg bit-dele bit-digitando";
        d.setAttribute("aria-label", "Bit está digitando");
        d.innerHTML = "<i></i><i></i><i></i>";
        conversa.appendChild(d);
        rolarParaFim();
        status.textContent = "digitando…";
        await esperar(Math.min(1100, 420 + texto.length * 14));
        d.remove();
        if (s !== sessao) return false;
        status.textContent = STATUS;
        balao(texto, "bit");
        if (window.Som) window.Som.tocar("fala", texto.length);
        return true;
    }

    function limparOpcoes() { opcoes.innerHTML = ""; }

    function mostrarOpcoes(lista) {
        limparOpcoes();
        lista.forEach(function (rotulo, i) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "bit-chip";
            b.style.animationDelay = (i * 60) + "ms";
            b.textContent = rotulo;
            b.addEventListener("click", function () { responder(rotulo); });
            opcoes.appendChild(b);
        });
    }

    function liberarTexto(dica) {
        input.disabled = !dica;
        input.placeholder = dica || "Escolha uma opção acima";
        input.value = "";
        if (dica) input.focus({ preventScroll: true });
    }

    async function perguntar(s) {
        while (passo < PASSOS.length && PASSOS[passo].pula && PASSOS[passo].pula()) passo++;
        if (passo >= PASSOS.length) return finalizar(s);

        const p = PASSOS[passo];
        if (!(await botFala(p.pergunta(), s))) return;
        aguardando = p;
        mostrarOpcoes(p.opcoes ? p.opcoes() : []);
        liberarTexto(p.texto || null);
        if (!p.texto && opcoes.firstChild) opcoes.firstChild.focus({ preventScroll: true });
    }

    async function responder(valor) {
        const p = aguardando;
        if (!p) return;
        valor = valor.trim().replace(/\s+/g, " ").slice(0, 160);
        if (!valor) return;
        const s = sessao;
        aguardando = null;
        limparOpcoes();
        liberarTexto(null);
        balao(valor, "eu");

        const guardado = p.semValor && valor === p.semValor ? "" : valor;
        if (p.obrigatorio && guardado.length < 2) {
            await botFala("Me diz como posso te chamar?", s);
            aguardando = p;
            liberarTexto(p.texto);
            return;
        }
        respostas[p.campo] = guardado;
        preencher(p.campo, guardado || valor);

        const reacao = p.reacao ? p.reacao(valor) : null;
        if (reacao && !(await botFala(reacao, s))) return;
        passo++;
        perguntar(s);
    }

    // ---------- comanda ----------
    function preencher(campo, valor) {
        const linha = campos.querySelector('[data-campo="' + campo + '"]');
        if (!linha) return;
        linha.querySelector("dd").textContent = valor;
        linha.classList.remove("ok");
        void linha.offsetWidth;
        linha.classList.add("ok");
    }

    function mensagem() {
        const r = respostas;
        const linhas = ["Oi, Henrique! Vim pelo seu site."];
        linhas.push("Sou " + r.nome + (r.empresa ? ", da " + r.empresa : "") + ".");
        if (r.quer === QUER.conversa) {
            linhas.push("Queria conversar com você.");
        } else {
            const quer = { "Um site": "um site", "Um chatbot": "um chatbot", "Os dois": "um site e um chatbot" }[r.quer] || r.quer;
            linhas.push("Quero " + quer + (r.tipo ? " (" + r.tipo.toLowerCase() + ")" : "") + ".");
            if (r.ideia) linhas.push("A ideia: " + r.ideia);
            if (r.prazo) linhas.push("Prazo: " + r.prazo.toLowerCase() + ".");
        }
        return linhas.join("\n");
    }

    async function finalizar(s) {
        const link = "https://wa.me/" + ZAP.join("") + "?text=" + encodeURIComponent(mensagem());
        enviar.href = link;
        enviar.removeAttribute("aria-disabled");
        enviar.removeAttribute("tabindex");
        raiz.classList.add("pronto");
        carimbo.classList.add("ok");
        if (!(await botFala("Pronto, " + primeiroNome() + "! Seu pedido está montado.", s))) return;
        if (!(await botFala("Toca no botão e o WhatsApp abre com tudo escrito. É só mandar.", s))) return;

        // no celular a comanda fica escondida: o botão vem para a conversa
        const linha = document.createElement("div");
        linha.className = "bit-acoes pedido-acao-chat";
        const a = enviar.cloneNode(true);
        a.removeAttribute("id");
        a.className = "bit-acao";
        linha.appendChild(a);
        conversa.appendChild(linha);
        rolarParaFim();
        (window.innerWidth < 900 ? a : enviar).focus({ preventScroll: true });
    }

    function aoEnviar(ev) {
        const alvo = ev.target.closest('a[href^="https://wa.me/"]');
        if (!alvo || !raiz.classList.contains("pronto")) {
            if (ev.target.closest("#pedido-enviar")) ev.preventDefault();
            return;
        }
        const b = robo();
        if (b) b.comemorar("Pedido a caminho!");
        setTimeout(fechar, 400);
    }

    // ---------- abrir, fechar, recomeçar ----------
    function zerar() {
        sessao++;
        respostas = {};
        passo = 0;
        aguardando = null;
        conversa.innerHTML = "";
        limparOpcoes();
        liberarTexto(null);
        campos.querySelectorAll("[data-campo]").forEach(function (l) {
            l.classList.remove("ok");
            l.querySelector("dd").textContent = "";
        });
        carimbo.classList.remove("ok");
        raiz.classList.remove("pronto");
        enviar.href = "#";
        enviar.setAttribute("aria-disabled", "true");
        enviar.setAttribute("tabindex", "-1");
        numero.textContent = String(1000 + Math.floor(Math.random() * 9000));
        status.textContent = STATUS;
    }

    async function comecar(preset) {
        zerar();
        const s = sessao;
        if (!(await botFala("Oi! Eu sou o Bit. Vou montar seu pedido e mandar pro Henrique pelo WhatsApp.", s))) return;
        if (preset === "site") {
            respostas.quer = QUER.site;
            preencher("quer", QUER.site);
            if (!(await botFala("Vi que você quer um site. Bora!", s))) return;
            passo = 1;
        }
        perguntar(s);
    }

    function aberto() { return !raiz.hidden; }

    function abrir(preset) {
        if (window.BitChat && window.BitChat.aberto()) window.BitChat.fechar(true);
        ultimoFoco = document.activeElement;
        raiz.hidden = false;
        document.documentElement.classList.add("pedido-aberto");
        if (window.travarRolagem) window.travarRolagem(true);
        requestAnimationFrame(function () { raiz.classList.add("aberto"); });
        const b = robo();
        if (b) b.emocao("feliz", 1400);
        // só recomeça se não há um pedido pela metade (ou se veio pedindo site)
        if (!conversa.childNodes.length || raiz.classList.contains("pronto") || preset) comecar(preset);
    }

    function fechar() {
        if (!aberto()) return;
        raiz.classList.remove("aberto");
        document.documentElement.classList.remove("pedido-aberto");
        if (window.travarRolagem) window.travarRolagem(false);
        setTimeout(function () { if (!raiz.classList.contains("aberto")) raiz.hidden = true; }, 300);
        if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll: true });
    }

    // ---------- eventos ----------
    document.addEventListener("click", function (ev) {
        const gatilho = ev.target.closest("[data-pedido]");
        if (gatilho) {
            ev.preventDefault();
            abrir(gatilho.getAttribute("data-pedido") || null);
            return;
        }
        if (aberto() && ev.target.closest("[data-pedido-fechar]")) fechar();
    });

    raiz.addEventListener("click", aoEnviar);

    form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (aguardando && !input.disabled) responder(input.value);
    });

    recomecar.addEventListener("click", function () { comecar(null); });

    document.addEventListener("keydown", function (ev) {
        if (!aberto()) return;
        if (ev.key === "Escape") {
            ev.preventDefault();
            fechar();
            return;
        }
        // mantém o foco dentro da janela
        if (ev.key === "Tab") {
            const focaveis = Array.prototype.filter.call(
                caixa.querySelectorAll("button, input, a[href]"),
                function (el) { return !el.disabled && el.getAttribute("tabindex") !== "-1" && el.offsetParent !== null; }
            );
            if (!focaveis.length) return;
            const primeiro = focaveis[0];
            const ultimo = focaveis[focaveis.length - 1];
            if (ev.shiftKey && document.activeElement === primeiro) {
                ev.preventDefault();
                ultimo.focus();
            } else if (!ev.shiftKey && document.activeElement === ultimo) {
                ev.preventDefault();
                primeiro.focus();
            }
        }
    });

    window.Pedido = { abrir: abrir, fechar: fechar, aberto: aberto };
})();
