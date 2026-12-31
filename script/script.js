const firebaseConfig = {
    apiKey: "AIzaSyB-tiKS-EUwiMaiHF0cH8p8fIVsQy4eSzw",
    authDomain: "app-contas-88fd3.firebaseapp.com",
    projectId: "app-contas-88fd3",
    storageBucket: "app-contas-88fd3.firebasestorage.app",
    messagingSenderId: "939142410016",
    appId: "1:939142410016:web:3d2beeb98fa8f849df7145"
};
firebase.initializeApp(firebaseConfig);
const doc = firebase.firestore().collection("dados").doc("usuario");

// id|nome|sigla|cor|cor do texto (padrão branco)
const BANCOS = `nubank|Nubank|Nu|#820ad1
itau|Itaú|It|#ec7000
bradesco|Bradesco|Br|#cc092f
santander|Santander|Sa|#d80000
bb|Banco do Brasil|BB|#fae128|#003d7a
caixa|Caixa|CX|#0a64a8
inter|Inter|In|#ff7a00
c6|C6 Bank|C6|#242424
btg|BTG Pactual|BTG|#0b2859
safra|Safra|Sf|#1c2c5b
picpay|PicPay|PP|#11a95c
mercadopago|Mercado Pago|MP|#00a8e8
pagbank|PagBank|PB|#1f8a3b
neon|Neon|Ne|#00d3e0|#06303a
next|Next|Nx|#00e05a|#06301a
original|Original|Or|#00873e
pan|Banco Pan|Pan|#0075c9
bmg|BMG|BMG|#f36f21
bv|Banco BV|BV|#2238a8
sicoob|Sicoob|Sc|#00363d
sicredi|Sicredi|Si|#3a8d1e
banrisul|Banrisul|Bn|#0067b1
brb|BRB|BRB|#1553a5
bnb|Banco do Nordeste|BNB|#a6193c
basa|Banco da Amazônia|BA|#007a4d
banestes|Banestes|Bt|#004b93
banpara|Banpará|Bp|#c8102e
banese|Banese|Be|#00753a
xp|XP|XP|#111111
digio|Digio|Dg|#0a2a66
sofisa|Sofisa|So|#00806e
daycoval|Daycoval|Dy|#00467f
mercantil|Mercantil|Mc|#004a98
agibank|Agibank|Ag|#0068d6
crefisa|Crefisa|Cf|#00579d
porto|Porto Bank|Po|#0057d9
carrefour|Carrefour|Cr|#1e4ea1
midway|Midway (Riachuelo)|Mw|#222222
realize|Realize (Renner)|Rz|#b5121b
stone|Stone|St|#00873f
cora|Cora|Co|#e8285c
infinitepay|InfinitePay|IP|#151515
asaas|Asaas|As|#0030b9
recargapay|RecargaPay|RP|#0b6fb8
nomad|Nomad|Nd|#e6c200|#1a1a1a
wise|Wise|Wi|#9fe870|#163300
unicred|Unicred|Un|#00694e
cresol|Cresol|Cs|#e56a10
ailos|Ailos|Ai|#005ca8
citi|Citi|Ci|#056dae
99pay|99Pay|99|#ffdd00|#1a1a1a
shopee|Shopee|🛍️|#ee4d2d
faculdade|Faculdade|🎓|#5b3fb8
outro|Outro banco|?|#6b7089`.split("\n").map(l => { const [id, nome, sigla, cor, txt = "#fff"] = l.split("|"); return { id, nome, sigla, cor, txt }; });

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const soma = l => l.reduce((t, c) => t + Math.round(c.valor * 100), 0) / 100;
const semAcento = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const chave = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const somaMes = (ref, n) => { const [a, m] = ref.split("-").map(Number); return chave(new Date(a, m - 1 + n, 1)); };
const nomeMes = ref => { const [a, m] = ref.split("-").map(Number); const t = new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "long" }); return `${t[0].toUpperCase()}${t.slice(1)} ${a}`; };
// Regra: o que é lançado neste mês é pago no próximo
const proximo = () => somaMes(chave(new Date()), 1);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function banco(c) {
    const t = semAcento(c.banco || c.cartao || "");
    return BANCOS.find(b => b.id === c.banco)
        || BANCOS.find(b => new RegExp(`\\b${semAcento(b.nome)}\\b`).test(t) || new RegExp(`\\b${b.id}\\b`).test(t))
        || BANCOS[BANCOS.length - 1];
}
const icone = b => `<i class="ico" style="background:${b.cor};color:${b.txt}">${b.sigla}</i>`;
function agrupar(lista) {
    const g = new Map();
    lista.forEach(c => { const b = banco(c); if (!g.has(b)) g.set(b, []); g.get(b).push(c); });
    return [...g].sort((a, b) => soma(b[1]) - soma(a[1]));
}

let contas = [], historico = [], saldos = {}, sel = proximo(), pronto = false;

