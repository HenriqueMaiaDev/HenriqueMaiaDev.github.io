// =========================================================
// Demo 1: bot de atendimento da "Fornada Bolos Caseiros" (fictícia)
// Mostra a conversa, o mapa do fluxo e um log do que acontece por trás.
// =========================================================
(function () {
    const conversa = document.getElementById("chat-conversa");
    const sugestoes = document.getElementById("chat-sugestoes");
    const form = document.getElementById("chat-form");
    const input = document.getElementById("chat-input");
    const status = document.getElementById("chat-status");
    const log = document.getElementById("log");
    const mapa = document.getElementById("mapa");

    // ---------- mapa do fluxo ----------
    // Colunas por momento da conversa, como os blocos ficam no Builder.
    const LARGURA = 92;
    const ALTURA = 30;
    const COLUNAS = [8, 125, 242, 359, 460];

    const NOS = {
        inicio:     { rotulo: "Início",         col: 0, y: 95 },
        menu:       { rotulo: "Menu",           col: 1, y: 95 },
        entender:   { rotulo: "Entender texto", col: 1, y: 175 },
        naoEntendi: { rotulo: "Não entendi",    col: 1, y: 255 },
        pedirCpf:   { rotulo: "Pedir CPF",      col: 2, y: 35 },
        sabores:    { rotulo: "Sabores",        col: 2, y: 135 },
        atendente:  { rotulo: "Atendente",      col: 2, y: 255 },
        apiPedidos: { rotulo: "API encomendas", col: 3, y: 35 },
        status:     { rotulo: "Status",         col: 3, y: 95 },
        protocolo:  { rotulo: "Encomendar",     col: 3, y: 155 },
        maisAlgo:   { rotulo: "Algo mais?",     col: 4, y: 95 },
        avaliacao:  { rotulo: "Avaliação",      col: 4, y: 175 },
        fim:        { rotulo: "Fim",            col: 4, y: 255 }
    };

    const ARESTAS = [
        ["inicio", "menu"], ["menu", "entender"], ["entender", "naoEntendi"],
        ["naoEntendi", "menu"], ["naoEntendi", "atendente"],
        ["menu", "pedirCpf"], ["menu", "sabores"], ["menu", "atendente"],
        ["entender", "pedirCpf"], ["entender", "sabores"], ["entender", "atendente"],
        ["pedirCpf", "apiPedidos"], ["apiPedidos", "status"], ["status", "maisAlgo"],
        ["sabores", "protocolo"], ["protocolo", "maisAlgo"],
        ["maisAlgo", "menu"], ["maisAlgo", "avaliacao"], ["avaliacao", "fim"], ["atendente", "fim"]
    ];

    const NOMES_COLUNAS = ["entrada", "menu", "assunto", "sistema", "fechamento"];
    const SVG = "http://www.w3.org/2000/svg";

    function desenharMapa() {
        mapa.innerHTML = "";

        NOMES_COLUNAS.forEach(function (nome, i) {
            const t = document.createElementNS(SVG, "text");
            t.setAttribute("class", "coluna");
            t.setAttribute("x", COLUNAS[i] + LARGURA / 2);
            t.setAttribute("y", 320);
            t.setAttribute("text-anchor", "middle");
            t.textContent = nome;
            mapa.appendChild(t);
        });

        ARESTAS.forEach(function (par) {
            const caminho = document.createElementNS(SVG, "path");
            caminho.setAttribute("class", "aresta");
            caminho.setAttribute("d", tracado(NOS[par[0]], NOS[par[1]]));
            caminho.dataset.aresta = par[0] + ">" + par[1];
            mapa.appendChild(caminho);
        });

        Object.keys(NOS).forEach(function (id) {
            const no = NOS[id];
            const g = document.createElementNS(SVG, "g");
            g.setAttribute("class", "no");
            g.dataset.no = id;

            const r = document.createElementNS(SVG, "rect");
            r.setAttribute("x", COLUNAS[no.col]);
            r.setAttribute("y", no.y);
            r.setAttribute("width", LARGURA);
            r.setAttribute("height", ALTURA);
            r.setAttribute("rx", 7);

            const t = document.createElementNS(SVG, "text");
            t.setAttribute("x", COLUNAS[no.col] + LARGURA / 2);
            t.setAttribute("y", no.y + ALTURA / 2 + 4);
            t.setAttribute("text-anchor", "middle");
            t.textContent = no.rotulo;

            g.appendChild(r);
            g.appendChild(t);
            mapa.appendChild(g);
        });
    }

    function tracado(de, para) {
        const x1 = COLUNAS[de.col];
        const x2 = COLUNAS[para.col];

        // mesma coluna: desce reto, ou volta por um laço à esquerda
        if (de.col === para.col) {
            const cx = x1 + LARGURA / 2;
            if (para.y > de.y) {
                return "M" + cx + "," + (de.y + ALTURA) + " L" + cx + "," + para.y;
            }
            return "M" + x1 + "," + (de.y + ALTURA / 2) +
                " C" + (x1 - 30) + "," + (de.y + ALTURA / 2) + " " + (x1 - 30) + "," + (para.y + ALTURA / 2) +
                " " + x1 + "," + (para.y + ALTURA / 2);
        }

        // voltando para uma coluna anterior: passa por cima
        if (para.col < de.col) {
            const sx = x1 + LARGURA / 2;
            const tx = x2 + LARGURA / 2;
            return "M" + sx + "," + de.y + " C" + sx + ",-12 " + tx + ",-12 " + tx + "," + para.y;
        }

        // seguindo em frente
        const sy = de.y + ALTURA / 2;
        const ty = para.y + ALTURA / 2;
        const meio = (x1 + LARGURA + x2) / 2;
        return "M" + (x1 + LARGURA) + "," + sy + " C" + meio + "," + sy + " " + meio + "," + ty + " " + x2 + "," + ty;
    }

    // ---------- estado da conversa ----------
    let estado = {};

    function estadoInicial() {
        return {
            atual: null,
            etapa: "menu",
            tentativasCpf: 0,
            naoEntendi: 0,
            ocupado: false
        };
    }

    function irPara(id) {
        const anterior = estado.atual;
        estado.atual = id;

        if (anterior) {
            const aresta = mapa.querySelector('[data-aresta="' + anterior + ">" + id + '"]');
            if (aresta) aresta.classList.add("visitada");
        }

        mapa.querySelectorAll(".no").forEach(function (g) {
            g.classList.remove("atual");
        });
        const no = mapa.querySelector('[data-no="' + id + '"]');
        no.classList.add("atual", "visitado");

        registrar("bloco", NOS[id].rotulo);
    }

    // ---------- log ----------
    function registrar(tipo, texto, classe) {
        const linha = document.createElement("div");
        linha.className = "log-linha " + (classe || "");

        const t = document.createElement("span");
        t.className = "log-tipo";
        t.textContent = tipo;

        const x = document.createElement("span");
        x.className = "log-texto";
        x.textContent = typeof texto === "string" ? texto : JSON.stringify(texto);

        linha.appendChild(t);
        linha.appendChild(x);
        log.appendChild(linha);
        log.scrollTop = log.scrollHeight;
    }

    // ---------- mensagens ----------
    function formatar(texto) {
        const seguro = texto
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        return seguro.replace(/\*([^*]+)\*/g, "<strong>$1</strong>");
    }

    function hora() {
        const d = new Date();
        return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    }

    function adicionarMensagem(texto, quem) {
        const div = document.createElement("div");
        div.className = "msg msg-" + quem;
        div.innerHTML = formatar(texto) + (quem === "sistema" ? "" : "<small>" + hora() + "</small>");
        conversa.appendChild(div);
        conversa.scrollTop = conversa.scrollHeight;
    }

    function esperar(ms) {
        return new Promise(function (resolver) { setTimeout(resolver, ms); });
    }

    async function bot(texto, pausa) {
        const digitando = document.createElement("div");
        digitando.className = "msg msg-bot msg-digitando";
        digitando.innerHTML = "<i></i><i></i><i></i>";
        conversa.appendChild(digitando);
        conversa.scrollTop = conversa.scrollHeight;
        status.textContent = "digitando...";

        await esperar(pausa || Math.min(450 + texto.length * 9, 1300));

        digitando.remove();
        status.textContent = "online";
        adicionarMensagem(texto, "bot");
    }

    function desativarBotoes() {
        conversa.querySelectorAll(".msg-botoes button").forEach(function (b) {
            b.disabled = true;
        });
    }

    function botoes(lista) {
        const grupo = document.createElement("div");
        grupo.className = "msg-botoes";

        lista.forEach(function (item) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = item.titulo;
            b.addEventListener("click", function () {
                if (estado.ocupado) return;
                estado.viaTexto = false;
                desativarBotoes();
                adicionarMensagem(item.titulo, "eu");
                registrar("escolha", item.id);
                executar(item.acao);
            });
            grupo.appendChild(b);
        });

        conversa.appendChild(grupo);
        conversa.scrollTop = conversa.scrollHeight;
    }

    function sugerir(lista) {
        sugestoes.innerHTML = "";
        lista.forEach(function (item) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = item.titulo;
            b.addEventListener("click", function () {
                if (estado.ocupado) return;
                enviarTexto(item.texto());
            });
            sugestoes.appendChild(b);
        });
    }

    // Roda um passo do bot sem deixar o usuário atropelar.
    async function executar(passo) {
        estado.ocupado = true;
        input.disabled = true;
        try {
            await passo();
        } catch (erro) {
            registrar("erro", String(erro), "erro");
        } finally {
            estado.ocupado = false;
            input.disabled = false;
            // devolve o foco só para quem está digitando, não para quem clicou num botão
            if (estado.viaTexto && window.matchMedia("(pointer: fine)").matches) input.focus({ preventScroll: true });
        }
    }

    // ---------- CPF ----------
    function cpfValido(cpf) {
        if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
        return digitoCpf(cpf.slice(0, 9)) === Number(cpf[9]) &&
            digitoCpf(cpf.slice(0, 10)) === Number(cpf[10]);
    }

    function digitoCpf(base) {
        let soma = 0;
        for (let i = 0; i < base.length; i++) {
            soma += Number(base[i]) * (base.length + 1 - i);
        }
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    }

    function gerarCpf() {
        let base = "";
        for (let i = 0; i < 9; i++) base += Math.floor(Math.random() * 10);
        base += digitoCpf(base);
        base += digitoCpf(base);
        return base.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }

    function mascararCpf(cpf) {
        return "***." + cpf.slice(3, 6) + "." + cpf.slice(6, 9) + "-**";
    }

    // ---------- datas ----------
    function data(dias) {
        const d = new Date();
        d.setDate(d.getDate() + dias);
        return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0");
    }

    // ---------- intenção (bem simples, por palavra-chave) ----------
    const INTENCOES = [
        { nome: "CONSULTAR_PEDIDO", palavras: ["pedido", "entrega", "chegou", "chega", "cade", "status", "acompanhar", "minha encomenda", "meu bolo"] },
        { nome: "VER_SABORES",      palavras: ["sabor", "cardapio", "preco", "valor", "quanto", "milho", "chocolate", "cenoura", "encomendar", "quero um", "comprar"] },
        { nome: "FALAR_ATENDENTE",  palavras: ["atendente", "humano", "pessoa", "alguem", "falar com", "reclama"] },
        { nome: "ENCERRAR",         palavras: ["tchau", "obrigad", "valeu", "so isso", "encerrar"] },
        { nome: "SAUDACAO",         palavras: ["oi", "ola", "bom dia", "boa tarde", "boa noite", "menu", "inicio", "opcoes"] }
    ];

    function semAcento(texto) {
        return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    }

    function entender(texto) {
        const limpo = " " + semAcento(texto).replace(/[^a-z0-9 ]/g, " ") + " ";
        let melhor = { intent: "NAO_ENTENDI", confianca: 0.21 };

        INTENCOES.forEach(function (intencao) {
            const acertos = intencao.palavras.filter(function (p) {
                return p.length <= 3 ? limpo.includes(" " + p + " ") : limpo.includes(p);
            }).length;
            if (acertos === 0) return;
            const confianca = Math.min(0.74 + acertos * 0.11 + Math.random() * 0.04, 0.98);
            if (confianca > melhor.confianca) {
                melhor = { intent: intencao.nome, confianca: Number(confianca.toFixed(2)) };
            }
        });

        return melhor;
    }

    // ---------- passos do fluxo ----------
    const SABORES = {
        milho: { nome: "Milho com queijo", preco: "R$ 42,00" },
        chocolate: { nome: "Chocolate", preco: "R$ 48,00" },
        cenoura: { nome: "Cenoura com cobertura de chocolate", preco: "R$ 45,00" }
    };

    async function inicio() {
        irPara("inicio");
        await bot("Oi! Eu sou a Lia, assistente virtual da *Fornada Bolos Caseiros*.", 700);
        await menu(true);
    }

    async function menu(primeiraVez) {
        irPara("menu");
        estado.etapa = "menu";
        sugerir([]);
        await bot(primeiraVez
            ? "Como posso te ajudar? Escolha uma opção ou escreva do seu jeito."
            : "Certo! Em que mais posso ajudar?");
        botoes([
            { id: "ver_sabores", titulo: "Ver sabores", acao: sabores },
            { id: "acompanhar_encomenda", titulo: "Acompanhar encomenda", acao: pedirCpf },
            { id: "falar_atendente", titulo: "Falar com atendente", acao: function () { return atendente("pedido do cliente"); } }
        ]);
    }

    async function pedirCpf() {
        irPara("pedirCpf");
        estado.etapa = "cpf";
        estado.tentativasCpf = 0;
        await bot("Para achar sua encomenda, me manda o *CPF* de quem encomendou. Pode ser só os números.");
        sugerir([{ titulo: "usar CPF de exemplo", texto: gerarCpf }]);
    }

    // o Bit (robô do site) reage ao que acontece na demo
    function avisarRobo(detalhe) {
        window.dispatchEvent(new CustomEvent("robo", { detail: detalhe }));
    }

    async function validarCpf(texto) {
        const cpf = texto.replace(/\D/g, "");

        if (!cpfValido(cpf)) {
            estado.tentativasCpf++;
            const motivo = cpf.length !== 11 ? "tamanho " + cpf.length + " (esperado 11)" : "dígito verificador não confere";
            registrar("validação", "cpf inválido: " + motivo + " · tentativa " + estado.tentativasCpf + "/3", "erro");

            if (estado.tentativasCpf >= 3) {
                sugerir([]);
                await bot("Não consegui validar o CPF. Vou te passar para alguém da equipe, tá?");
                await atendente("cpf inválido 3x");
                return;
            }
            avisarRobo({ fala: "Opa, CPF errado!", emocao: "susto", ms: 900 });
            await bot("Hmm, esse CPF não parece válido. Confere e me manda de novo?");
            return;
        }

        sugerir([]);
        registrar("variável", "cpf = " + mascararCpf(cpf));
        await consultarPedidos(cpf);
    }

    async function consultarPedidos(cpf) {
        irPara("apiPedidos");
        estado.etapa = "aguardando";
        registrar("api", "GET /v1/encomendas?cpf=" + mascararCpf(cpf), "api");

        const digitando = bot("Achei 2 encomendas no seu CPF:\n\n" +
            "*2041* · Bolo de chocolate · R$ 48,00\n" +
            "*2056* · Bolo de cenoura com cobertura de chocolate · R$ 45,00\n\n" +
            "Qual você quer acompanhar?", 1400);
        await esperar(900);
        registrar("resposta", "200 OK · 2 encomendas · " + (240 + Math.floor(Math.random() * 160)) + " ms", "api");
        await digitando;

        estado.etapa = "escolherPedido";
        botoes([
            { id: "encomenda_2041", titulo: "Encomenda 2041", acao: function () { return mostrarPedido("2041"); } },
            { id: "encomenda_2056", titulo: "Encomenda 2056", acao: function () { return mostrarPedido("2056"); } }
        ]);
    }

    async function mostrarPedido(numero) {
        irPara("status");
        registrar("variável", "encomenda = " + numero);

        if (numero === "2041") {
            await bot("*Encomenda 2041* · Bolo de chocolate\n\n" +
                "✓ Pagamento aprovado · " + data(-1) + "\n" +
                "✓ Saiu do forno · hoje, 10h\n" +
                "✓ Saiu para entrega · hoje\n\n" +
                "Previsão: chega *hoje até as 17h*.", 1200);
        } else {
            await bot("*Encomenda 2056* · Bolo de cenoura com cobertura de chocolate\n\n" +
                "Aguardando o pagamento do Pix.\n\n" +
                "Assim que o pagamento cair, o bolo vai para o forno e fica pronto em até 1 dia.", 1200);
        }
        registrar("tracking", "acompanhar_encomenda · status = " + (numero === "2041" ? "em_rota" : "aguardando_pagamento"));
        await maisAlgo();
    }

    async function sabores() {
        irPara("sabores");
        estado.etapa = "sabores";
        await bot("Nossos bolos são feitos no dia, com receita caseira. Bolo inteiro, serve umas 12 fatias:\n\n" +
            "*Milho com queijo* · " + SABORES.milho.preco + "\n" +
            "*Chocolate* · " + SABORES.chocolate.preco + "\n" +
            "*Cenoura com cobertura de chocolate* · " + SABORES.cenoura.preco + "\n\n" +
            "Quer encomendar algum?", 1200);
        registrar("tracking", "ver_sabores");
        botoes([
            { id: "sabor_milho", titulo: "Milho com queijo", acao: function () { return encomendar("milho"); } },
            { id: "sabor_chocolate", titulo: "Chocolate", acao: function () { return encomendar("chocolate"); } },
            { id: "sabor_cenoura", titulo: "Cenoura com cobertura", acao: function () { return encomendar("cenoura"); } }
        ]);
    }

    async function encomendar(chave) {
        irPara("protocolo");
        const sabor = SABORES[chave];
        const numero = String(2100 + Math.floor(Math.random() * 800));
        registrar("variável", "sabor = " + chave);
        registrar("api", 'POST /v1/encomendas {"sabor":"' + chave + '","canal":"whatsapp"}', "api");
        const digitando = bot("Anotado! Encomenda *" + numero + "*:\n" +
            "Bolo de " + sabor.nome.toLowerCase() + " · " + sabor.preco + "\n\n" +
            "Fica pronto amanhã a partir das 10h. Te mando a chave Pix por aqui.", 1300);
        await esperar(800);
        registrar("resposta", "201 Created · encomenda " + numero, "api");
        await digitando;
        avisarRobo({ fala: "Hmm, bolo de " + (chave === "milho" ? "milho" : chave) + "...", emocao: "feliz", ms: 1400 });
        await maisAlgo();
    }

    async function maisAlgo() {
        irPara("maisAlgo");
        estado.etapa = "maisAlgo";
        await bot("Posso ajudar em algo mais?", 700);
        botoes([
            { id: "sim", titulo: "Sim", acao: function () { return menu(false); } },
            { id: "nao", titulo: "Não, obrigado", acao: avaliacao }
        ]);
    }

    async function avaliacao() {
        irPara("avaliacao");
        estado.etapa = "avaliacao";
        await bot("Que bom que pude ajudar! Como foi o atendimento?", 800);
        botoes([
            { id: "otimo", titulo: "Ótimo", acao: function () { return fim("otimo"); } },
            { id: "bom", titulo: "Bom", acao: function () { return fim("bom"); } },
            { id: "ruim", titulo: "Ruim", acao: function () { return fim("ruim"); } }
        ]);
    }

    async function fim(nota) {
        registrar("tracking", "avaliacao = " + nota);
        if (nota === "otimo") avisarRobo({ comemorar: true, fala: "Nota máxima!" });
        else if (nota === "ruim") avisarRobo({ fala: "Poxa... anotado.", ms: 1400 });
        irPara("fim");
        estado.etapa = "fim";
        await bot(nota === "ruim"
            ? "Poxa, obrigada por avisar. Vou repassar para a equipe melhorar. Até a próxima!"
            : "Obrigada! Até a próxima.", 900);
        adicionarMensagem("Conversa encerrada · toque em ↺ para recomeçar", "sistema");
    }

    async function atendente(motivo) {
        irPara("atendente");
        estado.etapa = "fim";
        sugerir([]);
        await bot("Certo! Vou te passar para alguém da equipe. Já já te respondem por aqui.");
        registrar("transbordo", "fila = atendimento_geral · motivo = " + motivo);
        avisarRobo({ fala: "Foi para o atendente humano.", ms: 1800 });
        irPara("fim");
        adicionarMensagem("Conversa transferida para a fila Atendimento geral\n(na demo, termina aqui · ↺ para recomeçar)", "sistema");
    }

    async function naoEntendi() {
        irPara("naoEntendi");
        estado.naoEntendi++;

        if (estado.naoEntendi >= 2) {
            await bot("Desculpa, ainda não consegui entender.");
            await atendente("não entendeu 2x");
            return;
        }
        await bot("Hmm, não entendi muito bem. Pode escolher uma das opções abaixo?");
        await menu(false);
    }

    // ---------- texto livre ----------
    async function responderTexto(texto) {
        if (estado.etapa === "cpf") {
            await validarCpf(texto);
            return;
        }

        if (estado.etapa === "fim") {
            reiniciar();
            return;
        }

        const limpo = semAcento(texto);

        if (estado.etapa === "escolherPedido") {
            if (limpo.includes("2041")) { desativarBotoes(); await mostrarPedido("2041"); return; }
            if (limpo.includes("2056")) { desativarBotoes(); await mostrarPedido("2056"); return; }
        }

        // escolhendo o sabor por texto ("quero o de cenoura")
        if (estado.etapa === "sabores") {
            if (limpo.includes("cenoura")) { desativarBotoes(); await encomendar("cenoura"); return; }
            if (limpo.includes("milho") || limpo.includes("queijo")) { desativarBotoes(); await encomendar("milho"); return; }
            if (limpo.includes("chocolate")) { desativarBotoes(); await encomendar("chocolate"); return; }
        }

        if (estado.etapa === "maisAlgo") {
            if (/^(sim|s|quero)\b/.test(limpo)) { desativarBotoes(); await menu(false); return; }
            if (/^(nao|n)\b/.test(limpo)) { desativarBotoes(); await avaliacao(); return; }
        }

        if (estado.etapa === "avaliacao") {
            desativarBotoes();
            await fim(/ruim|pessim|horrivel/.test(limpo) ? "ruim" : "bom");
            return;
        }

        desativarBotoes();
        irPara("entender");
        const resultado = entender(texto);
        registrar("intenção", resultado);

        if (resultado.intent === "CONSULTAR_PEDIDO") return pedirCpf();
        if (resultado.intent === "VER_SABORES") return sabores();
        if (resultado.intent === "FALAR_ATENDENTE") return atendente("pedido do cliente");
        if (resultado.intent === "ENCERRAR") return avaliacao();
        if (resultado.intent === "SAUDACAO") return menu(false);
        return naoEntendi();
    }

    function enviarTexto(texto) {
        texto = texto.trim();
        if (!texto || estado.ocupado) return;
        estado.viaTexto = true;
        adicionarMensagem(texto, "eu");
        executar(function () { return responderTexto(texto); });
    }

    form.addEventListener("submit", function (e) {
        e.preventDefault();
        enviarTexto(input.value);
        input.value = "";
    });

    // ---------- começo ----------
    let iniciado = false;

    function reiniciar() {
        conversa.innerHTML = "";
        sugestoes.innerHTML = "";
        log.innerHTML = "";
        estado = estadoInicial();
        desenharMapa();
        executar(inicio);
    }

    document.getElementById("chat-reiniciar").addEventListener("click", function () {
        if (!estado.ocupado) reiniciar();
    });

    document.getElementById("log-limpar").addEventListener("click", function () {
        log.innerHTML = "";
    });

    // Só começa a conversa quando a demo aparece na tela.
    estado = estadoInicial();
    desenharMapa();

    const observador = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting && !iniciado) {
            iniciado = true;
            executar(inicio);
            observador.disconnect();
        }
    }, { threshold: 0.35 });
    observador.observe(conversa);
})();
