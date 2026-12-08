// =========================================================
// Demo 2: WhatsApp Flow de encomenda de bolo (confeitaria fictícia)
// As telas são desenhadas a partir do Flow JSON abaixo,
// com um subconjunto dos componentes da versão 7.1 da Meta.
// =========================================================
(function () {
    const conversa = document.getElementById("flow-conversa");
    const folha = document.getElementById("flow-folha");
    const titulo = document.getElementById("flow-titulo");
    const corpo = document.getElementById("flow-corpo");
    const rodape = document.getElementById("flow-rodape");
    const voltar = document.getElementById("flow-voltar");
    const ficha = document.getElementById("ficha");
    const etapas = document.getElementById("etapas");
    const nota = document.getElementById("resumo-nota");

    // ---------- dias disponíveis (próximos dias, a confeitaria não abre domingo) ----------
    function proximosDiasUteis(qtd) {
        const nomes = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
        const dias = [];
        const d = new Date();
        while (dias.length < qtd) {
            d.setDate(d.getDate() + 1);
            if (d.getDay() === 0) continue;
            const rotulo = String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + " (" + nomes[d.getDay()] + ")";
            dias.push({ id: rotulo, title: rotulo });
        }
        return dias;
    }

    // ---------- o Flow JSON ----------
    const FLOW = {
        version: "7.1",
        routing_model: {
            SABOR: ["QUANDO"],
            QUANDO: ["CONFIRMA"],
            CONFIRMA: []
        },
        screens: [
            {
                id: "SABOR",
                title: "Encomendar bolo",
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Qual sabor vai ser?" },
                            { type: "TextBody", text: "Feitos no dia, com receita caseira. Bolo inteiro, serve umas 12 fatias." },
                            {
                                type: "RadioButtonsGroup",
                                name: "sabor",
                                label: "Sabor",
                                required: true,
                                "data-source": [
                                    { id: "Milho com queijo", title: "Milho com queijo", description: "R$ 42,00" },
                                    { id: "Chocolate", title: "Chocolate", description: "R$ 48,00" },
                                    { id: "Cenoura com cobertura de chocolate", title: "Cenoura com cobertura de chocolate", description: "R$ 45,00" }
                                ]
                            },
                            {
                                type: "Footer",
                                label: "Continuar",
                                "on-click-action": {
                                    name: "navigate",
                                    next: { type: "screen", name: "QUANDO" },
                                    payload: { sabor: "${form.sabor}" }
                                }
                            }
                        ]
                    }]
                }
            },
            {
                id: "QUANDO",
                title: "Encomendar bolo",
                data: {
                    sabor: { type: "string", __example__: "Chocolate" }
                },
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Para quando?" },
                            {
                                type: "Dropdown",
                                name: "data",
                                label: "Dia",
                                required: true,
                                "data-source": proximosDiasUteis(6)
                            },
                            {
                                type: "RadioButtonsGroup",
                                name: "entrega",
                                label: "Como você quer receber?",
                                required: true,
                                "data-source": [
                                    { id: "Retirar na loja", title: "Retirar na loja", description: "A partir das 10h" },
                                    { id: "Entrega em casa", title: "Entrega em casa", description: "Das 13h às 18h, taxa de R$ 8,00" }
                                ]
                            },
                            {
                                type: "TextInput",
                                name: "nome",
                                label: "Seu nome",
                                "input-type": "text",
                                required: true,
                                "helper-text": "Para a gente achar sua encomenda"
                            },
                            {
                                type: "Footer",
                                label: "Continuar",
                                "on-click-action": {
                                    name: "navigate",
                                    next: { type: "screen", name: "CONFIRMA" },
                                    payload: {
                                        sabor: "${data.sabor}",
                                        data: "${form.data}",
                                        entrega: "${form.entrega}",
                                        nome: "${form.nome}"
                                    }
                                }
                            }
                        ]
                    }]
                }
            },
            {
                id: "CONFIRMA",
                title: "Confirmar",
                terminal: true,
                success: true,
                data: {
                    sabor: { type: "string", __example__: "Chocolate" },
                    data: { type: "string", __example__: "10/12 (qui)" },
                    entrega: { type: "string", __example__: "Retirar na loja" },
                    nome: { type: "string", __example__: "Ana" }
                },
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Confere a encomenda" },
                            { type: "TextCaption", text: "Sabor" },
                            { type: "TextSubheading", text: "${data.sabor}" },
                            { type: "TextCaption", text: "Dia e entrega" },
                            { type: "TextSubheading", text: "${data.data}" },
                            { type: "TextSubheading", text: "${data.entrega}" },
                            { type: "TextCaption", text: "Nome" },
                            { type: "TextSubheading", text: "${data.nome}" },
                            { type: "OptIn", name: "aviso", label: "Quero um aviso quando o bolo sair do forno" },
                            {
                                type: "Footer",
                                label: "Confirmar encomenda",
                                "on-click-action": {
                                    name: "complete",
                                    payload: {
                                        sabor: "${data.sabor}",
                                        data: "${data.data}",
                                        entrega: "${data.entrega}",
                                        nome: "${data.nome}",
                                        aviso: "${form.aviso}"
                                    }
                                }
                            }
                        ]
                    }]
                }
            }
        ]
    };

    // ---------- estado ----------
    let tela = null;        // tela aberta
    let dados = {};         // "data" recebido pela tela
    let campos = {};        // valores do form da tela
    let historico = [];     // telas anteriores, para o botão voltar
    let resposta = null;    // respostas do Flow depois de concluído

    function acharTela(id) {
        return FLOW.screens.find(function (s) { return s.id === id; });
    }

    function filhos(t) {
        return t.layout.children[0].children;
    }

    // Troca ${data.x} e ${form.x} pelos valores reais.
    function resolver(valor) {
        if (typeof valor !== "string") return valor;
        const sozinho = valor.match(/^\$\{(data|form)\.(\w+)\}$/);
        if (sozinho) {
            const origem = sozinho[1] === "data" ? dados : campos;
            return origem[sozinho[2]];
        }
        return valor.replace(/\$\{(data|form)\.(\w+)\}/g, function (_, origem, chave) {
            const v = (origem === "data" ? dados : campos)[chave];
            return v === undefined ? "" : v;
        });
    }

    // ---------- desenho das telas ----------
    function abrirFlow() {
        historico = [];
        mostrarTela("SABOR", {});
        folha.hidden = false;
    }

    function fecharFlow() {
        folha.hidden = true;
        tela = null;
        atualizarPainel();
    }

    function mostrarTela(id, novosDados) {
        tela = acharTela(id);
        dados = novosDados;
        campos = {};
        titulo.textContent = tela.title;
        voltar.textContent = historico.length ? "←" : "✕";
        voltar.setAttribute("aria-label", historico.length ? "Voltar" : "Fechar");
        corpo.innerHTML = "";
        rodape.innerHTML = "";
        corpo.scrollTop = 0;

        filhos(tela).forEach(function (c) {
            const el = criarComponente(c);
            if (el) corpo.appendChild(el);
        });

        validar();
    }

    function criarComponente(c) {
        const tipos = {
            TextHeading: function () { return texto("h2", "f-heading", c.text); },
            TextSubheading: function () { return texto("p", dados && c.text.indexOf("${data.") === 0 ? "f-valor" : "f-subheading", c.text); },
            TextBody: function () { return texto("p", "f-body", c.text); },
            TextCaption: function () { return texto("p", "f-caption", c.text); },
            RadioButtonsGroup: function () { return radio(c); },
            Dropdown: function () { return dropdown(c); },
            TextInput: function () { return caixaTexto(c); },
            OptIn: function () { return optIn(c); },
            Footer: function () { rodapeFlow(c); return null; }
        };
        return tipos[c.type] ? tipos[c.type]() : null;
    }

    function texto(tag, classe, valor) {
        const el = document.createElement(tag);
        el.className = classe;
        el.textContent = resolver(valor);
        return el;
    }

    function campo(c) {
        const div = document.createElement("div");
        div.className = "f-campo";
        const label = document.createElement("span");
        label.className = "f-label";
        label.textContent = c.label + (c.required ? "" : " (opcional)");
        div.appendChild(label);
        return div;
    }

    function radio(c) {
        const div = campo(c);
        div.classList.add("f-radio");
        c["data-source"].forEach(function (op) {
            const label = document.createElement("label");
            const r = document.createElement("input");
            r.type = "radio";
            r.name = c.name;
            r.value = op.id;
            r.addEventListener("change", function () {
                campos[c.name] = op.id;
                validar();
            });
            const txt = document.createElement("span");
            txt.textContent = op.title;
            if (op.description) {
                const d = document.createElement("small");
                d.textContent = op.description;
                txt.appendChild(d);
            }
            label.appendChild(r);
            label.appendChild(txt);
            div.appendChild(label);
        });
        return div;
    }

    function dropdown(c) {
        const div = campo(c);
        const s = document.createElement("select");
        const vazio = document.createElement("option");
        vazio.value = "";
        vazio.textContent = "Selecione";
        s.appendChild(vazio);
        c["data-source"].forEach(function (op) {
            const o = document.createElement("option");
            o.value = op.id;
            o.textContent = op.title;
            s.appendChild(o);
        });
        s.addEventListener("change", function () {
            campos[c.name] = s.value || undefined;
            validar();
        });
        div.appendChild(s);
        return div;
    }

    function caixaTexto(c) {
        const div = campo(c);
        const i = document.createElement("input");
        i.type = "text";
        i.maxLength = 40;
        i.addEventListener("input", function () {
            campos[c.name] = i.value.trim() || undefined;
            validar();
        });
        div.appendChild(i);
        if (c["helper-text"]) {
            const h = document.createElement("p");
            h.className = "f-ajuda";
            h.textContent = c["helper-text"];
            div.appendChild(h);
        }
        return div;
    }

    function optIn(c) {
        const label = document.createElement("label");
        label.className = "f-optin";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        campos[c.name] = false;
        cb.addEventListener("change", function () {
            campos[c.name] = cb.checked;
            atualizarPainel();
        });
        const txt = document.createElement("span");
        txt.textContent = c.label;
        label.appendChild(cb);
        label.appendChild(txt);
        return label;
    }

    function rodapeFlow(c) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = c.label;
        b.addEventListener("click", function () {
            executarAcao(c["on-click-action"]);
        });
        const aviso = document.createElement("small");
        aviso.textContent = "Gerenciado pela empresa (demo)";
        rodape.appendChild(b);
        rodape.appendChild(aviso);
    }

    // O botão do rodapé só libera com os obrigatórios preenchidos.
    function validar() {
        atualizarPainel();
        const b = rodape.querySelector("button");
        if (!b) return;
        const faltando = filhos(tela).some(function (c) {
            return c.required && !campos[c.name];
        });
        b.disabled = faltando;
    }

    function executarAcao(acao) {
        const payload = {};
        Object.keys(acao.payload || {}).forEach(function (chave) {
            payload[chave] = resolver(acao.payload[chave]);
        });

        if (acao.name === "navigate") {
            historico.push({ id: tela.id, dados: dados });
            mostrarTela(acao.next.name, payload);
            return;
        }

        if (acao.name === "complete") {
            concluir(payload);
        }
    }

    function concluir(payload) {
        resposta = payload;

        folha.hidden = true;
        tela = null;
        conversa.querySelectorAll(".msg-flow button").forEach(function (b) { b.disabled = true; });

        mensagem("Encomenda enviada", "eu");
        setTimeout(function () {
            mensagem("Fechado, *" + payload.nome + "*!\n\n" +
                "Bolo de " + payload.sabor.toLowerCase() + "\n" +
                payload.data + " · " + payload.entrega + "\n\n" +
                (payload.aviso ? "Te aviso por aqui quando ele sair do forno." : "Qualquer coisa, é só chamar por aqui."), "bot");
        }, 700);

        atualizarPainel();

        // o Bit (robô do site) comemora junto
        window.dispatchEvent(new CustomEvent("robo", { detail: { comemorar: true, fala: "Bolo encomendado!" } }));
    }

    // ---------- conversa ----------
    function mensagem(texto, quem) {
        const div = document.createElement("div");
        div.className = "msg msg-" + quem;
        const seguro = texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        div.innerHTML = seguro.replace(/\*([^*]+)\*/g, "<strong>$1</strong>") + "<small>agora</small>";
        conversa.appendChild(div);
        conversa.scrollTop = conversa.scrollHeight;
    }

    function iniciar() {
        conversa.innerHTML = "";
        folha.hidden = true;
        tela = null;
        resposta = null;
        anteriores = {};

        const card = document.createElement("div");
        card.className = "msg-flow";
        const p = document.createElement("p");
        p.innerHTML = "Oi! Aqui é da <strong>Fornada Bolos Caseiros</strong>.\nEncomende seu bolo em 1 minuto, sem sair do WhatsApp.";
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = "Encomendar bolo";
        b.addEventListener("click", abrirFlow);
        card.appendChild(p);
        card.appendChild(b);
        conversa.appendChild(card);

        atualizarPainel();
    }

    // ---------- resumo para o atendimento (sem JSON) ----------
    const CAMPOS = [
        ["sabor", "Sabor"],
        ["data", "Dia"],
        ["entrega", "Entrega"],
        ["nome", "Nome"],
        ["aviso", "Aviso"]
    ];
    let anteriores = {};

    function valorDoCampo(chave, valores) {
        const v = valores[chave];
        if (chave === "aviso") {
            if (v === true) return "Sim, quando sair do forno";
            if (v === false) return "Não";
            return null;
        }
        return v || null;
    }

    function atualizarPainel() {
        const valores = resposta || (tela ? Object.assign({}, dados, campos) : {});

        // ficha com o que já foi respondido
        ficha.innerHTML = "";
        const agora = {};
        CAMPOS.forEach(function (par) {
            const valor = valorDoCampo(par[0], valores);
            agora[par[0]] = valor;

            const dt = document.createElement("dt");
            dt.textContent = par[1];
            const dd = document.createElement("dd");
            dd.textContent = valor || "ainda não respondido";
            if (!valor) dd.className = "vazio";
            else if (valor !== anteriores[par[0]]) dd.className = "novo";
            ficha.appendChild(dt);
            ficha.appendChild(dd);
        });
        anteriores = agora;

        // em que tela a pessoa está
        const indice = resposta ? FLOW.screens.length : (tela ? FLOW.screens.indexOf(tela) : -1);
        etapas.querySelectorAll("li").forEach(function (li, i) {
            li.classList.toggle("feita", i < indice);
            li.classList.toggle("atual", i === indice);
        });

        if (resposta) {
            nota.innerHTML = '<span class="selo">✓ Encomenda recebida</span><br>' +
                "O bot confirmou na hora e a cozinha já recebe tudo organizado, sem perguntar de novo.";
        } else if (tela) {
            nota.textContent = "Tela " + (indice + 1) + " de " + FLOW.screens.length + ". O resumo vai se preenchendo enquanto você responde.";
        } else {
            nota.innerHTML = "Toque em <strong>Encomendar bolo</strong> no celular para começar.";
        }
    }

    voltar.addEventListener("click", function () {
        if (!historico.length) {
            fecharFlow();
            return;
        }
        const anterior = historico.pop();
        mostrarTela(anterior.id, anterior.dados);
    });

    document.getElementById("flow-reiniciar").addEventListener("click", iniciar);

    iniciar();
})();
