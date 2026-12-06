/* Club#500 · formulários (Club#500, Comprar, Vender) · Ergon, 06/12/2026
 * Valida, grava na folha LEADS_SITE (Apps Script) e abre o WhatsApp com a mensagem preenchida. */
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
  var sel = {};

  // origem: ?utm_source=… / ?origem=… / site de onde veio
  var origin = 'direto';
  try {
    var q = new URLSearchParams(location.search);
    var r = document.referrer ? new URL(document.referrer).hostname : '';
    if (r === location.hostname) r = '';
    origin = q.get('utm_source') || q.get('origem') || sessionStorage.getItem('c500_origem') || r || 'direto';
    sessionStorage.setItem('c500_origem', origin);
  } catch (e) {}

  // botões de escolha (pills)
  form.querySelectorAll('.pill[data-intent], .pill[data-group]').forEach(function (b) {
    b.addEventListener('click', function () {
      var g = b.getAttribute('data-group') || 'intent';
      var v = b.getAttribute('data-val') || b.getAttribute('data-intent');
      sel[g] = v;
      form.querySelectorAll('.pill').forEach(function (o) {
        if ((o.getAttribute('data-group') || (o.hasAttribute('data-intent') ? 'intent' : '')) === g)
          o.setAttribute('aria-pressed', o === b ? 'true' : 'false');
      });
      hideErr();
    });
  });
  form.addEventListener('input', hideErr);

  function val(n) { var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; }
  function dash(s) { return s || '—'; }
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
  function showErr(m) { errBox.textContent = m; errBox.hidden = false; errBox.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function hideErr() { if (errBox) errBox.hidden = true; }
  function consent() { return !!(form.elements.consent && form.elements.consent.checked); }

  var PAGES = {
    club500: function () {
      var name = val('refName'), tel = phone(val('refPhone')), fr = val('friendName');
      var frc = phone(val('friendPhone')) || email(val('friendPhone'));
      var err = !name ? 'Indica o teu nome.'
        : !tel ? 'Indica o teu telemóvel (9 dígitos).'
        : !fr ? 'Indica o nome do teu amigo.'
        : !frc ? 'Indica um telemóvel (9 dígitos) ou um e-mail válido do teu amigo.'
        : !sel.intent ? 'Escolhe se o teu amigo quer comprar, vender ou os dois.'
        : !val('zone') ? 'Indica a zona.'
        : !consent() ? 'Confirma que o teu amigo autorizou a partilha do contacto.' : '';
      if (err) return { err: err };
      var id = ref('C500');
      return { id: id, name: name, lines: [
        'Club#500 · Nova recomendação ' + id, 'De: ' + name + ' (' + tel + ')',
        'Recomendo: ' + fr + ' (' + frc + ')', 'Quer: ' + sel.intent, 'Zona: ' + val('zone'),
        'Quando: ' + dash(val('when')), 'Autorização do amigo: confirmada', 'Origem: ' + origin
      ], data: { tipo: 'C500', nome: name, telemovel: tel, intencao: sel.intent, zona: val('zone'),
        quando: val('when'), amigoNome: fr, amigoContacto: frc } };
    },
    comprar: function () {
      var name = val('nome'), tel = phone(val('telemovel')), mail = val('email');
      var err = !name ? 'Indique o seu nome.'
        : !tel ? 'Indique um telemóvel válido (9 dígitos).'
        : (mail && !email(mail)) ? 'O e-mail não parece válido.'
        : !consent() ? 'Confirme que aceita ser contactado.' : '';
      if (err) return { err: err };
      var id = ref('CMP');
      return { id: id, name: name, lines: [
        'Sessão de Coaching · Novo pedido ' + id, 'Nome: ' + name, 'Telemóvel: ' + tel,
        'E-mail: ' + dash(mail), 'Procura: ' + dash(val('tipologia')), 'Orçamento: ' + dash(val('valor')),
        'Zonas: ' + dash(val('zona')), 'Crédito: ' + dash(sel.credito), 'Quando: ' + dash(sel.prazo), 'Origem: ' + origin
      ], data: { tipo: 'CMP', nome: name, telemovel: tel, email: mail, intencao: 'Procura: ' + dash(val('tipologia')),
        zona: val('zona'), quando: sel.prazo || '',
        detalhes: 'Orçamento: ' + dash(val('valor')) + ' · Crédito: ' + dash(sel.credito) } };
    },
    vender: function () {
      var name = val('nome'), tel = phone(val('telemovel')), mail = val('email');
      var err = !val('zona') ? 'Indique a localização do imóvel.'
        : !name ? 'Indique o seu nome.'
        : !tel ? 'Indique um telemóvel válido (9 dígitos).'
        : (mail && !email(mail)) ? 'O e-mail não parece válido.'
        : !consent() ? 'Confirme que aceita ser contactado.' : '';
      if (err) return { err: err };
      var id = ref('VND');
      return { id: id, name: name, lines: [
        'Avaliação de imóvel · Novo pedido ' + id, 'Imóvel: ' + dash(sel.imovel) + ' · ' + dash(val('tipologia')),
        'Área: ' + dash(val('area')), 'Localização: ' + val('zona'), 'Quando: ' + dash(sel.prazo),
        'Nome: ' + name, 'Telemóvel: ' + tel, 'E-mail: ' + dash(mail), 'Origem: ' + origin
      ], data: { tipo: 'VND', nome: name, telemovel: tel, email: mail,
        intencao: dash(sel.imovel) + ' · ' + dash(val('tipologia')), zona: val('zona'),
        quando: sel.prazo || '', detalhes: 'Área: ' + dash(val('area')) } };
    }
  };

  function record(data) {
    if (!LEADS_URL || LEADS_URL.indexOf('__') === 0) return;
    data.chave = CHAVE; data.origem = origin; data.consentimento = true;
    try {
      fetch(LEADS_URL, { method: 'POST', mode: 'no-cors', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
        .catch(function () {});
    } catch (e) {}
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (val('website')) { form.hidden = true; ok.style.display = 'flex'; return; }   // robô
    var r = PAGES[page]();
    if (r.err) { showErr(r.err); return; }
    r.data.ref = r.id;
    record(r.data);
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(r.lines.join('\n'));
    document.getElementById('okName').textContent = r.name.split(' ')[0];
    var okId = document.getElementById('okId'); if (okId) okId.textContent = r.id;
    document.getElementById('okWa').href = url;
    form.hidden = true;
    ok.style.display = 'flex';
    ok.scrollIntoView({ block: 'center', behavior: 'smooth' });
    try { window.open(url, '_blank', 'noopener'); } catch (e2) {}
  });

  var again = document.getElementById('again');
  if (again) again.addEventListener('click', function () {
    form.reset(); sel = {};
    form.querySelectorAll('.pill').forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
    ok.style.display = 'none'; form.hidden = false;
  });
})();
