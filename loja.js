import { firebaseConfig } from './firebase-config.js';
const $ = s => document.querySelector(s);
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const preco = p => p.precoPromocional > 0 ? p.precoPromocional : p.preco;
let produtos = [], carregado = false, sacola = {};
try { sacola = JSON.parse(localStorage.getItem('sacola')) || {}; } catch {}

function card(p) {
  return `<article class="card"><a href="#produto/${esc(p.id)}"><img src="${esc(p.imagens?.[0])}" alt="${esc(p.nome)}" loading="lazy"><h3>${esc(p.nome)}</h3></a>
  <p>${p.precoPromocional > 0 ? `<s>${brl(p.preco)}</s> ` : ''}${brl(preco(p))}</p><p>${p.estoque > 0 ? 'Em estoque' : 'Esgotado'}</p>
  <button class="btn" data-add="${esc(p.id)}" ${p.estoque > 0 ? '' : 'disabled'}>Adicionar à sacola</button></article>`;
}
function catalogo() {
  const q = $('#busca').value.toLowerCase(), c = $('#cat').value, max = +$('#max').value || Infinity, o = $('#ordem').value;
  const l = produtos.filter(p => p.nome.toLowerCase().includes(q) && (!c || p.categoria === c) && preco(p) <= max)
    .sort((a, b) => o === 'menor' ? preco(a) - preco(b) : o === 'maior' ? preco(b) - preco(a) : o === 'nome' ? a.nome.localeCompare(b.nome) : (b.criadoEm?.seconds || 0) - (a.criadoEm?.seconds || 0));
  $('#grade').innerHTML = l.map(card).join('');
  $('#status').textContent = l.length ? '' : produtos.length ? 'Nenhum produto com esses filtros. Tente ampliar a busca.' : 'Os produtos serão publicados em breve.';
}
function rota() {
  const id = location.hash.startsWith('#produto/') ? location.hash.slice(9) : null;
  for (const s of ['#home', '#produtos', '#sobre']) $(s).hidden = !!id;
  const d = $('#detalhe'); d.hidden = !id;
  if (!id) return;
  const p = produtos.find(x => x.id === id);
  if (!p) { d.innerHTML = `<p>${carregado ? 'Produto não encontrado.' : 'Carregando…'} <a href="#produtos">Ver produtos</a></p>`; return; }
  const rel = produtos.filter(x => x.categoria === p.categoria && x.id !== id).slice(0, 4);
  d.innerHTML = `<div class="produto"><div><img id="foto" class="foto" src="${esc(p.imagens?.[0])}" alt="${esc(p.nome)}">
  <div class="thumbs">${(p.imagens || []).map(u => `<img src="${esc(u)}" alt="Ver esta foto" tabindex="0">`).join('')}</div></div>
  <div><h2>${esc(p.nome)}</h2><p>${esc(p.descricao)}</p><p>${esc(p.informacoes)}</p><h3>${brl(preco(p))}</h3><p>${p.estoque > 0 ? p.estoque + ' disponíveis' : 'Esgotado'}</p>
  <input id="n" type="number" min="1" max="${p.estoque}" value="1" aria-label="Quantidade"> <button class="btn" data-add="${esc(p.id)}" ${p.estoque > 0 ? '' : 'disabled'}>Adicionar à sacola</button></div></div>
  ${rel.length ? `<h2>Você também pode gostar</h2><div class="grade">${rel.map(card).join('')}</div>` : ''}`;
  scrollTo(0, 0);
}
function verSacola() {
  let total = 0, n = 0, html = '';
  for (const [id, q] of Object.entries(sacola)) {
    const p = produtos.find(x => x.id === id);
    if (!p) continue;
    total += preco(p) * q; n += q;
    html += `<div class="item"><span>${esc(p.nome)}</span><input type="number" min="0" max="${p.estoque}" value="${q}" data-q="${esc(id)}" aria-label="Quantidade de ${esc(p.nome)}"><button class="btn" data-del="${esc(id)}">Remover</button></div>`;
  }
  $('#itens').innerHTML = html || '<p>Sua sacola está vazia.</p>';
  $('#subtotal').textContent = 'Subtotal: ' + brl(total); $('#qtd').textContent = n;
}
function definir(id, q) {
  const p = produtos.find(x => x.id === id);
  q = Math.min(Math.floor(q) || 0, p?.estoque || 0);
  if (q > 0) sacola[id] = q; else delete sacola[id];
  try { localStorage.setItem('sacola', JSON.stringify(sacola)); } catch {}
  verSacola();
}
document.addEventListener('click', e => {
  const { add, del } = e.target.dataset;
  if (add) { definir(add, (sacola[add] || 0) + (+(!$('#detalhe').hidden && $('#n')?.value) || 1)); $('#sacola').showModal(); }
  if (del) definir(del, 0);
  if (e.target.matches('.thumbs img')) $('#foto').src = e.target.src;
  if (e.target.id === 'abrir') $('#sacola').showModal();
});
document.addEventListener('change', e => { if (e.target.dataset.q) definir(e.target.dataset.q, +e.target.value); });
$('#filtros').addEventListener('input', catalogo);
addEventListener('hashchange', rota);
rota(); verSacola();

try {
  if (!firebaseConfig.projectId) {
    $('#status').textContent = 'Prévia do layout: os itens abaixo são exemplos, não estão à venda.';
    $('#grade').innerHTML = ['Lavanda', 'Aveia', 'Rosas', 'Ervas'].map((n, i) => `<article class="card"><img src="img/ex${i}.jpg" alt=""><h3>Sabonete de ${n}</h3><p>Exemplo</p><button class="btn" disabled>Adicionar ao carrinho</button></article>`).join('');
  } else {
  const v = 'https://www.gstatic.com/firebasejs/10.12.5/';
  const { initializeApp } = await import(v + 'firebase-app.js');
  const { getFirestore, collection, query, where, getDocs } = await import(v + 'firebase-firestore.js');
  const snap = await getDocs(query(collection(getFirestore(initializeApp(firebaseConfig)), 'produtos'), where('ativo', '==', true)));
  produtos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  carregado = true;
  for (const c of new Set(produtos.map(p => p.categoria).filter(Boolean))) $('#cat').add(new Option(c, c));
  catalogo(); rota(); verSacola();
  }
} catch (err) {
  console.error(err); carregado = true; rota();
  $('#status').textContent = 'Não foi possível carregar os produtos. Tente novamente mais tarde.';
}

$('#lupa').addEventListener('click', () => { location.hash = 'produtos'; $('#busca').focus(); });