doc.onSnapshot({ includeMetadataChanges: true }, snap => {
    // Sem resposta do servidor não grava nada, para não apagar o que já existe
    if (!snap.exists && snap.metadata.fromCache) return;
    const d = snap.data() || {};
    contas = d.contas || [];
    historico = d.historico || [];
    saldos = d.saldos || {};
    pronto = true;
    let antigas = false;
    contas.forEach(c => { if (!c.id) { c.id = novoId(); antigas = true; } if (!c.ref) { c.ref = proximo(); antigas = true; } });
    if (antigas && !snap.metadata.fromCache) salvar();
    renderizar();
}, () => toast("Erro ao carregar os dados"));

function salvar() {
    renderizar();
    doc.set({ contas, historico, saldos }, { mergeFields: ["contas", "historico", "saldos"] })
        .catch(() => toast("Erro ao salvar"));
}

function renderizar() {
    const doMes = contas.filter(c => c.ref === sel);
    const total = soma(doMes), pago = soma(doMes.filter(c => c.paga));
    const atrasado = contas.map(c => c.ref).filter(r => r < proximo()).sort()[0];
    const grupos = agrupar(doMes);

    $("resumo").innerHTML = `
      <div class="mes"><button data-acao="mes" data-v="-1" aria-label="Mês anterior">‹</button>
        <div><h2>Pagar em ${nomeMes(sel)}</h2><small>Contas feitas em ${nomeMes(somaMes(sel, -1))}</small></div>
        <button data-acao="mes" data-v="1" aria-label="Próximo mês">›</button></div>
      <div class="total">${brl(total)}</div>
      <div class="barra">${grupos.map(([b, l]) => `<span title="${b.nome}" style="flex:${soma(l)};background:${b.cor}"></span>`).join("")}</div>
      <div class="linha"><span>Pago ${brl(pago)}</span><span>Falta ${brl(soma(doMes.filter(c => !c.paga)))}</span></div>
      <div class="linha">
        ${atrasado && atrasado !== sel ? `<button class="btn" data-acao="ir" data-v="${atrasado}">${nomeMes(atrasado)} ainda está aberto</button>` : "<span></span>"}
        ${doMes.length ? `<button class="btn" data-acao="fechar">Fechar ${nomeMes(sel)}</button>` : ""}</div>`;

    $("lista").innerHTML = grupos.map(([b, l]) => {
        const saldo = saldos[sel]?.[b.id];
        const resto = saldo === undefined ? null : (Math.round(saldo * 100) - Math.round(soma(l.filter(c => !c.paga)) * 100)) / 100;
        return `<article class="card"><div class="cab">${icone(b)}<h3>${b.nome}</h3><b>${brl(soma(l))}</b></div>
          ${l.map(c => `<div class="item ${c.paga ? "paga" : ""}">
            <input type="checkbox" data-pagar="${c.id}" ${c.paga ? "checked" : ""} aria-label="Paga">
            <span>${esc(c.nome)}</span><b>${brl(c.valor)}</b>
            <button class="mini" data-acao="editar" data-v="${c.id}">Editar</button></div>`).join("")}
          <div class="calc"><label for="s-${b.id}">Tenho neste banco (R$)</label>
            <input id="s-${b.id}" data-saldo="${b.id}" type="number" step="0.01" inputmode="decimal" value="${saldo ?? ""}">
            ${resto === null ? "" : `<output class="${resto < 0 ? "mau" : "bom"}">${resto < 0 ? "Falta" : "Sobra"} ${brl(Math.abs(resto))}</output>`}</div></article>`;
    }).join("") || `<p class="vazio">Nenhuma conta para ${nomeMes(sel)}. Toque em “Nova conta” para começar.</p>`;

    $("telaHist").innerHTML = (historico.map((h, i) => `
      <details class="card" data-i="${i}"><summary><span>${esc(h.mes)}</span><span>${brl(h.total)}</span></summary>
        ${agrupar(h.contas).map(([b, l]) => `<div class="item">${icone(b)}<span><strong>${b.nome}</strong></span><b>${brl(soma(l))}</b></div>
          ${l.map(c => `<div class="item"><span>${esc(c.nome)}</span><b>${brl(c.valor)}</b></div>`).join("")}`).join("")}
        <div class="linha"><button class="btn" data-acao="reabrir" data-v="${i}">Reabrir mês</button>
          <button class="btn mau" data-acao="apagarMes" data-v="${i}">Excluir</button></div></details>`).join("")
        || `<p class="vazio">Os meses que você fechar aparecem aqui.</p>`)
        + `<p class="vazio"><button class="btn" data-acao="backup">Baixar cópia dos dados</button></p>`;
}

