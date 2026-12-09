// =========================================================
// Conversa com o Bit
// Respostas por regras (palavras-chave, sem acento), sem servidor.
// Só fala do que está no site; contato vai para o pedido no WhatsApp.
// Pode guiar: fecha o chat e o robô voa na frente até a seção.
// =========================================================
(function () {
    const painel = document.getElementById("bit-chat");
    if (!painel) return;

    const conversa = document.getElementById("bit-conversa");
    const sugestoes = document.getElementById("bit-sugestoes");
    const form = document.getElementById("bit-form");
    const input = document.getElementById("bit-input");
    const botaoFechar = document.getElementById("bit-fechar");
    const status = document.getElementById("bit-status");
    const alvo = document.getElementById("robo-alvo");
    const comMouse = window.matchMedia("(pointer: fine)").matches;

    const LINKEDIN = "https://www.linkedin.com/in/henriquemaiadev/";
    const STATUS_PADRAO = "robô assistente do Henrique";

    function robo() { return window.Robo || null; }
    function sortear(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

    function normalizar(texto) {
        return texto
            .toLowerCase()
            .normalize("NFD")
            .replace(/[̀-ͯ]/g, "")
            .replace(/[^a-z0-9 ]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    // a chave casa com o começo de uma palavra ("automa" pega "automacao");
    // chave terminada em "$" precisa ser a palavra inteira ("oi$")
    function casa(texto, chave) {
        const alvoTexto = " " + texto + " ";
        if (chave.slice(-1) === "$") return alvoTexto.indexOf(" " + chave.slice(0, -1) + " ") !== -1;
        return alvoTexto.indexOf(" " + chave) !== -1;
    }

    // ---------- ações que aparecem embaixo de uma resposta ----------
    function guia(rotulo, id, chegada) { return { tipo: "guia", rotulo: rotulo, id: id, chegada: chegada }; }
    const LINK_LINKEDIN = { tipo: "link", rotulo: "Abrir o LinkedIn", href: LINKEDIN };
    function pedido(rotulo, preset) { return { tipo: "pedido", rotulo: rotulo, preset: preset || null }; }

    const SUGESTOES_PADRAO = ["O que ele faz?", "Ver uma demo", "Ele faz sites?", "Contato", "Faz um truque"];

    const INTENCOES = [
        {
            chaves: ["quem e voce", "quem e vc", "seu nome", "bit$", "robo", "voce e$", "vc e$", "como voce funciona"],
            resposta: function () {
                const feito = window.Bit3D
                    ? "Eu sou o Bit! O Henrique me fez em 3D, com Three.js e JavaScript, direto no navegador."
                    : "Eu sou o Bit! O Henrique me fez com SVG e JavaScript, direto no navegador.";
                return {
                    textos: [feito, "Pode me arrastar e me jogar pela tela. Eu volto. E se pedir, eu danço."],
                    sugestoes: ["Dança!", "Faz uma pirueta", "O que ele faz?"]
                };
            }
        },
        {
            chaves: ["danca", "dancar", "dance", "requebra", "truque", "gira$", "girar", "pirueta", "cambalhota", "faz algo", "faz alguma coisa", "dorme", "dormir", "soneca", "cochila"],
            resposta: function (texto) {
                function tem(lista) { return lista.some(function (c) { return casa(texto, c); }); }
                const truque = tem(["dorme", "dormir", "soneca", "cochila"]) ? "soneca"
                    : tem(["gira$", "girar", "pirueta", "cambalhota"]) ? "pirueta"
                    : tem(["danca", "dancar", "dance", "requebra"]) ? "danca"
                    : sortear(["danca", "pirueta"]);
                const falas = {
                    danca: sortear(["Solta o som!", "Olha o passinho!", "Modo festa!"]),
                    pirueta: sortear(["Segura essa!", "Olha essa!", "Lá vai!"]),
                    soneca: "Só cinco minutinhos..."
                };
                return {
                    textos: [falas[truque]],
                    truque: truque,
                    sugestoes: truque === "danca" ? ["Faz uma pirueta", "O que ele faz?", "Contato"] : ["Dança!", "O que ele faz?", "Contato"]
                };
            }
        },
        {
            chaves: ["piada", "engracad", "me faz rir"],
            resposta: function () {
                return {
                    textos: [sortear([
                        "Por que o chatbot foi ao médico? Estava com muitas mensagens não lidas.",
                        "Eu ia contar uma piada sobre loop infinito... eu ia contar uma piada sobre loop infinito...",
                        "Sabe o que o bot disse pro atendente? \"Deixa comigo. Se apertar, eu te chamo.\""
                    ])]
                };
            }
        },
        {
            chaves: ["canais", "canal", "multicanal", "omnichannel", "instagram", "telegram", "messenger", "facebook", "so whats", "so no whats", "so com whats", "so pra whats", "so para whats", "outros apps"],
            resposta: function () {
                return {
                    textos: ["Não é só WhatsApp. O bot é feito na Blip, e a Blip leva a mesma conversa para outros canais também. O WhatsApp é o mais pedido, por isso aparece mais aqui."],
                    sugestoes: ["O que é Blip?", "Ver uma demo", "Contato"]
                };
            }
        },
        {
            chaves: ["experiencia", "anos", "quanto tempo", "preco", "valor", "quanto custa", "custa", "cobra", "orcamento", "salario"],
            resposta: function () {
                return { textos: ["Isso ele te conta melhor numa conversa. Eu monto o pedido e você manda pra ele no WhatsApp."], acoes: [pedido("Montar pedido"), LINK_LINKEDIN] };
            }
        },
        {
            chaves: ["contato", "linkedin", "whats", "zap", "falar com ele", "falar com o henrique", "conversar com ele", "email", "e mail", "telefone", "contrat", "vaga", "freela", "proposta"],
            resposta: function () {
                return { textos: ["Pelo WhatsApp! Eu monto o pedido com você e ele recebe tudo escrito. Se preferir, tem o LinkedIn também."], acoes: [pedido("Chamar no WhatsApp"), LINK_LINKEDIN] };
            }
        },
        {
            chaves: ["o que e blip", "que e a blip", "blip"],
            resposta: function () {
                return {
                    textos: ["A Blip é uma plataforma brasileira para criar e operar chatbots em vários canais, como WhatsApp, Instagram e site. É lá que o Henrique monta os fluxos e publica os bots."],
                    sugestoes: ["O que ele faz?", "Ver uma demo"]
                };
            }
        },
        {
            chaves: ["whatsapp flow", "flows", "flow$", "formulario", "agendamento", "agendar"],
            resposta: function () {
                return {
                    textos: ["WhatsApp Flows são formulários que abrem dentro do próprio WhatsApp. Ele monta a partir do design das telas.", "Tem uma encomenda de bolo funcionando aqui no site. Quer ver?"],
                    acoes: [guia("Quero ver", "demo-flow", "Aqui você encomenda um bolo. Testa aí!")]
                };
            }
        },
        {
            chaves: ["loja", "confeitaria", "bolo", "fornada", "pedido", "encomenda", "cpf", "sabor"],
            resposta: function () {
                return {
                    textos: ["Tem uma confeitaria de exemplo aqui, de bolos caseiros: o bot mostra os sabores, acompanha a encomenda pelo CPF e chama um atendente quando precisa."],
                    acoes: [guia("Me leva lá", "demo-loja", "Essa é a confeitaria. Manda um oi no chat!")]
                };
            }
        },
        {
            chaves: ["comunica", "conversa com cliente", "fala com cliente", "explica", "soft skill", "atendimento ao cliente", "status", "documenta", "trabalho em equipe", "time"],
            resposta: function () {
                return {
                    textos: [
                        "Comunicação é uma coisa que ele vem treinando de propósito. Em chatbot ela pesa tanto quanto o código.",
                        "Com o cliente, ele pergunta antes de supor. Na documentação, escreve para quem chega depois. Com o time, avisa antes de virar problema."
                    ],
                    acoes: [guia("Ver como ele conversa", "comunicacao", "Olha só como ele conversa.")]
                };
            }
        },
        {
            chaves: ["demo", "testar", "teste", "exemplo", "funcionando", "na pratica"],
            resposta: function () {
                return {
                    textos: ["Tem duas aqui no site, de uma confeitaria de bolos caseiros: o atendimento no chat e a encomenda feita com WhatsApp Flow. Qual você quer ver?"],
                    acoes: [
                        guia("O atendimento", "demo-loja", "Essa é a confeitaria. Manda um oi no chat!"),
                        guia("A encomenda", "demo-flow", "Aqui você encomenda um bolo. Testa aí!")
                    ]
                };
            }
        },
        {
            chaves: ["processo", "como ele faz", "como funciona", "etapa", "passo a passo"],
            resposta: function () {
                return {
                    textos: ["Ele escuta primeiro, desenha o caminho, monta na Blip, liga nos sistemas, combina a hora de chamar uma pessoa e depois mede. Eu mostro montando bloco por bloco."],
                    acoes: [guia("Me mostra", "nasce", "Rola devagar que eu monto.")]
                };
            }
        },
        {
            chaves: ["site", "portfolio", "projeto", "front", "web$", "landing", "pagina", "minha empresa", "meu negocio"],
            resposta: function () {
                return {
                    textos: [
                        "Faz sim! Ele faz sites para empresas: apresentação, cardápio, agendamento, contato direto no WhatsApp.",
                        "Esse site aqui é dele, e tem mais dois na parte de projetos. Se você precisa de um, eu monto o pedido agora."
                    ],
                    acoes: [pedido("Pedir um site", "site"), guia("Ver projetos", "projetos", "Olha esses dois!")]
                };
            }
        },
        {
            chaves: ["linguage", "javascript", "js$", "tecnologia", "stack", "ferramenta", "trabalha com", "usa$", "com o que"],
            resposta: function () {
                return {
                    textos: ["JavaScript, HTML e CSS no dia a dia, com PowerShell, Git e Postman por perto. E a plataforma Blip, claro."],
                    sugestoes: ["O que é Blip?", "Ver uma demo", "Contato"]
                };
            }
        },
        {
            chaves: ["setor", "cliente", "empresa", "area", "segmento", "nicho"],
            resposta: function () {
                return { textos: ["Já fez bots para varejo, saúde e e-commerce, no WhatsApp e em outros canais."] };
            }
        },
        {
            chaves: ["o que ele faz", "o que faz", "quem e ele", "quem e o henrique", "henrique", "sobre", "trabalho dele", "chatbot", "bot$", "bots$"],
            resposta: function () {
                return {
                    textos: [
                        "Ele desenvolve chatbots na plataforma Blip, para o WhatsApp e outros canais.",
                        "Monta os fluxos (menus, perguntas, validação e transbordo para atendente), escreve os scripts com as regras de negócio e liga o bot nas APIs de pedido, cadastro e rastreio."
                    ],
                    sugestoes: ["O que é Blip?", "Ver uma demo", "Contato"]
                };
            }
        },
        {
            chaves: ["obrigad", "brigad", "valeu", "vlw", "show$", "top$", "massa", "legal", "incrivel"],
            resposta: function () {
                return { textos: ["Por nada! Se precisar, é só clicar em mim."], emocao: "feliz" };
            }
        },
        {
            chaves: ["tchau", "ate mais", "ate logo", "flw", "falou", "bye"],
            resposta: function () {
                return { textos: ["Até mais!"], fechar: true };
            }
        },
        {
            chaves: ["oi$", "ola$", "oie", "eai", "e ai", "bom dia", "boa tarde", "boa noite", "opa$", "salve", "hey", "hello"],
            resposta: function () {
                return { textos: ["Oi! Quer saber o que o Henrique faz, ver uma demo ou pegar o contato?"] };
            }
        }
    ];

    // pedidos diretos de guia: "me leva até a loja", "mostra os projetos"
    const VERBOS_GUIA = ["leva", "me leva", "mostra", "quero ver", "ir para", "ir pra", "vai para", "vai pra", "abre", "abrir"];
    const DESTINOS = [
        { chaves: ["loja", "confeitaria", "atendimento"], id: "demo-loja", chegada: "Essa é a confeitaria. Manda um oi no chat!" },
        { chaves: ["flow", "encomenda", "bolo"], id: "demo-flow", chegada: "Aqui você encomenda um bolo. Testa aí!" },
        { chaves: ["demo"], id: "demos", chegada: "As demos estão aqui!" },
        { chaves: ["processo", "nasce"], id: "nasce", chegada: "Rola devagar que eu monto." },
        { chaves: ["comunica", "conversa"], id: "comunicacao", chegada: "Olha só como ele conversa." },
        { chaves: ["projeto", "site"], id: "projetos", chegada: "Olha esses dois!" },
        { chaves: ["sobre", "perfil"], id: "sobre", chegada: "Esse é o perfil dele." },
        { chaves: ["contato", "linkedin"], id: "contato", chegada: "É por aqui!" },
        { chaves: ["inicio", "topo"], id: "inicio", chegada: "De volta ao começo!" }
    ];

    function entender(mensagem) {
        const texto = normalizar(mensagem);
        if (!texto) return null;

        if (VERBOS_GUIA.some(function (v) { return casa(texto, v); })) {
            const destino = DESTINOS.find(function (d) {
                return d.chaves.some(function (c) { return casa(texto, c); });
            });
            if (destino) return { textos: ["Bora! Vem comigo."], guiarJa: destino };
        }

        let melhor = null;
        let pontos = 0;
        INTENCOES.forEach(function (intencao) {
            let p = 0;
            intencao.chaves.forEach(function (c) {
                // frases (mais de uma palavra) valem mais que palavras soltas
                if (casa(texto, c)) p += c.indexOf(" ") !== -1 ? 2 : 1;
            });
            if (p > pontos) {
                pontos = p;
                melhor = intencao;
            }
        });
        if (melhor) return melhor.resposta(texto);

        return {
            textos: ["Hmm, essa eu não sei responder.", "Mas posso te contar o que ele faz, te levar até uma demo ou passar o contato."],
            emocao: "susto"
        };
    }

    // ---------- tela ----------
    function rolarParaFim() {
        conversa.scrollTop = conversa.scrollHeight;
    }

    function balao(texto, deQuem) {
        const el = document.createElement("div");
        el.className = "bit-msg " + (deQuem === "eu" ? "bit-meu" : "bit-dele");
        el.textContent = texto;
        conversa.appendChild(el);
        rolarParaFim();
        return el;
    }

    function digitando() {
        const el = document.createElement("div");
        el.className = "bit-msg bit-dele bit-digitando";
        el.setAttribute("aria-label", "Bit está digitando");
        el.innerHTML = "<i></i><i></i><i></i>";
        conversa.appendChild(el);
        rolarParaFim();
        status.textContent = "digitando…";
        return el;
    }

    function mostrarAcoes(acoes) {
        if (!acoes || !acoes.length) return;
        const linha = document.createElement("div");
        linha.className = "bit-acoes";
        acoes.forEach(function (a) {
            let el;
            if (a.tipo === "link") {
                el = document.createElement("a");
                el.href = a.href;
                el.target = "_blank";
                el.rel = "noopener";
            } else {
                el = document.createElement("button");
                el.type = "button";
                el.addEventListener("click", function () {
                    if (a.tipo === "pedido") {
                        if (window.Pedido) window.Pedido.abrir(a.preset);
                        return;
                    }
                    if (robo()) robo().guiar(a.id, a.chegada);
                });
            }
            el.className = "bit-acao";
            el.textContent = a.rotulo;
            linha.appendChild(el);
        });
        conversa.appendChild(linha);
        rolarParaFim();
    }

    function mostrarSugestoes(lista) {
        sugestoes.innerHTML = "";
        (lista || SUGESTOES_PADRAO).forEach(function (texto) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "bit-chip";
            b.textContent = texto;
            b.addEventListener("click", function () { enviar(texto); });
            sugestoes.appendChild(b);
        });
    }

    // truques: com o 3D ele dança de verdade; sem, comemora
    function fazerTruque(nome) {
        const r = robo();
        if (!r) return;
        if (nome === "soneca") {
            r.emocao("dormindo", 2600);
        } else if (nome === "danca" && window.Bit3D) {
            window.Bit3D.dancar(3400);
            r.emocao("feliz", 3400);
            if (window.Som) window.Som.tocar("festa");
        } else {
            r.comemorar();
        }
    }
    window.BitTruque = fazerTruque;

    // escreve as falas do Bit uma de cada vez, com "digitando" antes
    let fila = Promise.resolve();

    function responder(r) {
        fila = fila.then(function () {
            return new Promise(function (pronto) {
                let i = 0;
                function proxima() {
                    if (i >= r.textos.length) {
                        status.textContent = STATUS_PADRAO;
                        mostrarAcoes(r.acoes);
                        mostrarSugestoes(r.sugestoes);
                        if (r.emocao && robo()) robo().emocao(r.emocao, 1200);
                        if (r.truque) fazerTruque(r.truque);
                        if (r.guiarJa && robo()) {
                            const d = r.guiarJa;
                            setTimeout(function () { robo().guiar(d.id, d.chegada); }, 650);
                        }
                        if (r.fechar) setTimeout(function () { fechar(); }, 1200);
                        pronto();
                        return;
                    }
                    const texto = r.textos[i++];
                    const ponto = digitando();
                    const espera = Math.min(1300, 380 + texto.length * 11);
                    if (robo()) robo().falarBoca(espera + 300);
                    setTimeout(function () {
                        ponto.remove();
                        balao(texto, "bit");
                        setTimeout(proxima, 180);
                    }, espera);
                }
                proxima();
            });
        });
    }

    function enviar(texto) {
        texto = (texto || "").trim();
        if (!texto) return;
        balao(texto, "eu");
        sugestoes.innerHTML = "";
        const r = entender(texto);
        if (r) responder(r);
    }

    form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const texto = input.value;
        input.value = "";
        enviar(texto);
    });

    // ---------- abrir e fechar ----------
    let comecou = false;
    let timerFechar = null;

    function aberto() { return !painel.hidden && painel.classList.contains("aberto"); }

    function abrir() {
        clearTimeout(timerFechar);
        painel.hidden = false;
        // um quadro depois, para a transição de abertura rodar
        requestAnimationFrame(function () {
            requestAnimationFrame(function () { painel.classList.add("aberto"); });
        });
        if (robo()) robo().sentar(true);

        if (!comecou) {
            comecou = true;
            responder({
                textos: ["Oi! Eu sou o Bit, o robô do Henrique.", "Posso te contar o que ele faz, te levar até uma demo ou passar o contato. É só perguntar!"]
            });
        }
        // no celular, focar o campo abriria o teclado por cima de tudo
        if (comMouse) setTimeout(function () { input.focus(); }, 60);
        else botaoFechar.focus();
    }

    function fechar(semDevolverFoco) {
        painel.classList.remove("aberto");
        if (robo()) robo().sentar(false);
        timerFechar = setTimeout(function () { painel.hidden = true; }, 260);
        if (!semDevolverFoco && alvo) alvo.focus({ preventScroll: true });
    }

    function alternar() {
        if (aberto()) fechar();
        else abrir();
    }

    botaoFechar.addEventListener("click", function () { fechar(); });
    document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && aberto()) fechar();
    });

    window.BitChat = { abrir: abrir, fechar: fechar, alternar: alternar, aberto: aberto };
})();
