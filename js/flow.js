// =========================================================
// Demo 2: WhatsApp Flow de agendamento (empresa fictícia)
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
    const painel = document.getElementById("flow-json");
    const abas = document.querySelectorAll(".aba");

    // ---------- dias disponíveis (próximos 5 dias úteis) ----------
    function proximosDiasUteis(qtd) {
        const nomes = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
        const dias = [];
        const d = new Date();
        while (dias.length < qtd) {
            d.setDate(d.getDate() + 1);
            if (d.getDay() === 0 || d.getDay() === 6) continue;
            const rotulo = String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + " (" + nomes[d.getDay()] + ")";
            dias.push({ id: rotulo, title: rotulo });
        }
        return dias;
    }

    // ---------- o Flow JSON ----------
    const FLOW = {
        version: "7.1",
        routing_model: {
            SERVICO: ["QUANDO"],
            QUANDO: ["CONFIRMA"],
            CONFIRMA: []
        },
        screens: [
            {
                id: "SERVICO",
                title: "Agendar visita",
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Qual serviço você precisa?" },
                            { type: "TextBody", text: "Assim o técnico já vai com o material certo." },
                            {
                                type: "RadioButtonsGroup",
                                name: "servico",
                                label: "Serviço",
                                required: true,
                                "data-source": [
                                    { id: "Instalação", title: "Instalação", description: "Aparelho novo, até 12.000 BTUs" },
                                    { id: "Manutenção", title: "Manutenção", description: "Limpeza e revisão completa" },
                                    { id: "Conserto", title: "Conserto", description: "Não gela, pinga ou faz barulho" }
                                ]
                            },
                            {
                                type: "Footer",
                                label: "Continuar",
                                "on-click-action": {
                                    name: "navigate",
                                    next: { type: "screen", name: "QUANDO" },
                                    payload: { servico: "${form.servico}" }
                                }
                            }
                        ]
                    }]
                }
            },
            {
                id: "QUANDO",
                title: "Agendar visita",
                data: {
                    servico: { type: "string", __example__: "Instalação" }
                },
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Quando fica melhor?" },
                            {
                                type: "Dropdown",
                                name: "data",
                                label: "Dia",
                                required: true,
                                "data-source": proximosDiasUteis(5)
                            },
                            {
                                type: "RadioButtonsGroup",
                                name: "periodo",
                                label: "Período",
                                required: true,
                                "data-source": [
                                    { id: "Manhã", title: "Manhã", description: "Das 8h às 12h" },
                                    { id: "Tarde", title: "Tarde", description: "Das 13h às 18h" }
                                ]
                            },
                            {
                                type: "TextInput",
                                name: "nome",
                                label: "Seu nome",
                                "input-type": "text",
                                required: true,
                                "helper-text": "Como o técnico vai te chamar"
                            },
                            {
                                type: "Footer",
                                label: "Continuar",
                                "on-click-action": {
                                    name: "navigate",
                                    next: { type: "screen", name: "CONFIRMA" },
                                    payload: {
                                        servico: "${data.servico}",
                                        data: "${form.data}",
                                        periodo: "${form.periodo}",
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
                    servico: { type: "string", __example__: "Instalação" },
                    data: { type: "string", __example__: "10/12 (qui)" },
                    periodo: { type: "string", __example__: "Manhã" },
                    nome: { type: "string", __example__: "Ana" }
                },
                layout: {
                    type: "SingleColumnLayout",
                    children: [{
                        type: "Form",
                        name: "form",
                        children: [
                            { type: "TextHeading", text: "Confere os dados" },
                            { type: "TextCaption", text: "Serviço" },
                            { type: "TextSubheading", text: "${data.servico}" },
                            { type: "TextCaption", text: "Dia e período" },
                            { type: "TextSubheading", text: "${data.data}" },
                            { type: "TextSubheading", text: "${data.periodo}" },
                            { type: "TextCaption", text: "Nome" },
                            { type: "TextSubheading", text: "${data.nome}" },
                            { type: "OptIn", name: "lembrete", label: "Quero um lembrete no dia anterior" },
                            {
                                type: "Footer",
                                label: "Confirmar agendamento",
                                "on-click-action": {
                                    name: "complete",
                                    payload: {
                                        servico: "${data.servico}",
                                        data: "${data.data}",
                                        periodo: "${data.periodo}",
                                        nome: "${data.nome}",
                                        lembrete: "${form.lembrete}"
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
    let resposta = null;    // o que volta para o bot no fim
    let abaAtual = "tela";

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
        mostrarTela("SERVICO", {});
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

        abaAtual = "tela";
        atualizarPainel();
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
        resposta = {
            type: "interactive",
            interactive: {
                type: "nfm_reply",
                nfm_reply: {
                    name: "flow",
                    body: "Sent",
                    response_json: Object.assign({ flow_token: "demo-" + Date.now().toString(36) }, payload)
                }
            }
        };

        folha.hidden = true;
        tela = null;
        conversa.querySelectorAll(".msg-flow button").forEach(function (b) { b.disabled = true; });

        mensagem("✅ Agendamento enviado", "eu");
        setTimeout(function () {
            mensagem("Fechado, *" + payload.nome + "*! 🙌\n\n" +
                "🔧 " + payload.servico + "\n" +
                "📅 " + payload.data + " · " + payload.periodo + "\n\n" +
                (payload.lembrete ? "Te mando um lembrete no dia anterior." : "Qualquer coisa, é só chamar por aqui."), "bot");
        }, 700);

        abaAtual = "resposta";
        atualizarPainel();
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
        abaAtual = "tela";

        const card = document.createElement("div");
        card.className = "msg-flow";
        const p = document.createElement("p");
        p.innerHTML = "Oi! Aqui é da <strong>Clima Fácil</strong> ❄️\nAgende a visita técnica em 1 minuto, sem sair do WhatsApp.";
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = "📅 Agendar visita";
        b.addEventListener("click", abrirFlow);
        card.appendChild(p);
        card.appendChild(b);
        conversa.appendChild(card);

        atualizarPainel();
    }

    // ---------- painel do JSON ----------
    function realcar(obj) {
        const json = JSON.stringify(obj, null, 2)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        return json.replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?/g, function (m, str, doisPontos) {
            if (str && doisPontos) return '<span class="j-chave">' + str + "</span>" + doisPontos;
            if (str) return '<span class="j-texto">' + str + "</span>";
            return '<span class="j-valor">' + m + "</span>";
        });
    }

    function atualizarPainel() {
        abas.forEach(function (a) {
            a.classList.toggle("ativa", a.dataset.aba === abaAtual);
        });

        if (abaAtual === "tela") {
            painel.innerHTML = tela
                ? realcar(tela)
                : '<span class="j-vazio">// toque em "Agendar visita" para abrir o Flow</span>';
        } else if (abaAtual === "flow") {
            painel.innerHTML = realcar(FLOW);
        } else {
            painel.innerHTML = resposta
                ? realcar(resposta)
                : '<span class="j-vazio">// conclua o Flow para ver o que volta para o bot</span>';
        }
        painel.scrollTop = 0;
    }

    abas.forEach(function (a) {
        a.addEventListener("click", function () {
            abaAtual = a.dataset.aba;
            atualizarPainel();
        });
    });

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