let edit = null, escolhido = null;
function abrirForm(c) {
    edit = c || null;
    escolhido = c ? banco(c).id : escolhido;
    const meses = [...new Set([-2, -1, 0, 1, 2].map(n => somaMes(proximo(), n)).concat(c ? c.ref : sel))].sort();
    const antes = c && banco(c).id === "outro" && c.cartao !== "Outro banco" ? c.cartao : "";
    $("dlg").innerHTML = `<h2>${c ? "Editar conta" : "Nova conta"}</h2>
      <label for="busca">Banco</label>${antes ? `<small>Cadastrada antes como “${esc(antes)}”</small>` : ""}
      <input id="busca" placeholder="Buscar banco">
      <div class="bancos">${BANCOS.map(b => `<button class="banco ${b.id === escolhido ? "sel" : ""}" data-acao="banco" data-v="${b.id}">${icone(b)}${b.nome}</button>`).join("")}</div>
      <label for="fNome">Descrição</label><input id="fNome" value="${esc(c?.nome || "")}" placeholder="ex: mercado, internet">
      <label for="fValor">Valor (R$)</label><input id="fValor" type="number" step="0.01" inputmode="decimal" value="${c?.valor ?? ""}">
      <label for="fRef">Mês do pagamento</label><select id="fRef">${meses.map(r => `<option value="${r}" ${r === (c ? c.ref : sel) ? "selected" : ""}>${nomeMes(r)}</option>`).join("")}</select>
      <div class="linha"><button class="btn" data-acao="cancelar">Cancelar</button>
        ${c ? `<button class="btn mau" data-acao="excluir">Excluir</button>` : ""}
        <button class="btn primario" data-acao="gravar">Salvar conta</button></div>`;
    $("dlg").showModal();
}

const acoes = {
    aba(v) {
        $("telaContas").hidden = $("nova").hidden = v !== "contas";
        $("telaHist").hidden = v !== "hist";
        $("abaContas").classList.toggle("ativa", v === "contas");
        $("abaHist").classList.toggle("ativa", v === "hist");
        scrollTo(0, 0);
    },
    mes(v) { sel = somaMes(sel, +v); renderizar(); },
    ir(v) { sel = v; renderizar(); },
    nova() { sel = sel < proximo() ? proximo() : sel; renderizar(); abrirForm(); },
    editar(v) { abrirForm(contas.find(c => c.id === v)); },
    cancelar() { $("dlg").close(); },
    banco(v) {
        escolhido = v;
        document.querySelectorAll(".banco").forEach(el => el.classList.toggle("sel", el.dataset.v === v));
    },
    gravar() {
        const nome = $("fNome").value.trim(), valor = Math.round(parseFloat($("fValor").value) * 100) / 100;
        const b = BANCOS.find(x => x.id === escolhido);
        if (!b) return alert("Escolha o banco.");
        if (!nome || !(valor > 0)) return alert("Preencha a descrição e um valor maior que zero.");
        const antigo = edit && b.id === "outro" && banco(edit).id === "outro" ? edit.cartao : b.nome;
        const nova = { id: edit?.id || novoId(), banco: b.id, cartao: antigo, nome, valor, ref: $("fRef").value, paga: !!edit?.paga };
        const i = contas.findIndex(c => c.id === nova.id);
        if (i < 0) contas.push(nova); else contas[i] = nova;
        sel = nova.ref;
        $("dlg").close(); salvar(); toast("Conta salva");
    },
    excluir() {
        if (!confirm("Excluir esta conta?")) return;
        contas = contas.filter(c => c.id !== edit.id);
        $("dlg").close(); salvar();
    },
    fechar() {
        const doMes = contas.filter(c => c.ref === sel);
        if (!confirm(`Fechar o pagamento de ${nomeMes(sel)}? As contas vão para o histórico.`)) return;
        historico.unshift({ mes: nomeMes(sel), ref: sel, total: soma(doMes), contas: doMes });
        contas = contas.filter(c => c.ref !== sel);
        sel = somaMes(sel, 1); salvar(); toast("Mês fechado");
    },
    reabrir(v) {
        const h = historico[v];
        if (!confirm(`Reabrir ${h.mes}?`)) return;
        const ref = h.ref || proximo();
        contas.push(...h.contas.map(c => ({ ...c, id: c.id || novoId(), ref })));
        historico.splice(v, 1);
        sel = ref; salvar(); acoes.aba("contas");
    },
    apagarMes(v) {
        if (!confirm("Excluir este mês do histórico?")) return;
        historico.splice(v, 1); salvar();
    },
    backup() {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify({ contas, historico, saldos }, null, 2)], { type: "application/json" }));
        a.download = "controlefacil-copia.json"; a.click();
    }
};

document.addEventListener("click", e => {
    const el = e.target.closest("[data-acao]");
    if (!el) return;
    if (!pronto && el.dataset.acao !== "aba") return toast("Aguarde, carregando seus dados");
    acoes[el.dataset.acao](el.dataset.v);
});
document.addEventListener("change", e => {
    const { pagar, saldo } = e.target.dataset;
    if (pagar) { const c = contas.find(x => x.id === pagar); c.paga = e.target.checked; salvar(); }
    if (saldo) {
        saldos[sel] = saldos[sel] || {};
        if (e.target.value === "") delete saldos[sel][saldo]; else saldos[sel][saldo] = +e.target.value;
        salvar();
    }
});
document.addEventListener("input", e => {
    if (e.target.id !== "busca") return;
    const t = semAcento(e.target.value);
    document.querySelectorAll(".banco").forEach(el => el.hidden = !semAcento(el.textContent).includes(t));
});

let timer;
function toast(msg) {
    $("toast").textContent = msg;
    $("toast").className = "on";
    clearTimeout(timer);
    timer = setTimeout(() => $("toast").className = "", 2500);
}
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");