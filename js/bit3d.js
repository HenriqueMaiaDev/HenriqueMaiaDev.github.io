// =========================================================
// Bit em 3D
// Este módulo só desenha. Posição, física, falas e emoções continuam no
// robo.js; aqui eu leio o que ele já publica no #robo (classes de emoção e
// as variáveis --ox, --oy, --empuxo, --heroi e --s) e desenho o Bit com
// Three.js num canvas, no lugar do SVG.
// Sem WebGL, ou se o Three.js não carregar, o SVG continua como sempre.
// Para ver a versão sem 3D: ?bit=2d
// =========================================================
const raiz = document.documentElement;
const robo = document.getElementById("robo");
const flutua = robo && robo.querySelector(".robo-flutua");
const entrada = robo && robo.querySelector(".robo-entrada");
const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function desistir() {
    raiz.classList.remove("bit-3d-vem", "bit-3d");
}

function temWebGL() {
    try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch (e) {
        return false;
    }
}

if (!robo || !flutua || /[?&]bit=2d/.test(location.search) || !temWebGL()) {
    desistir();
} else {
    import("three").then(montar).catch(desistir);
}

function montar(THREE) {
    // canvas em px de CSS, centrado no robô (o SVG tem 200 x 270)
    const LARGURA = 440;
    const ALTURA = 520;
    const ROSA = "#ff8fa6";

    const canvas = document.createElement("canvas");
    canvas.className = "robo-3d";
    canvas.setAttribute("aria-hidden", "true");

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    } catch (e) {
        desistir();
        return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;

    const cena = new THREE.Scene();

    // 1 unidade = 100 px do SVG; o centro do canvas fica 20 px abaixo do centro do robô
    const camera = new THREE.PerspectiveCamera(22, LARGURA / ALTURA, 0.1, 60);
    const distancia = (ALTURA / 200) / Math.tan(THREE.MathUtils.degToRad(11));
    camera.position.set(0, -0.2, distancia);
    camera.lookAt(0, -0.2, 0);

    // ---------- luz ----------
    // um "estúdio" pequeno vira o reflexo dos materiais: luz branca em cima,
    // uma na esquerda e uma rosa atrás à direita
    function estudio() {
        const s = new THREE.Scene();
        s.add(new THREE.Mesh(
            new THREE.BoxGeometry(14, 14, 14),
            new THREE.MeshBasicMaterial({ color: 0x121212, side: THREE.BackSide })
        ));
        function painel(cor, forca, w, h, x, y, z) {
            const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), side: THREE.DoubleSide });
            const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
            p.position.set(x, y, z);
            p.lookAt(0, 0, 0);
            s.add(p);
        }
        painel(0xffffff, 6, 7, 3, 0, 6, 2);
        painel(0xffffff, 3.2, 3, 5, -6, 1, 3);
        painel(ROSA, 4, 2.5, 6, 6, 0, -2);
        painel(0xffffff, 1.1, 6, 2, 0, -1.5, 6);
        return s;
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    cena.environment = pmrem.fromScene(estudio(), 0.03).texture;
    pmrem.dispose();

    const chave = new THREE.DirectionalLight(0xffffff, 1.5);
    chave.position.set(-3, 4, 5);
    cena.add(chave);
    const contraluz = new THREE.DirectionalLight(ROSA, 2.4);
    contraluz.position.set(4, 1.5, -3);
    cena.add(contraluz);
    cena.add(new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.35));
    const luzFogo = new THREE.PointLight(ROSA, 0, 2.4, 2);
    luzFogo.position.set(0, -1.05, 0.3);
    cena.add(luzFogo);

    // ---------- materiais ----------
    const casco = new THREE.MeshPhysicalMaterial({ color: 0xf3f3f3, roughness: 0.34, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.18 });
    const mao = casco.clone();
    mao.color.set(0xd2d2d2);
    const metal = new THREE.MeshStandardMaterial({ color: 0xc9c9c9, roughness: 0.26, metalness: 0.85 });
    const vidro = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 });
    const luzPeito = new THREE.MeshStandardMaterial({ color: ROSA, emissive: ROSA, emissiveIntensity: 1, roughness: 0.35 });
    const luzAntena = luzPeito.clone();
    const escuro = new THREE.MeshBasicMaterial({ color: ROSA });

    // ---------- geometrias ----------
    // junta os vértices repetidos para a luz correr lisa pelas bordas arredondadas
    function alisar(geo) {
        const pos = geo.getAttribute("position");
        const mapa = new Map();
        const pontos = [];
        const indice = [];
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            const chaveV = Math.round(x * 1e4) + "," + Math.round(y * 1e4) + "," + Math.round(z * 1e4);
            let n = mapa.get(chaveV);
            if (n === undefined) {
                n = pontos.length / 3;
                mapa.set(chaveV, n);
                pontos.push(x, y, z);
            }
            indice.push(n);
        }
        const nova = new THREE.BufferGeometry();
        nova.setAttribute("position", new THREE.Float32BufferAttribute(pontos, 3));
        nova.setIndex(indice);
        nova.computeVertexNormals();
        geo.dispose();
        return nova;
    }

    function retangulo(w, h, r) {
        r = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001));
        const x = -w / 2;
        const y = -h / 2;
        const s = new THREE.Shape();
        s.moveTo(x + r, y);
        s.lineTo(x + w - r, y);
        s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
        s.lineTo(x + w, y + h - r);
        s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
        s.lineTo(x + r, y + h);
        s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
        s.lineTo(x, y + r);
        s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
        return s;
    }

    // bloco de cantos redondos: w x h x d no total, r = canto de frente, b = borda
    function bloco(w, h, d, r, b) {
        const geo = new THREE.ExtrudeGeometry(retangulo(w - 2 * b, h - 2 * b, r - b), {
            depth: d - 2 * b,
            bevelEnabled: true,
            bevelThickness: b,
            bevelSize: b,
            bevelSegments: 8,
            curveSegments: 14
        });
        geo.translate(0, 0, -(d - 2 * b) / 2);
        return alisar(geo);
    }

    // luz do peito: um balão de conversa
    function balao() {
        const corpo = retangulo(0.28, 0.19, 0.075);
        const rabo = new THREE.Shape();
        rabo.moveTo(-0.09, -0.06);
        rabo.lineTo(-0.1, -0.165);
        rabo.lineTo(0.0, -0.075);
        rabo.lineTo(-0.09, -0.06);
        const geo = new THREE.ExtrudeGeometry([corpo, rabo], {
            depth: 0.02,
            bevelEnabled: true,
            bevelThickness: 0.018,
            bevelSize: 0.012,
            bevelSegments: 4,
            curveSegments: 10
        });
        return alisar(geo);
    }

    // cone da chama, com a base no zero e a ponta para baixo
    function cone(r, h) {
        const geo = new THREE.ConeGeometry(r, h, 28, 1, true);
        geo.rotateX(Math.PI);
        geo.translate(0, -h / 2, 0);
        return geo;
    }

    function chamaMaterial(r, g, b, forca) {
        return new THREE.ShaderMaterial({
            uniforms: { cor: { value: new THREE.Vector3(r, g, b) }, forca: { value: forca } },
            vertexShader:
                "varying vec2 vUv;" +
                "void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
            fragmentShader:
                "uniform vec3 cor; uniform float forca; varying vec2 vUv;" +
                "void main() {" +
                "  float a = pow(1.0 - vUv.y, 1.5) * forca;" +
                "  vec3 c = mix(vec3(1.0), cor, smoothstep(0.0, 0.5, vUv.y));" +
                "  gl_FragColor = vec4(c * a, a);" +
                "}",
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        });
    }

    // brilho redondo (sprite) para antena, peito, chama e anéis
    const texBrilho = (function () {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const g = c.getContext("2d");
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    })();

    function brilho(cor, tamanho, opacidade) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
            map: texBrilho,
            color: cor,
            transparent: true,
            opacity: opacidade,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        sp.scale.setScalar(tamanho);
        return sp;
    }

    function malha(geo, mat, x, y, z) {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x || 0, y || 0, z || 0);
        return m;
    }

    // ---------- o Bit ----------
    // coordenadas: SVG (x, y) vira ((x - 100) / 100, (135 - y) / 100)
    const bit = new THREE.Group();
    cena.add(bit);

    bit.add(malha(bloco(0.92, 0.74, 0.72, 0.28, 0.13), casco, 0, -0.38, 0));
    bit.add(malha(new THREE.CylinderGeometry(0.12, 0.135, 0.18, 32), metal, 0, -0.02, 0));
    const peito = malha(balao(), luzPeito, 0, -0.345, 0.345);
    bit.add(peito);
    const brilhoPeito = brilho(ROSA, 0.75, 0.45);
    brilhoPeito.position.set(0, -0.35, 0.42);
    bit.add(brilhoPeito);

    // costas: uma placa de metal com uma luz rosa pequena
    bit.add(malha(bloco(0.44, 0.34, 0.08, 0.09, 0.025), metal, 0, -0.36, -0.345));
    bit.add(malha(new THREE.SphereGeometry(0.03, 16, 12), luzAntena, 0.12, -0.27, -0.39));

    // propulsor e chama
    bit.add(malha(new THREE.CylinderGeometry(0.165, 0.11, 0.2, 32), metal, 0, -0.79, 0));
    const bocal = malha(new THREE.CircleGeometry(0.088, 28), escuro, 0, -0.892, 0);
    bocal.rotation.x = Math.PI / 2;
    bit.add(bocal);
    const chama = new THREE.Group();
    chama.position.set(0, -0.89, 0);
    bit.add(chama);
    const chamaFora = malha(cone(0.12, 0.74), chamaMaterial(1, 0.56, 0.65, 1.0));
    const chamaDentro = malha(cone(0.062, 0.4), chamaMaterial(1, 0.85, 0.9, 1.0));
    chama.add(chamaFora, chamaDentro);
    const brilhoChama = brilho(ROSA, 0.9, 0.55);
    brilhoChama.position.set(0, -1.02, 0);
    bit.add(brilhoChama);

    // braços: o pivô é o ombro
    function braco(lado) {
        const g = new THREE.Group();
        g.position.set(lado * 0.575, -0.16, 0);
        g.add(malha(new THREE.CapsuleGeometry(0.085, 0.31, 10, 24), casco, 0, -0.19, 0));
        g.add(malha(new THREE.SphereGeometry(0.092, 28, 20), mao, 0, -0.47, 0));
        bit.add(g);
        return g;
    }
    const bracoE = braco(-1);
    const bracoD = braco(1);

    // cabeça: o pivô é o pescoço
    const cabeca = new THREE.Group();
    cabeca.position.set(0, 0.03, 0);
    bit.add(cabeca);
    cabeca.add(malha(bloco(1.32, 0.96, 0.92, 0.36, 0.14), casco, 0, 0.48, 0));
    cabeca.add(malha(bloco(1.04, 0.6, 0.12, 0.26, 0.04), vidro, 0, 0.48, 0.42));
    // nuca: três frestas de ventilação (aparecem quando ele gira)
    const fresta = bloco(0.4, 0.045, 0.05, 0.022, 0.012);
    const frestaMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.6, metalness: 0.3 });
    [0.38, 0.48, 0.58].forEach(function (y) {
        cabeca.add(malha(fresta, frestaMat, 0, y, -0.455));
    });
    const orelha = bloco(0.16, 0.36, 0.44, 0.08, 0.05);
    cabeca.add(malha(orelha, metal, -0.68, 0.48, 0));
    cabeca.add(malha(orelha, metal, 0.68, 0.48, 0));

    const antena = new THREE.Group();
    antena.position.set(0, 0.94, 0);
    cabeca.add(antena);
    antena.add(malha(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 14), metal, 0, 0.12, 0));
    antena.add(malha(new THREE.SphereGeometry(0.078, 28, 20), luzAntena, 0, 0.25, 0));
    const brilhoAntena = brilho(ROSA, 0.5, 0.7);
    brilhoAntena.position.set(0, 0.25, 0.02);
    antena.add(brilhoAntena);

    // rosto: desenhado num canvas 2D (os mesmos traços do SVG) e colado no visor
    const rosto = document.createElement("canvas");
    rosto.width = 416;
    rosto.height = 240;
    const rc = rosto.getContext("2d");
    const texRosto = new THREE.CanvasTexture(rosto);
    texRosto.colorSpace = THREE.SRGBColorSpace;
    texRosto.anisotropy = 4;
    const face = malha(
        new THREE.PlaneGeometry(1.04, 0.6),
        new THREE.MeshBasicMaterial({ map: texRosto, transparent: true, depthWrite: false, toneMapped: false }),
        0, 0.48, 0.484
    );
    cabeca.add(face);

    const TRACOS = {
        feliz: [new Path2D("M71 89 Q79.5 72 88 89"), new Path2D("M112 89 Q120.5 72 129 89")],
        dormindo: [new Path2D("M71 85 Q79.5 92 88 85"), new Path2D("M112 85 Q120.5 92 129 85")],
        espiral: new Path2D("M0 0 m-1.5 0 a1.5 1.5 0 1 1 3 0 a3.5 3.5 0 1 1 -7 0 a5.5 5.5 0 1 1 11 0 a7.5 7.5 0 1 1 -15 0"),
        boca: new Path2D("M91 102 Q100 108 109 102")
    };

    function pilula(cx, cy, w, h) {
        const r = Math.min(w, h) / 2;
        const x = cx - w / 2;
        const y = cy - h / 2;
        rc.beginPath();
        rc.moveTo(x + r, y);
        rc.arcTo(x + w, y, x + w, y + h, r);
        rc.arcTo(x + w, y + h, x, y + h, r);
        rc.arcTo(x, y + h, x, y, r);
        rc.arcTo(x, y, x + w, y, r);
        rc.closePath();
        rc.fill();
    }

    function desenharRosto(e) {
        rc.setTransform(1, 0, 0, 1, 0, 0);
        rc.clearRect(0, 0, rosto.width, rosto.height);
        // mesmas coordenadas do SVG: o visor vai de (48, 54) a (152, 114)
        rc.setTransform(4, 0, 0, 4, -192, -216);
        rc.strokeStyle = ROSA;
        rc.fillStyle = ROSA;
        rc.lineCap = "round";
        rc.lineJoin = "round";
        rc.shadowColor = "rgba(255, 143, 166, 0.95)";
        rc.shadowBlur = 16;
        rc.globalAlpha = 1;

        if (e.modo === "feliz") {
            rc.lineWidth = 5.5;
            rc.save();
            rc.translate(e.ox * 0.5, e.oy * 0.5);
            TRACOS.feliz.forEach(function (p) { rc.stroke(p); });
            rc.restore();
        } else if (e.modo === "tonto") {
            rc.lineWidth = 2.6;
            [79.5, 120.5].forEach(function (cx) {
                rc.save();
                rc.translate(cx, 83);
                rc.rotate(e.giro);
                rc.stroke(TRACOS.espiral);
                rc.restore();
            });
        } else if (e.modo === "dormindo") {
            rc.globalAlpha = 0.7;
            rc.lineWidth = 4;
            TRACOS.dormindo.forEach(function (p) { rc.stroke(p); });
            rc.globalAlpha = 1;
        } else {
            const k = e.modo === "susto" ? 1.3 : 1;
            [79.5, 120.5].forEach(function (cx) {
                pilula(cx + e.ox, 83 + e.oy, 15 * k, Math.max(2.2, 22 * k * e.piscar));
            });
        }

        rc.lineWidth = 3;
        if (e.boca === "o") {
            rc.beginPath();
            rc.ellipse(100, 104.5, 4.5, Math.max(1.2, 5.5 * e.bocaY), 0, 0, Math.PI * 2);
            rc.stroke();
        } else {
            rc.globalAlpha = 0.8;
            rc.stroke(TRACOS.boca);
        }
        texRosto.needsUpdate = true;
    }

    // anéis em órbita (só no topo da página, como os anéis do SVG)
    const aneis = new THREE.Group();
    aneis.position.set(0, 0.11, 0);
    cena.add(aneis);
    function anel(raio, cor, opacidade, inclX, inclY) {
        const fora = new THREE.Group();
        fora.rotation.set(THREE.MathUtils.degToRad(inclX), THREE.MathUtils.degToRad(inclY), 0);
        const gira = new THREE.Group();
        fora.add(gira);
        const linha = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthWrite: false });
        gira.add(new THREE.Mesh(new THREE.TorusGeometry(raio, 0.008, 6, 180), linha));
        const bola = new THREE.MeshBasicMaterial({ color: cor, transparent: true, depthWrite: false });
        gira.add(malha(new THREE.SphereGeometry(0.05, 16, 12), bola, 0, raio, 0));
        const luz = brilho(cor, 0.36, 0.9);
        luz.position.set(0, raio, 0);
        gira.add(luz);
        aneis.add(fora);
        return { gira: gira, linha: linha, bola: bola, luz: luz.material, base: opacidade };
    }
    const anel1 = anel(1.8, ROSA, 0.45, -74, 0);
    const anel2 = anel(1.45, 0xffffff, 0.2, -70, 22);

    // ---------- estado lido do robo.js ----------
    function numero(nome, padrao) {
        const v = parseFloat(robo.style.getPropertyValue(nome));
        return isNaN(v) ? padrao : v;
    }
    function modoAtual(cl) {
        if (cl.contains("tonto")) return "tonto";
        if (cl.contains("dormindo")) return "dormindo";
        if (cl.contains("feliz")) return "feliz";
        if (cl.contains("susto")) return "susto";
        return "normal";
    }
    function limitar(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function rad(g) { return g * Math.PI / 180; }
    function aproximar(atual, alvo, taxa, dt) { return atual + (alvo - atual) * (1 - Math.exp(-taxa * dt)); }
    function entreN(a, b, t) { return a + (b - a) * t; }
    function suave(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

    // olhar à toa quando ninguém mexe o mouse (no celular, o tempo todo)
    let ultimoPonteiro = -1e9;
    window.addEventListener("pointermove", function (ev) {
        if (ev.pointerType === "mouse") ultimoPonteiro = performance.now();
    }, { passive: true });
    const olhar = { yaw: 0, pitch: 0, troca: 0 };

    const v = {
        e: 9, d: -9, eX: 0, dX: 0,
        yaw: 0, pitch: 0, inclina: 0, baixa: 0,
        corpo: 0, recua: 0,
        antena: 0, antenaVel: 0,
        vx: 0, vxAntes: 0, xAntes: null
    };
    let pirueta = null;
    let danca = null;           // { desde, dur }
    const rodopio = { angulo: 0, vel: 0 };   // quando é jogado com força
    let puloAntes = false;
    let proximaPiscada = 2000;
    let assinatura = "";
    let pixelAtual = 0;
    let antes = performance.now();
    let perdido = false;

    canvas.addEventListener("webglcontextlost", function (ev) {
        ev.preventDefault();
        perdido = true;
        raiz.classList.remove("bit-3d");
    });
    canvas.addEventListener("webglcontextrestored", function () {
        perdido = false;
        assinatura = "";
        texRosto.needsUpdate = true;
        raiz.classList.add("bit-3d");
    });

    function girar(voltas, duracao) {
        if (semMovimento) return;
        pirueta = { desde: performance.now(), dur: duracao, voltas: voltas };
    }

    function dancar(ms) {
        if (semMovimento) return;
        danca = { desde: performance.now(), dur: ms || 3200 };
    }

    function quadro(agora) {
        requestAnimationFrame(quadro);
        if (perdido) return;
        const dt = Math.min(0.05, Math.max(0.001, (agora - antes) / 1000));
        antes = agora;
        const t = semMovimento ? 0 : agora / 1000;
        const cl = robo.classList;
        const modo = modoAtual(cl);
        const dormindo = modo === "dormindo";

        // resolução acompanha o tamanho do robô na tela
        const s = numero("--s", 1);
        const pixel = Math.ceil(Math.min(window.devicePixelRatio || 1, 2) * Math.max(s, 0.3) * 1.06 * 10) / 10;
        if (pixel !== pixelAtual) {
            pixelAtual = pixel;
            renderer.setPixelRatio(pixel);
            renderer.setSize(LARGURA, ALTURA, false);
        }

        // velocidade lateral (px por quadro de 60 Hz)
        const pos = window.Robo ? window.Robo.posicao() : { x: 0 };
        if (v.xAntes === null) v.xAntes = pos.x;
        const vxAgora = limitar((pos.x - v.xAntes) / (dt * 60), -80, 80);
        v.xAntes = pos.x;
        v.vxAntes = v.vx;
        v.vx = aproximar(v.vx, vxAgora, 10, dt);
        const acel = v.vx - v.vxAntes;

        const ox = numero("--ox", 0);
        const oy = numero("--oy", 0);
        const empuxo = numero("--empuxo", 1);
        const heroi = numero("--heroi", 0);

        // ----- braços (mesmos ângulos do CSS: positivo = horário) -----
        let e = 9 + 5 * Math.sin(t * Math.PI * 2 / 5.8);
        let d = -(9 + 5 * Math.sin(t * Math.PI * 2 / 6.2 + 1));
        let eX = 0.12 * Math.sin(t * 1.3);
        let dX = 0.12 * Math.sin(t * 1.3 + 2);
        if (cl.contains("arrastado")) { e = 150; d = -150; }
        else if (modo === "susto") { e = 120; d = -120; }
        else if (dormindo) { e = 2; d = -2; eX = 0; dX = 0; }
        else if (modo === "feliz") {
            e = 140 + 14 * Math.sin(t * 14);
            d = -(140 + 14 * Math.sin(t * 14 + 1.5));
        } else {
            if (cl.contains("pegando")) { e = 82; eX = -0.35; }
            if (cl.contains("acenando")) {
                d = -(132 + 18 * Math.sin(t * Math.PI * 2 / 0.9));
                dX = -0.3;
            }
        }
        // dança: braços alternados no ritmo, corpo balança de um lado para o outro
        let batida = 0;
        let forcaDanca = 0;
        if (danca) {
            const passou = agora - danca.desde;
            const p = passou / danca.dur;
            if (p >= 1) danca = null;
            else {
                forcaDanca = Math.min(1, p * 6, (1 - p) * 6);
                batida = (passou / 1000) * Math.PI * 2 * 1.7;
                if (!cl.contains("arrastado")) {
                    e = entreN(e, 95 + 45 * Math.sin(batida), forcaDanca);
                    d = entreN(d, -(95 + 45 * Math.sin(batida + Math.PI)), forcaDanca);
                    eX = -0.25 * forcaDanca;
                    dX = -0.25 * forcaDanca;
                }
            }
        }
        const atraso = limitar(v.vx * 1.1, -28, 28);
        v.e = aproximar(v.e, e + atraso, 9, dt);
        v.d = aproximar(v.d, d + atraso, 9, dt);
        v.eX = aproximar(v.eX, eX, 6, dt);
        v.dX = aproximar(v.dX, dX, 6, dt);
        bracoE.rotation.set(v.eX, 0, -rad(v.e));
        bracoD.rotation.set(v.dX, 0, -rad(v.d));

        // ----- cabeça -----
        const mouseParado = agora - ultimoPonteiro > 3500;
        if (mouseParado && !dormindo && !semMovimento && agora > olhar.troca) {
            const olhando = Math.random() < 0.6;
            olhar.yaw = olhando ? (Math.random() - 0.5) * 0.8 : 0;
            olhar.pitch = olhando ? (Math.random() - 0.3) * 0.25 : 0;
            olhar.troca = agora + 1800 + Math.random() * 3200;
        }
        if (!mouseParado || dormindo) { olhar.yaw = 0; olhar.pitch = 0; }

        let yaw = (ox / 7) * 0.42 + olhar.yaw;
        let pitch = (oy / 5) * 0.2 + olhar.pitch;
        let inclina = 0;
        let baixa = 0;
        if (dormindo) { yaw = 0; pitch = 0.2; inclina = rad(7); baixa = -0.05; }
        if (modo === "tonto") { yaw += Math.sin(t * 9) * 0.3; inclina = Math.sin(t * 7) * 0.12; }
        if (cl.contains("falando")) baixa += Math.abs(Math.sin(t * 19)) * 0.018;
        if (forcaDanca) {
            yaw += Math.sin(batida / 2) * 0.45 * forcaDanca;
            inclina += Math.sin(batida) * 0.12 * forcaDanca;
        }
        v.yaw = aproximar(v.yaw, yaw, 7, dt);
        v.pitch = aproximar(v.pitch, pitch, 7, dt);
        v.inclina = aproximar(v.inclina, inclina, 4, dt);
        v.baixa = aproximar(v.baixa, baixa, 12, dt);
        cabeca.rotation.set(v.pitch, v.yaw, v.inclina, "YXZ");
        cabeca.position.y = 0.03 + v.baixa;

        // antena: mola que fica para trás quando ele acelera
        v.antenaVel = v.antenaVel * 0.86 - v.antena * 0.12 + acel * 0.02;
        v.antena = limitar(v.antena + v.antenaVel, -0.7, 0.7);
        antena.rotation.z = v.antena + Math.sin(t * 2.1) * 0.05;

        // ----- corpo: vira para onde está indo; susto dá um tranco para trás -----
        v.corpo = aproximar(v.corpo, limitar(v.vx * 0.03, -0.6, 0.6) + v.yaw * 0.25, 5, dt);
        v.recua = aproximar(v.recua, modo === "susto" ? -0.5 : 0, modo === "susto" ? 18 : 5, dt);

        // pirueta: chegada e comemoração
        const pulo = entrada.classList.contains("pulo");
        if (pulo && !puloAntes) girar(1, 850);
        puloAntes = pulo;
        let volta = 0;
        if (pirueta) {
            const p = (agora - pirueta.desde) / pirueta.dur;
            if (p >= 1) pirueta = null;
            else volta = suave(p) * Math.PI * 2 * pirueta.voltas;
        }
        // jogado com força: rodopia e depois volta de frente
        if (!semMovimento) {
            if (!cl.contains("arrastado") && Math.abs(v.vx) > 22) rodopio.vel += v.vx * 0.0011 * dt * 60;
            rodopio.vel = limitar(rodopio.vel * Math.pow(0.95, dt * 60), -0.45, 0.45);
            rodopio.angulo += rodopio.vel * dt * 60;
            if (Math.abs(rodopio.vel) < 0.02) {
                const frente = Math.round(rodopio.angulo / (Math.PI * 2)) * Math.PI * 2;
                rodopio.angulo = aproximar(rodopio.angulo, frente, 5, dt);
            }
        }

        bit.rotation.set(0, v.corpo + volta + rodopio.angulo, -Math.sin(batida / 2) * 0.14 * forcaDanca);
        bit.position.set(
            Math.sin(batida / 2) * 0.14 * forcaDanca,
            Math.abs(Math.sin(batida)) * 0.08 * forcaDanca,
            v.recua
        );

        // ----- luzes -----
        const pulsoA = 0.5 + 0.5 * Math.cos(t * Math.PI * 2 / 1.6);
        const pulsoP = 0.5 + 0.5 * Math.cos(t * Math.PI * 2 / 2.4);
        luzAntena.emissiveIntensity = dormindo ? 0.12 : 0.55 + 0.9 * pulsoA;
        brilhoAntena.material.opacity = dormindo ? 0.08 : 0.35 + 0.5 * pulsoA;
        luzPeito.emissiveIntensity = 0.6 + 0.7 * pulsoP;
        brilhoPeito.material.opacity = 0.2 + 0.35 * pulsoP;

        // ----- chama -----
        const tremor = semMovimento ? 1 : 0.86 + 0.14 * Math.sin(t * 57) * Math.sin(t * 31);
        const largura = semMovimento ? 1 : 0.92 + 0.08 * Math.sin(t * 43);
        chama.scale.set(largura, Math.max(0.2, empuxo) * tremor, largura);
        brilhoChama.material.opacity = 0.25 + 0.3 * Math.min(empuxo, 1.6);
        luzFogo.intensity = 1.4 * empuxo;

        // ----- anéis -----
        aneis.visible = heroi > 0.01;
        if (aneis.visible) {
            anel1.gira.rotation.z = t * Math.PI * 2 / 8;
            anel2.gira.rotation.z = -t * Math.PI * 2 / 12;
            [anel1, anel2].forEach(function (a) {
                a.linha.opacity = a.base * heroi;
                a.bola.opacity = heroi;
                a.luz.opacity = 0.9 * heroi;
            });
        }

        // ----- rosto (só redesenha quando muda) -----
        if (agora > proximaPiscada + 160) proximaPiscada = agora + 2600 + Math.random() * 3600;
        let piscar = 1;
        if (!semMovimento && agora > proximaPiscada) {
            piscar = 1 - 0.92 * Math.sin(Math.PI * (agora - proximaPiscada) / 160);
        }
        const bocaO = modo === "susto" || modo === "tonto" || cl.contains("falando");
        const estadoRosto = {
            modo: modo,
            ox: ox * 0.6,
            oy: oy * 0.6,
            piscar: piscar,
            giro: (t * Math.PI * 2 / 0.6) % (Math.PI * 2),
            boca: bocaO ? "o" : "sorriso",
            bocaY: cl.contains("falando") && !semMovimento ? 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 0.32)) : 1
        };
        const nova = [
            modo,
            Math.round(estadoRosto.ox * 2),
            Math.round(estadoRosto.oy * 2),
            Math.round(piscar * 20),
            modo === "tonto" ? Math.round(estadoRosto.giro * 10) : 0,
            estadoRosto.boca,
            Math.round(estadoRosto.bocaY * 10)
        ].join("|");
        if (nova !== assinatura) {
            assinatura = nova;
            desenharRosto(estadoRosto);
        }

        renderer.render(cena, camera);
    }

    // entra no lugar do SVG
    const svg = flutua.querySelector(".robo-svg");
    if (svg && svg.nextSibling) flutua.insertBefore(canvas, svg.nextSibling);
    else flutua.appendChild(canvas);

    renderer.setPixelRatio(1);
    renderer.setSize(LARGURA, ALTURA, false);
    try {
        renderer.compile(cena, camera);
    } catch (e) {
        canvas.remove();
        desistir();
        return;
    }
    requestAnimationFrame(function (agora) {
        antes = agora;
        quadro(agora);
        raiz.classList.add("bit-3d");
        if (!robo.classList.contains("chegou")) girar(2, 1400);
    });

    // retrato em alta resolução (usado para gerar a imagem de compartilhamento)
    function foto(escala) {
        renderer.setPixelRatio(escala || 3);
        renderer.setSize(LARGURA, ALTURA, false);
        renderer.render(cena, camera);
        const url = canvas.toDataURL("image/png");
        pixelAtual = 0;
        return url;
    }

    // retrato da cabeça, de frente e sorrindo, para o avatar dos chats
    function retrato() {
        const salvo = {
            bit: bit.rotation.clone(),
            bitPos: bit.position.clone(),
            cabeca: cabeca.rotation.clone(),
            cabecaY: cabeca.position.y,
            aneis: aneis.visible
        };
        bit.rotation.set(0, 0, 0);
        bit.position.set(0, 0, 0);
        cabeca.rotation.set(0, 0, 0);
        cabeca.position.y = 0.03;
        aneis.visible = false;
        desenharRosto({ modo: "normal", ox: 0, oy: 0, piscar: 1, giro: 0, boca: "sorriso", bocaY: 1 });
        renderer.setPixelRatio(3);
        renderer.setSize(LARGURA, ALTURA, false);
        renderer.render(cena, camera);

        // recorte quadrado em volta da cabeça (px de CSS do canvas, vezes 3)
        const lado = 132;
        const c = document.createElement("canvas");
        c.width = c.height = lado;
        c.getContext("2d").drawImage(canvas, (220 - 78) * 3, (184 - 78) * 3, 156 * 3, 156 * 3, 0, 0, lado, lado);
        const url = c.toDataURL("image/png");

        bit.rotation.copy(salvo.bit);
        bit.position.copy(salvo.bitPos);
        cabeca.rotation.copy(salvo.cabeca);
        cabeca.position.y = salvo.cabecaY;
        aneis.visible = salvo.aneis;
        assinatura = "";
        pixelAtual = 0;
        return url;
    }

    try {
        const url = retrato();
        document.querySelectorAll(".bit-avatar").forEach(function (av) {
            const img = document.createElement("img");
            img.src = url;
            img.alt = "";
            img.width = 40;
            img.height = 40;
            av.replaceChildren(img);
            av.classList.add("bit-avatar-3d");
        });
    } catch (e) { /* fica o avatar em SVG */ }

    window.Bit3D = { ativo: true, girar: girar, dancar: dancar, foto: foto };
}
