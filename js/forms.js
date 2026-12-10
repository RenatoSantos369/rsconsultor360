/* Formulários do site (Club#500, Comprar, Vender) · Ergon, 06/12/2026 · revisto a 10/12/2026
 * Só o contacto. Valida, grava na folha LEADS_SITE (Apps Script) e abre o WhatsApp com a mensagem
 * preenchida no mesmo clique. A qualificação (tipologia, valor, zona…) passa a ser feita na conversa. */
(function () {
  'use strict';
  var WA = '351929026341';
  var LEADS_URL = 'https://script.google.com/macros/s/AKfycbwkFBFkYS5zqI6KCFFzDef8eHF9Sm-Q-KraoWvbDeUNXSBYO2WiGcmWM9H7ixK1wB32/exec';
  var CHAVE = 'c500-rs-2026';

  var form = document.getElementById('form');
  if (!form) return;
  var page = document.body.getAttribute('data-page');
  var ok = document.getElementById('ok');
  var errBox = document.getElementById('err');

  // origem: ?utm_source=… / ?origem=… / site de onde veio
  var origin = 'direto';
  try {
    var q = new URLSearchParams(location.search);
    var r = document.referrer ? new URL(document.referrer).hostname : '';
    if (r === location.hostname) r = '';
    origin = q.get('utm_source') || q.get('origem') || sessionStorage.getItem('c500_origem') || r || 'direto';
    sessionStorage.setItem('c500_origem', origin);
  } catch (e) {}

  function field(n) { return form.elements[n]; }
  function val(n) { var el = field(n); return el ? String(el.value || '').trim() : ''; }
  function phone(s) {
    var d = String(s || '').replace(/[^\d+]/g, '').replace(/^(\+|00)351/, '');
    return /^[29]\d{8}$/.test(d) ? d : '';
  }
  function email(s) { s = String(s || '').trim(); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? s : ''; }
  function ref(p) {
    var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
    return p + '-' + String(d.getFullYear()).slice(2) + z(d.getMonth() + 1) + z(d.getDate()) + '-' +
      Math.random().toString(36).slice(2, 5).toUpperCase();
  }

  // ---------- erros junto ao campo ----------
  function errEl(el) {
    var id = 'erro-' + el.name, p = document.getElementById(id);
    if (!p) {
      p = document.createElement('p'); p.id = id; p.className = 'ferr'; p.hidden = true;
      var lab = el.closest('label');
      (lab || el).insertAdjacentElement('afterend', p);
      var d = (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
      if (d.indexOf(id) < 0) d.push(id);
      el.setAttribute('aria-describedby', d.join(' '));
    }
    return p;
  }
  function clearErr(el) {
    if (!el || !el.name) return;
    el.removeAttribute('aria-invalid');
    var p = document.getElementById('erro-' + el.name); if (p) { p.hidden = true; p.textContent = ''; }
  }
  function clearAll() {
    Array.prototype.forEach.call(form.elements, clearErr);
    if (errBox) { errBox.hidden = true; errBox.textContent = ''; }
  }
  function showErr(name, msg) {
    var el = field(name);
    if (!el) { if (errBox) { errBox.textContent = msg; errBox.hidden = false; } return; }
    var p = errEl(el); p.textContent = msg; p.hidden = false;
    el.setAttribute('aria-invalid', 'true');
    el.focus();
    try { el.scrollIntoView({ block: 'center' }); } catch (e) {}
  }
  form.addEventListener('input', function (e) { clearErr(e.target); });
  form.addEventListener('change', function (e) { clearErr(e.target); });

  // ---------- regras de cada página ----------
  // devolve { err: [campo, mensagem] } ou { id, msg (WhatsApp), data (folha) }
  var PAGES = {
    club500: function () {
      var name = val('refName'), tel = phone(val('refPhone')), fr = val('friendName'), frt = phone(val('friendPhone'));
      var cons = field('consent') && field('consent').checked;
      var err = !name ? ['refName', 'Indica o teu nome.']
        : !tel ? ['refPhone', 'Indica o teu telemóvel (9 dígitos).']
        : !fr ? ['friendName', 'Indica o nome do teu amigo.']
        : !frt ? ['friendPhone', 'Indica o telemóvel do teu amigo (9 dígitos).']
        : !cons ? ['consent', 'Confirma que o teu amigo autorizou a partilha do contacto.'] : null;
      if (err) return { err: err };
      return { id: ref('C500'),
        msg: 'Olá Renato, quero recomendar uma pessoa para o Club#500. Eu: ' + name + ' (' + tel + ') · Recomendo: ' + fr + ' (' + frt + ')',
        data: { tipo: 'C500', nome: name, telemovel: tel, intencao: '', zona: '', quando: '',
          amigoNome: fr, amigoContacto: frt } };
    },
    comprar: function () { return contacto('CMP', 'Olá Renato, quero marcar a sessão gratuita para comprar casa.'); },
    vender: function () { return contacto('VND', 'Olá Renato, quero a avaliação gratuita da minha casa.'); }
  };
  function contacto(tipo, abertura) {
    var name = val('nome'), tel = phone(val('telemovel')), mail = email(val('email'));
    var cons = field('consent') && field('consent').checked;
    var err = !name ? ['nome', 'Indique o seu nome.']
      : !tel ? ['telemovel', 'Indique um telemóvel válido (9 dígitos).']
      : !val('email') ? ['email', 'Indique o seu e-mail.']
      : !mail ? ['email', 'O e-mail não parece válido.']
      : !cons ? ['consent', 'Confirme que aceita ser contactado.'] : null;
    if (err) return { err: err };
    return { id: ref(tipo),
      msg: abertura + ' Nome: ' + name + ' · Telemóvel: ' + tel + ' · Email: ' + mail,
      // a folha mantém as colunas antigas (intenção, zona, quando, detalhes): ficam vazias
      data: { tipo: tipo, nome: name, telemovel: tel, email: mail, intencao: '', zona: '', quando: '', detalhes: '' } };
  }

  // ---------- registo da lead ----------
  // keepalive: o pedido continua mesmo que o WhatsApp abra por cima da página.
  // O resultado lido do Apps Script fica em form.dataset.registo (ok / erro / …) para os testes.
  function record(data) {
    if (!LEADS_URL || LEADS_URL.indexOf('__') === 0) { form.dataset.registo = 'sem-url'; return; }
    data.chave = CHAVE; data.origem = origin; data.consentimento = true;
    var body = JSON.stringify(data);
    form.dataset.registo = 'a-enviar';
    if (window.fetch) {
      try {
        fetch(LEADS_URL, { method: 'POST', keepalive: true, redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body })
          .then(function (res) { return res.json(); })
          .then(function (j) { form.dataset.registo = (j && j.resultado) || 'sem-resposta'; })
          .catch(function () { form.dataset.registo = 'enviado-sem-confirmacao'; });
        return;
      } catch (e) {}
    }
    try {
      var sent = navigator.sendBeacon && navigator.sendBeacon(LEADS_URL, new Blob([body], { type: 'text/plain;charset=utf-8' }));
      form.dataset.registo = sent ? 'enviado-beacon' : 'falhou';
    } catch (e) { form.dataset.registo = 'falhou'; }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearAll();
    if (val('website')) { form.hidden = true; ok.style.display = 'flex'; return; }   // robô
    var r = PAGES[page]();
    if (r.err) { showErr(r.err[0], r.err[1]); return; }
    r.data.ref = r.id;
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(r.msg);
    // 1.º abrir o WhatsApp, ainda dentro do clique (senão o navegador bloqueia a janela)
    var w = null;
    try { w = window.open(url, '_blank'); if (w) w.opener = null; } catch (e2) {}
    // 2.º registar (keepalive)
    record(r.data);
    // 3.º ecrã final
    document.getElementById('okWa').href = url;
    form.hidden = true;
    ok.style.display = 'flex';
    var t = document.getElementById('okTitle');
    if (t) { try { t.focus({ preventScroll: true }); } catch (e3) { t.focus(); } }
    ok.scrollIntoView({ block: 'center' });
    // se a janela foi bloqueada, o botão do ecrã final abre a mesma mensagem
  });

  var again = document.getElementById('again');
  if (again) again.addEventListener('click', function () {
    form.reset(); clearAll();
    ok.style.display = 'none'; form.hidden = false;
    var f = form.querySelector('input:not([tabindex="-1"])'); if (f) f.focus();
  });
})();
