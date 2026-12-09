// =========================================================
// Seções: perfil em forma de objeto e escala das prévias dos sites.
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
        { nivel: 1, html: chave("canais") + t("WhatsApp e outros") + p(",") },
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
    // 2. Prévias dos sites: iframe de 1280px encolhido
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
