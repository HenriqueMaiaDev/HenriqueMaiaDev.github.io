// =========================================================
// Seções: perfil em forma de objeto, terminal de automação
// e escala das prévias dos sites.
// =========================================================
(function () {
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function quandoAparecer(el, fazer) {
        if (!el) return;
        const obs = new IntersectionObserver(function (entradas) {
            if (entradas[0].isIntersecting) {
                obs.disconnect();
                fazer();
            }
        }, { threshold: 0.3 });
        obs.observe(el);
    }

    // =====================================================
    // 1. Perfil: const henrique = { ... }
    // =====================================================
    const perfil = document.getElementById("perfil");

    function t(texto) { return '<span class="p-texto">"' + texto + '"</span>'; }
    function p(texto) { return '<span class="p-pont">' + texto + "</span>"; }
    function chave(nome) { return '<span class="p-chave">' + nome + "</span>" + p(": "); }
    function lista(itens) {
        return p("[") + itens.map(t).join(p(", ")) + p("]");
    }

    // Cada linha: { html, nivel } ou um grupo que abre e fecha.
    const LINHAS = [
        { nivel: 0, html: '<span class="p-kw">const</span> <span class="p-nome">henrique</span> ' + p("= {") },
        { nivel: 1, html: chave("cargo") + t("Desenvolvedor de chatbots") + p(",") },
        { nivel: 1, html: chave("plataforma") + t("Blip") + p(",") },
        { nivel: 1, html: chave("canal") + t("WhatsApp") + p(",") },
        {
            grupo: "faz", abre: "{", fecha: "},", resumo: "4 coisas",
            filhos: [
                chave("fluxos") + t("menus, perguntas, validação e transbordo para atendente") + p(","),
                chave("scripts") + t("JavaScript com as regras de negócio por trás do bot") + p(","),
                chave("integracoes") + t("pedido, cadastro, rastreio e código de verificação via API") + p(","),
                chave("whatsappFlows") + t("formulários dentro do WhatsApp, feitos a partir do design das telas")
            ]
        },
        {
            grupo: "comoTrabalho", abre: "[", fecha: "],", resumo: "4 etapas",
            filhos: [
                '<span class="p-com">// o que o cliente precisa resolver e onde a informação mora</span>',
                t("entender") + p(","),
                '<span class="p-com">// caminhos, exceções e quando chamar uma pessoa</span>',
                t("desenhar") + p(","),
                '<span class="p-com">// blocos, scripts e integrações no padrão do time</span>',
                t("construir") + p(","),
                '<span class="p-com">// testo os caminhos, guardo evidência e publico com backup</span>',
                t("testar e publicar")
            ]
        },
        { nivel: 1, html: chave("linguagens") + lista(["JavaScript", "HTML", "CSS"]) + p(",") },
        { nivel: 1, html: chave("ferramentas") + lista(["PowerShell", "Git", "Postman"]) + p(",") },
        { nivel: 1, html: chave("setores") + lista(["varejo", "saúde", "e-commerce"]) + p(",") },
        { nivel: 1, html: chave("foco") + t("automação de atendimento") },
        { nivel: 0, html: p("};") }
    ];

    function linha(html, nivel) {
        const div = document.createElement("div");
        div.className = "p-linha";
        div.style.setProperty("--nivel", nivel);
        div.innerHTML = html;
        return div;
    }

    function montarPerfil() {
        const visiveis = [];

        LINHAS.forEach(function (item) {
            if (!item.grupo) {
                const l = linha(item.html, item.nivel);
                perfil.appendChild(l);
                visiveis.push(l);
                return;
            }

            // cabeçalho clicável: ▸ faz: { … 4 coisas },
            const cabeca = linha("", 1);
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "p-abrir";
            botao.setAttribute("aria-expanded", "false");
            botao.innerHTML = '<span class="p-seta">▸</span>' + chave(item.grupo) + p(item.abre);
            const resumo = document.createElement("span");
            resumo.className = "p-resumo";
            resumo.textContent = " … " + item.resumo + " " + item.fecha;
            cabeca.appendChild(botao);
            cabeca.appendChild(resumo);

            const grupo = document.createElement("div");
            grupo.className = "p-grupo";
            grupo.hidden = true;
            item.filhos.forEach(function (html, i) {
                const l = linha(html, 2);
                l.style.setProperty("--i", i);
                grupo.appendChild(l);
            });
            const fecha = linha(p(item.fecha), 1);
            fecha.style.setProperty("--i", item.filhos.length);
            grupo.appendChild(fecha);

            botao.addEventListener("click", function () {
                const aberto = botao.getAttribute("aria-expanded") === "true";
                botao.setAttribute("aria-expanded", String(!aberto));
                grupo.hidden = aberto;
                resumo.hidden = !aberto;
            });

            perfil.appendChild(cabeca);
            perfil.appendChild(grupo);
            visiveis.push(cabeca);
        });

        return visiveis;
    }

    if (perfil) {
        const linhas = montarPerfil();
        const cursor = document.createElement("span");
        cursor.className = "p-cursor";

        if (semMovimento) {
            linhas.forEach(function (l) { l.classList.add("vis"); });
            linhas[linhas.length - 1].appendChild(cursor);
        } else {
            // o robô "digita" o objeto quando a seção aparece
            quandoAparecer(perfil, function () {
                linhas.forEach(function (l, i) {
                    setTimeout(function () {
                        l.classList.add("vis");
                        l.appendChild(cursor);
                    }, 350 + i * 110);
                });
            });
        }
    }

    // =====================================================
    // 2. Terminal: simulação das automações
    // =====================================================
    const tarefasEl = document.getElementById("tarefas");
    const tela = document.getElementById("terminal");

    function agora() {
        const d = new Date();
        const dois = function (n) { return String(n).padStart(2, "0"); };
        return d.getFullYear() + "-" + dois(d.getMonth() + 1) + "-" + dois(d.getDate()) + "_" + dois(d.getHours()) + dois(d.getMinutes());
    }

    const TAREFAS = [
        {
            rotulo: "Publicar um fluxo",
            descricao: "Publica as alterações do bot com backup antes e conferindo se alguém está mexendo no fluxo.",
            linhas: [
                ["cmd", "publicar-fluxo --bot loja-modelo"],
                ["", "baixando o fluxo atual..."],
                ["fraco", "  148 blocos, 12 scripts"],
                ["", "salvando backup..."],
                ["fraco", "  backups/loja-modelo_" + agora() + ".json"],
                ["", "conferindo se alguém está com o fluxo aberto..."],
                ["fraco", "  ninguém editando, pode seguir"],
                ["", "aplicando 3 alterações..."],
                ["ok", "fluxo publicado"]
            ]
        },
        {
            rotulo: "Gerar um Flow a partir do design",
            descricao: "Lê as telas desenhadas e monta o formulário do WhatsApp já conferido com as regras da Meta.",
            linhas: [
                ["cmd", "gerar-flow agendamento.pdf"],
                ["", "lendo as telas do design..."],
                ["fraco", "  3 telas, 6 campos, 1 confirmação"],
                ["", "montando o formulário..."],
                ["", "conferindo as regras da Meta..."],
                ["fraco", "  0 erros, 0 avisos"],
                ["ok", "pronto para colar no editor de Flows"]
            ]
        },
        {
            rotulo: "Migrar para o padrão novo",
            descricao: "Atualiza fluxos antigos para a versão nova do padrão do time, sem refazer bloco por bloco à mão.",
            linhas: [
                ["cmd", "migrar-padrao --bot vendas"],
                ["", "lendo 212 blocos..."],
                ["", "trocando as ações antigas pelas novas..."],
                ["fraco", "  87 trackings, 34 scripts, 19 ações globais"],
                ["", "revisando nomes e posições dos blocos..."],
                ["ok", "212 de 212 blocos migrados, 0 pendências"]
            ]
        },
        {
            rotulo: "Tirar prints de evidência",
            descricao: "Abre a conversa e tira os prints em formato de celular, prontos para anexar na tarefa.",
            linhas: [
                ["cmd", "prints-evidencia --conversa \"consulta de pedido\""],
                ["", "abrindo a conversa no navegador..."],
                ["", "ajustando a tela para formato de celular..."],
                ["fraco", "  390 x 844"],
                ["", "percorrendo o caminho e tirando os prints..."],
                ["ok", "6 prints salvos, prontos para anexar"]
            ]
        }
    ];

    let execucao = 0;

    function esperar(ms) { return new Promise(function (r) { setTimeout(r, semMovimento ? 0 : ms); }); }

    function novaLinha(tipo) {
        const div = document.createElement("div");
        div.className = "t-linha" + (tipo ? " t-" + tipo : "");
        tela.appendChild(div);
        return div;
    }

    async function rodar(indice, pelaPessoa) {
        const minha = ++execucao;
        const tarefa = TAREFAS[indice];

        tarefasEl.querySelectorAll("button").forEach(function (b, i) {
            b.setAttribute("aria-pressed", String(i === indice));
        });
        tela.innerHTML = "";

        const desc = document.createElement("p");
        desc.className = "t-desc";
        desc.textContent = tarefa.descricao;
        tela.appendChild(desc);

        for (let i = 0; i < tarefa.linhas.length; i++) {
            if (minha !== execucao) return;
            const tipo = tarefa.linhas[i][0];
            const texto = tarefa.linhas[i][1];
            const div = novaLinha(tipo);

            if (tipo === "cmd") {
                // digita o comando
                for (let c = 1; c <= texto.length; c++) {
                    if (minha !== execucao) return;
                    div.textContent = texto.slice(0, c);
                    await esperar(22);
                }
                await esperar(350);
            } else {
                div.textContent = texto;
                await esperar(tipo === "fraco" ? 220 : 520);
            }
        }

        // quando foi a pessoa que mandou rodar, o Bit (robô do site) reage
        if (pelaPessoa && minha === execucao) {
            window.dispatchEvent(new CustomEvent("robo", { detail: { fala: "Feito! ✓", emocao: "feliz", ms: 1400 } }));
        }
    }

    if (tarefasEl && tela) {
        TAREFAS.forEach(function (tarefa, i) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = tarefa.rotulo;
            b.setAttribute("aria-pressed", "false");
            b.addEventListener("click", function () { rodar(i, true); });
            tarefasEl.appendChild(b);
        });

        quandoAparecer(tela, function () { rodar(0); });
    }

    // =====================================================
    // 3. Prévias dos sites: iframe de 1280px encolhido
    // =====================================================
    const previas = document.querySelectorAll(".projeto-previa");

    function ajustarPrevias() {
        previas.forEach(function (el) {
            el.style.setProperty("--escala", (el.clientWidth / 1280).toFixed(4));
        });
    }

    if (previas.length) {
        ajustarPrevias();
        if (window.ResizeObserver) {
            const ro = new ResizeObserver(ajustarPrevias);
            previas.forEach(function (el) { ro.observe(el); });
        } else {
            window.addEventListener("resize", ajustarPrevias);
        }
    }
})();
