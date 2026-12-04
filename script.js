(function () {
  const track = document.getElementById("track"),
    phone = document.getElementById("phone"),
    card = document.getElementById("cardBtn"),
    phoneDot = document.getElementById("phoneDot"),
    statDist = document.getElementById("statDist"),
    statK = document.getElementById("statK"),
    statV = document.getElementById("statV"),
    statI = document.getElementById("statI"),
    statusEl = document.getElementById("status"),
    flowPath = document.getElementById("flowPath"),
    curArrowTop = document.getElementById("curArrowTop"),
    curArrowBottom = document.getElementById("curArrowBottom"),
    field1 = document.getElementById("field1"),
    field2 = document.getElementById("field2"),
    calcC = document.getElementById("calcC"),
    svgLval = document.getElementById("svgLval"),
    svgCval = document.getElementById("svgCval"),
    rowLval = document.getElementById("rowLval"),
    rowFval = document.getElementById("rowFval"),
    modalLval = document.getElementById("modalLval"),
    modalFval = document.getElementById("modalFval"),
    modalCval = document.getElementById("modalCval"),
    modalCapLabel = document.getElementById("modalCapLabel"),
    carrierLegend = document.getElementById("carrierLegend"),
    scope = document.getElementById("scope"),
    slider = document.getElementById("distSlider"),
    rangeSlider = document.getElementById("rangeSlider"),
    rangeVal = document.getElementById("rangeVal"),
    rangeRow = document.getElementById("rangeRow"),
    fieldCanvas = document.getElementById("fieldCanvas"),
    inputL = document.getElementById("inputL"),
    unitL = document.getElementById("unitL"),
    inputF = document.getElementById("inputF"),
    unitF = document.getElementById("unitF"),
    resetParams = document.getElementById("resetParams");
  const fieldCtx = fieldCanvas.getContext("2d");

  // -----------------------------------------------------------------------
  // -- Parâmetros do circuito LC (agora editáveis pelo usuário) --
  // L e f não são mais constantes fixas: o painel "Parâmetros do circuito
  // LC" deixa o usuário escolher outros valores. C é sempre recalculado a
  // partir de L e f pela mesma fórmula do exercício 5, reorganizada:
  //   f0 = 1 / (2π√(LC))  →  C = 1 / ((2π f0)² L)
  // Fisicamente, é L e C que FIXAM a frequência de ressonância do
  // circuito — f0 não muda com a distância do celular, só o quanto de
  // energia chega ao circuito (acoplamento) muda.
  // -----------------------------------------------------------------------
  const DEFAULT_L = 2.5e-6; // Indutor padrão (Henry) — exercício 5
  const DEFAULT_F = 13.56e6; // Frequência padrão NFC (Hertz) — exercício 5
  let L = DEFAULT_L;
  let f0 = DEFAULT_F;
  let C = 1 / (Math.pow(2 * Math.PI * f0, 2) * L); // Fórmula da frequência reorganizada

  // -- Formatação dos números em notação de engenharia (H, Hz, F) --
  const SI_PREFIXES = [
    { exp: 9, sym: "G" },
    { exp: 6, sym: "M" },
    { exp: 3, sym: "k" },
    { exp: 0, sym: "" },
    { exp: -3, sym: "m" },
    { exp: -6, sym: "µ" },
    { exp: -9, sym: "n" },
    { exp: -12, sym: "p" },
  ];
  function formatNum(n) {
    // Arredonda para até 2 casas decimais sem acrescentar zeros à direita
    // (13.56 continua "13,56"; 2.5 continua "2,5"; 5 continua "5").
    const rounded = Math.round(n * 100) / 100;
    return rounded.toString().replace(".", ",");
  }
  function formatSI(value, unit) {
    if (!isFinite(value) || value <= 0) return "—";
    for (const p of SI_PREFIXES) {
      const scaled = value / Math.pow(10, p.exp);
      if (scaled >= 1 && scaled < 1000) {
        return formatNum(scaled) + " " + p.sym + unit;
      }
    }
    const p = value >= 1 ? SI_PREFIXES[0] : SI_PREFIXES[SI_PREFIXES.length - 1];
    return formatNum(value / Math.pow(10, p.exp)) + " " + p.sym + unit;
  }

  // -- Atualiza todos os textos da página que dependem de L, f0 e C --
  function updateDerivedDisplays() {
    C = 1 / (Math.pow(2 * Math.PI * f0, 2) * L);
    const Ltxt = formatSI(L, "H");
    const Ftxt = formatSI(f0, "Hz");
    const Ctxt = formatSI(C, "F");
    calcC.textContent = Ctxt;
    if (svgLval) svgLval.textContent = Ltxt;
    if (svgCval) svgCval.textContent = "≈" + Ctxt;
    if (rowLval) rowLval.textContent = Ltxt;
    if (rowFval) rowFval.textContent = Ftxt;
    if (modalLval) modalLval.textContent = Ltxt;
    if (modalFval) modalFval.textContent = Ftxt;
    if (modalCval) modalCval.textContent = "≈ " + Ctxt;
    if (modalCapLabel)
      modalCapLabel.textContent = "C ≈ " + Ctxt + " (distribuída)";
    if (carrierLegend) carrierLegend.textContent = "Portadora fixa em " + Ftxt;
  }

  // -- Lê os campos de parâmetro, valida e aplica novos L/f0 --
  function applyParams() {
    const lMantissa = parseFloat(inputL.value);
    const fMantissa = parseFloat(inputF.value);
    const lUnit = parseFloat(unitL.value); // multiplicador da unidade escolhida (H..pH)
    const fUnit = parseFloat(unitF.value); // multiplicador da unidade escolhida (Hz..GHz)

    if (isFinite(lMantissa) && lMantissa > 0) {
      // Campo de indutância limitado até pH (10⁻¹²): o <select> de unidade
      // não oferece prefixos menores, então o valor mínimo possível aqui
      // já respeita esse limite por construção.
      L = lMantissa * lUnit;
    }
    if (isFinite(fMantissa) && fMantissa > 0) {
      f0 = fMantissa * fUnit;
    }
    updateDerivedDisplays();
  }

  [inputL, unitL, inputF, unitF].forEach((el) => {
    el.addEventListener("input", applyParams);
    el.addEventListener("change", applyParams);
  });

  resetParams.addEventListener("click", () => {
    inputL.value = "2.5";
    unitL.value = "1e-6";
    inputF.value = "13.56";
    unitF.value = "1e6";
    L = DEFAULT_L;
    f0 = DEFAULT_F;
    updateDerivedDisplays();
  });

  updateDerivedDisplays();

  // -----------------------------------------------------------------------
  // -- Constantes de controle do frontend (valores escolhidos para dar
  //    escala à animação, não são medições físicas reais) --
  // RANGEMM agora é ajustável pelo segundo slider ("alcance simulado").
  // -----------------------------------------------------------------------
  const MAXMM = 60,
    V0 = 3.3, // Tensão de referência ilustrativa (3,3 V)
    I0MA = 38; // Corrente de referência ilustrativa (38 mA)
  let RANGEMM = 30;
  let frac = 0;
  let dragging = false,
    dragMoved = false,
    startX = 0,
    startY = 0,
    startFrac = 0;
  let trackW = 0,
    phoneW = 0,
    cardLeft = 0,
    cardW = 0;

  // -- Define o layout e suas variáveis (feito de forma mais "automática") --
  function layout() {
    trackW = track.clientWidth; // Box do cartão e celular
    phoneW = phone.offsetWidth; // Box do telefone
    cardLeft = card.offsetLeft; // Box do cartão
    cardW = card.offsetWidth;
    const dpr = window.devicePixelRatio || 1;
    fieldCanvas.width = track.clientWidth * dpr;
    fieldCanvas.height = track.clientHeight * dpr;
    fieldCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }

  // -- Faz a animação funcionar baseado nos cálculos --
  function render() {
    const leftStart = cardLeft + cardW + 10;
    const leftEnd = trackW - phoneW - 6;
    const x = leftEnd - frac * (leftEnd - leftStart);
    phone.style.left = x + "px";

    // -- Cálculo da distância entre o celular e o cartão --
    const distMM = (1 - frac) * MAXMM;
    // k: acoplamento didático (0 a 1), decai linearmente até RANGEMM.
    // É uma aproximação visual, não uma lei física medida.
    const k = Math.max(0, 1 - distMM / RANGEMM);
    const k2 = k * k; // potência transferida por indução ~ k² (isso é física real)
    const on = k2 > 0.015; // energia suficiente para "acordar" o chip (limiar arbitrário da simulação)

    // -- Textos e estilos do frontend --
    statDist.textContent = distMM.toFixed(1) + " mm";
    statK.textContent = k2.toFixed(2);
    statV.textContent = (k2 * V0).toFixed(2) + " V"; // ilustrativo: mais perto → mais tensão
    statI.textContent = (k2 * I0MA).toFixed(1) + " mA"; // ilustrativo: mais perto → mais corrente
    statusEl.textContent = on
      ? turn === "to_card"
        ? "acoplado — celular enviando dados ao cartão"
        : "acoplado — cartão respondendo (modulação de carga)"
      : "fora do alcance simulado";
    statusEl.classList.toggle("on", on);
    phone.classList.toggle("glow", on);
    // A opacidade do laço indica a presença de corrente, não o sentido dela
    // (o sentido é tratado à parte, em updateCircuitFlow()).
    flowPath.style.opacity = on ? Math.min(1, k2 * 1.6) : 0;

    [field1, field2].forEach((f, i) => {
      const size = 40 + i * 34 + k2 * 30;
      f.style.width = size + "px";
      f.style.height = size + "px";
      f.style.left = cardLeft + cardW / 2 - size / 2 + "px";
      f.style.opacity = on ? (0.5 - i * 0.18) * Math.min(1, k2 * 1.4) : 0;
    });

    window.__k2 = k2;
    window.__on = on;
    window.__cardRightX = cardLeft + cardW;
    window.__phoneX = x;
    slider.value = Math.round(frac * 1000);
  }

  function clamp(v) {
    return Math.max(0, Math.min(1, v));
  }

  // -- Captura a interação do usuário de aproximar/afastar o celular --
  // Um pequeno deslocamento não conta como "arraste": se o ponteiro mal se
  // moveu, tratamos como clique e abrimos o modal do celular.
  phone.addEventListener("pointerdown", (e) => {
    dragging = true; // Marca que o usuário está mexendo no celular
    dragMoved = false;
    startX = e.clientX; // Posição inicial
    startY = e.clientY;
    startFrac = frac;
    phone.setPointerCapture(e.pointerId);
  });
  phone.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
    const span = Math.max(1, trackW - phoneW - 40);
    frac = clamp(startFrac - dx / span);
    render();
  });
  slider.addEventListener("input", (e) => {
    frac = clamp(Number(e.target.value) / 1000);
    render();
  });
  rangeSlider.addEventListener("input", (e) => {
    RANGEMM = Number(e.target.value);
    rangeVal.textContent = RANGEMM;
    rangeRow.textContent = "~" + RANGEMM + " mm (ajustável acima)";
    render();
  });
  function endDrag(e) {
    const wasDrag = dragMoved;
    dragging = false; // Para de mover o celular
    if (!wasDrag) openModal(phoneModalOverlay);
  }
  phone.addEventListener("pointerup", endDrag);
  phone.addEventListener("pointercancel", () => {
    dragging = false;
  });

  // Cartão não arrasta — clique sempre abre o modal.
  card.addEventListener("click", () => openModal(cardModalOverlay));

  window.addEventListener("resize", layout); // Volta para o layout inicial
  requestAnimationFrame(layout);

  // -----------------------------------------------------------------------
  // "Osciloscópio": duas curvas puramente ilustrativas, fora de escala.
  // 1) Portadora — frequência de desenho CONSTANTE (a frequência real é
  //    fixa por definição de L e C, nunca depende da distância).
  // 2) Envelope de energia acoplada no circuito LC — só a AMPLITUDE varia
  //    com k² (mais perto → mais energia recebida).
  // -----------------------------------------------------------------------
  const ctx = scope.getContext("2d");
  let t = 0;
  function drawScope() {
    const w = scope.width,
      h = scope.height,
      mid = h / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(127,141,160,.18)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, mid);
    ctx.lineTo(w, mid);
    ctx.stroke();

    const k2 = window.__k2 || 0;

    // Curva 1: portadora — amplitude pequena e fixa, sempre presente,
    // frequência de desenho fixa (não multiplicamos por k2).
    const carrierAmp = h * 0.12;
    ctx.strokeStyle = getCss("--muted");
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const phase = (x / w) * Math.PI * 16 + t * 3;
      const y = mid - Math.sin(phase) * carrierAmp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Curva 2: envelope de energia acoplada — só a amplitude depende de k2.
    const amp = k2 * (h / 2 - 20);
    ctx.strokeStyle = k2 > 0.015 ? getCss("--signal") : getCss("--signal-dim");
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const phase = (x / w) * Math.PI * 8 + t;
      const y = mid - Math.sin(phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Incremento de tempo FIXO — a frequência de desenho não acelera
    // conforme o celular se aproxima (isso seria fisicamente errado).
    t += 0.07;
  }

  // -- Função auxiliar --
  function getCss(name) {
    return (
      getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim() || "#49d8c4"
    );
  }

  // -----------------------------------------------------------------------
  // Corrente do circuito LC: direção alternada (CA)
  // Num circuito LC real, a corrente oscila para frente e para trás na
  // frequência de ressonância — ela carrega o capacitor num sentido, ele
  // descarrega invertendo o sentido da corrente, e assim por diante.
  // circuitPhase avança em velocidade FIXA (ilustrando que a frequência de
  // ressonância não depende da distância); só sua AMPLITUDE/velocidade de
  // desenho do laço é afetada por k2, para dar noção de "mais energia".
  // As duas setas (curArrowTop/curArrowBottom) sempre apontam uma contra a
  // outra (é um laço série) e GIRAM 180° juntas a cada troca de sentido —
  // é aí que a inversão fica visível perto do capacitor.
  // -----------------------------------------------------------------------
  let circuitPhase = 0;
  let flowPhase = 0;
  const CIRCUIT_SPEED = 0.045;

  function updateCircuitFlow() {
    const on = window.__on;
    const k2 = window.__k2 || 0;
    if (on) circuitPhase += CIRCUIT_SPEED;
    const dir = Math.sin(circuitPhase) >= 0 ? 1 : -1;
    const dashSpeed = on ? 1.4 + k2 * 1.6 : 0;
    flowPhase += dir * dashSpeed;
    flowPath.style.strokeDashoffset = flowPhase;

    const arrowOpacity = on ? Math.min(1, 0.4 + k2 * 1.2) : 0;
    if (curArrowTop && curArrowBottom) {
      curArrowTop.style.opacity = arrowOpacity;
      curArrowBottom.style.opacity = arrowOpacity;
      curArrowTop.setAttribute(
        "transform",
        `translate(140,30) rotate(${dir > 0 ? 0 : 180})`,
      );
      curArrowBottom.setAttribute(
        "transform",
        `translate(140,150) rotate(${dir > 0 ? 180 : 0})`,
      );
    }
  }

  // -----------------------------------------------------------------------
  // Comunicação NFC passiva, representada em dois sentidos alternados:
  //  - "to_card": o celular (ativo) envia comandos/dados modulando o
  //    próprio campo (ASK) — bits quadrados azuis viajando celular→cartão.
  //  - "to_phone": o cartão (passivo) responde por MODULAÇÃO DE CARGA — ele
  //    não gera campo próprio, só varia a carga vista pela antena do
  //    celular. Representamos isso com bits cor de cobre, cartão→celular.
  // As linhas tracejadas verdes continuam representando o campo
  // eletromagnético / transferência de ENERGIA, um fenômeno separado.
  // -----------------------------------------------------------------------
  let turn = "to_card",
    turnTimer = 1.1;
  const TURN_DURATION = { to_card: 1.1, to_phone: 0.9 };

  let fieldPhase = 0,
    bits = [],
    spawnTimer = 0;
  // -- Função para desenhar os campos e os bits 0/1 --
  function drawFieldAndBits() {
    const w = track.clientWidth,
      h = track.clientHeight;
    fieldCtx.clearRect(0, 0, w, h);
    const k2 = window.__k2 || 0,
      on = window.__on;
    const gapStart = window.__cardRightX || 0,
      gapEnd = window.__phoneX || 0;
    const midY = h / 2;
    fieldPhase += 1.1;

    // Campo eletromagnético (energia) — linhas tracejadas entre as duas
    // bobinas, mais fortes quanto maior k2.
    if (gapEnd > gapStart + 2 && k2 > 0.01) {
      const n = 4;
      for (let i = 0; i < n; i++) {
        const spread = 14 + i * 13;
        const bow = 8 + i * 8;
        const alpha = Math.min(0.5, k2 * 0.85) * (1 - i * 0.12);
        fieldCtx.lineWidth = 1.5;
        fieldCtx.setLineDash([5, 7]);
        fieldCtx.lineDashOffset = -fieldPhase;
        fieldCtx.strokeStyle = `rgba(73,216,196,${alpha})`;
        fieldCtx.beginPath();
        fieldCtx.moveTo(gapStart, midY - spread);
        fieldCtx.quadraticCurveTo(
          (gapStart + gapEnd) / 2,
          midY - spread - bow,
          gapEnd,
          midY - spread,
        );
        fieldCtx.stroke();
        fieldCtx.beginPath();
        fieldCtx.moveTo(gapStart, midY + spread);
        fieldCtx.quadraticCurveTo(
          (gapStart + gapEnd) / 2,
          midY + spread + bow,
          gapEnd,
          midY + spread,
        );
        fieldCtx.stroke();
      }
      fieldCtx.setLineDash([]);
    }

    // Alterna o "turno" da comunicação só quando há acoplamento (on).
    if (on && gapEnd > gapStart + 2) {
      turnTimer -= 1 / 60;
      if (turnTimer <= 0) {
        turn = turn === "to_card" ? "to_phone" : "to_card";
        turnTimer = TURN_DURATION[turn];
      }
      spawnTimer -= 1 / 60;
      if (spawnTimer <= 0) {
        bits.push({
          ch: Math.random() < 0.5 ? "0" : "1",
          t: 0,
          seed: Math.random() * 10,
          dir: turn, // "to_card" (celular→cartão, dados) ou "to_phone" (cartão→celular, modulação de carga)
        });
        spawnTimer = 0.22 - k2 * 0.1;
      }
    }

    fieldCtx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    fieldCtx.textAlign = "center";
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.t += (1 / 60) * (0.8 + k2 * 0.7);
      if (b.t >= 1) {
        bits.splice(i, 1);
        continue;
      }
      // to_card: nasce no celular (gapEnd) e viaja até o cartão (gapStart).
      // to_phone: nasce no cartão (gapStart) e viaja até o celular (gapEnd).
      const from = b.dir === "to_card" ? gapEnd : gapStart;
      const to = b.dir === "to_card" ? gapStart : gapEnd;
      const x = from + (to - from) * b.t;
      const y = midY + Math.sin(b.t * 6 + b.seed) * 5;
      const alpha = Math.sin(Math.min(1, b.t) * Math.PI);
      const color =
        b.dir === "to_card"
          ? `rgba(79,179,255,${alpha})` // dados celular → cartão (azul)
          : `rgba(224,151,90,${alpha})`; // resposta cartão → celular, modulação de carga (cobre)
      fieldCtx.fillStyle = color;
      fieldCtx.fillText(b.ch, x, y + 4);
    }
  }

  function loop() {
    drawScope();
    updateCircuitFlow();
    drawFieldAndBits();
    requestAnimationFrame(loop);
  }
  loop();

  // =========================================================================
  // MODAIS: estrutura interna do cartão e do celular
  // =========================================================================
  const cardModalOverlay = document.getElementById("cardModalOverlay");
  const phoneModalOverlay = document.getElementById("phoneModalOverlay");

  const cardInfo = {
    antenna: {
      title: "Antena em espiral (indutor L)",
      text: () =>
        `Uma bobina em espiral impressa dentro do cartão. É o componente que interage com o campo magnético gerado pelo celular: a variação desse campo induz uma tensão na bobina (Lei de Faraday), fornecendo energia ao chip. Nos parâmetros atuais, L = ${formatSI(L, "H")}.`,
    },
    capacitor: {
      title: "Capacitância de sintonia (C)",
      text: () =>
        `Junto com a antena, forma o circuito LC que ressoa em ${formatSI(f0, "Hz")}. C ≈ ${formatSI(C, "F")}, calculada a partir de f0 = 1/(2π√(LC)). Em muitos cartões reais essa capacitância não é um componente discreto: pode estar distribuída na geometria da antena ou integrada ao próprio chip.`,
    },
    chip: {
      title: "Chip NFC",
      text: "Processa comandos, armazena dados e controla a comunicação. Não tem bateria: é alimentado pela energia captada pela antena. Para responder ao celular, ele varia eletronicamente a carga que apresenta à antena (modulação de carga), em vez de gerar um campo próprio.",
    },
    connections: {
      title: "Conexões internas",
      text: "Trilhas que ligam as duas pontas da antena em espiral aos terminais do chip, fechando o circuito LC e permitindo que a energia e os sinais captados pela antena cheguem até o chip.",
    },
  };

  const phoneInfo = {
    battery: {
      title: "Fonte de alimentação (bateria)",
      text: "Diferente do cartão, o celular tem fonte própria de energia. É essa energia que permite ao celular gerar ativamente o campo eletromagnético de operação — por isso ele é chamado de leitor ativo, enquanto o cartão é passivo.",
    },
    processor: {
      title: "Processador",
      text: "Interpreta os dados recebidos do cartão (via modulação de carga) e decide quais comandos enviar em seguida, além de executar a lógica do aplicativo (ex.: Wallet) que usa a comunicação NFC.",
    },
    controller: {
      title: "Circuito controlador NFC",
      text: () =>
        `Gera o sinal de ${formatSI(f0, "Hz")}, aplica a modulação ASK para enviar dados ao cartão e demodula as pequenas variações de carga refletidas pelo cartão para recuperar a resposta dele.`,
    },
    matching: {
      title: "Circuito de sintonia e casamento de impedância",
      text: "Ajusta a antena do celular para operar eficientemente na frequência escolhida e maximiza a transferência de energia/sinal entre o controlador e a antena, de forma análoga ao papel do capacitor de sintonia no cartão.",
    },
    phoneAntenna: {
      title: "Antena NFC do celular",
      text: () =>
        `Gera o campo eletromagnético alternado de ${formatSI(f0, "Hz")} que alimenta o cartão a distância, e também é usada para captar as variações de carga que o cartão produz ao responder.`,
    },
  };

  function setupDiagram(svgId, titleEl, textEl, infoDict) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const groups = svg.querySelectorAll(".comp");
    groups.forEach((g) => {
      const key = g.getAttribute("data-comp");
      const select = () => {
        groups.forEach((o) => o.classList.remove("selected"));
        g.classList.add("selected");
        const info = infoDict[key];
        if (info) {
          titleEl.textContent = info.title;
          textEl.textContent =
            typeof info.text === "function" ? info.text() : info.text;
        }
      };
      g.addEventListener("click", select);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          select();
        }
      });
    });
  }

  setupDiagram(
    "cardDiagram",
    document.getElementById("cardCompTitle"),
    document.getElementById("cardCompText"),
    cardInfo,
  );
  setupDiagram(
    "phoneDiagram",
    document.getElementById("phoneCompTitle"),
    document.getElementById("phoneCompText"),
    phoneInfo,
  );

  let lastFocused = null;
  function openModal(overlay) {
    if (!overlay) return;
    lastFocused = document.activeElement;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    const closeBtn = overlay.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }
  function closeModal(overlay) {
    if (!overlay) return;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }
  function closeAllModals() {
    [cardModalOverlay, phoneModalOverlay].forEach((o) => closeModal(o));
  }

  [cardModalOverlay, phoneModalOverlay].forEach((overlay) => {
    if (!overlay) return;
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal(overlay);
    });
    const closeBtn = overlay.querySelector(".modal-close");
    if (closeBtn) closeBtn.addEventListener("click", () => closeModal(overlay));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
  });
})();
