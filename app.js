
import {
  db,
  firebaseConfigurado,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy
} from "./firebase.js";


// =====================================
// CARRINHO
// =====================================

function atualizarContadorCarrinho() {
  try {
    const carrinho = JSON.parse(
      localStorage.getItem("luminaCarrinho") || "[]"
    );

    const quantidade = carrinho.reduce(
      (total, item) => total + Number(item.quantidade || 0),
      0
    );

    document.getElementById("cartCount").textContent = quantidade;
  } catch {
    document.getElementById("cartCount").textContent = "0";
  }
}

atualizarContadorCarrinho();

// =====================================
// ANO AUTOMÁTICO
// =====================================

document.getElementById("currentYear").textContent =
  new Date().getFullYear();

// =====================================
// UTILITÁRIOS
// =====================================

function formatarPreco(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function criarImagem(url, alt, classe) {
  const img = document.createElement("img");
  img.src = url || "";
  img.alt = alt || "";
  img.className = classe;
  img.loading = "lazy";

  img.addEventListener("error", () => {
    img.style.visibility = "hidden";
  });

  return img;
}

function mostrarMensagem(elemento, mensagem) {
  elemento.replaceChildren();

  const texto = document.createElement("p");
  texto.className = "empty-message";
  texto.textContent = mensagem;

  elemento.appendChild(texto);
}

// =====================================
// CATEGORIAS
// =====================================

async function carregarCategorias() {
  const grid = document.getElementById("categoryGrid");

  if (!db) {
    mostrarMensagem(grid, "As categorias aparecerão aqui.");
    return;
  }

  try {
    const q = query(
      collection(db, "categorias"),
      where("ativo", "==", true),
      orderBy("ordem", "asc")
    );

    const resultado = await getDocs(q);

    grid.replaceChildren();

    if (resultado.empty) {
      mostrarMensagem(grid, "Nenhuma categoria cadastrada.");
      return;
    }

    resultado.forEach(documento => {
      const categoria = documento.data();

      const link = document.createElement("a");
      link.className = "category-card";
      link.href = `produtos.html?categoria=${encodeURIComponent(documento.id)}`;

      const imagem = criarImagem(
        categoria.imagem,
        categoria.nome,
        ""
      );

      const titulo = document.createElement("h3");
      titulo.textContent = categoria.nome || "Categoria";

      link.append(imagem, titulo);
      grid.appendChild(link);
    });

  } catch (erro) {
    console.error("Erro ao carregar categorias:", erro);
    mostrarMensagem(grid, "Não foi possível carregar as categorias.");
  }
}

// =====================================
// PRODUTOS EM DESTAQUE
// =====================================

async function carregarDestaques() {
  const grid = document.getElementById("featuredGrid");

  if (!db) {
    mostrarMensagem(grid, "Os produtos em destaque aparecerão aqui.");
    return;
  }

  try {
    const destaqueRef = doc(db, "vitrine", "destaques");
    const destaqueSnap = await getDoc(destaqueRef);

    if (!destaqueSnap.exists()) {
      mostrarMensagem(grid, "Nenhum destaque foi configurado.");
      return;
    }

    const ids = destaqueSnap.data().produtoIds || [];

    if (ids.length === 0) {
      mostrarMensagem(grid, "Nenhum produto em destaque.");
      return;
    }

    const produtos = await Promise.all(
      ids.slice(0, 9).map(async id => {
        const produtoRef = doc(db, "produtos", id);
        const produtoSnap = await getDoc(produtoRef);

        if (!produtoSnap.exists()) return null;

        return {
          id: produtoSnap.id,
          ...produtoSnap.data()
        };
      })
    );

    grid.replaceChildren();

    const ativos = produtos.filter(
      produto => produto && produto.ativo === true
    );

    if (!ativos.length) {
      mostrarMensagem(grid, "Nenhum produto disponível.");
      return;
    }

    ativos.forEach(produto => {
      grid.appendChild(criarCardProduto(produto));
    });

  } catch (erro) {
    console.error("Erro ao carregar destaques:", erro);
    mostrarMensagem(grid, "Não foi possível carregar os destaques.");
  }
}

// =====================================
// CARD DE PRODUTO
// =====================================

function criarCardProduto(produto) {
  const card = document.createElement("article");
  card.className = "product-card";

  const linkImagem = document.createElement("a");
  linkImagem.href = `produto.html?id=${encodeURIComponent(produto.id)}`;

  const imagemUrl =
    produto.imagens?.principal ||
    produto.imagemPrincipal ||
    "";

  const imagem = criarImagem(
    imagemUrl,
    produto.nome,
    "product-image"
  );

  linkImagem.appendChild(imagem);

  const info = document.createElement("div");
  info.className = "product-info";

  const categoria = document.createElement("span");
  categoria.className = "product-category";
  categoria.textContent = produto.categoriaNome || "Lumina";

  const nome = document.createElement("h3");
  nome.textContent = produto.nome || "Produto";

  const descricao = document.createElement("p");
  descricao.className = "product-description";
  descricao.textContent = produto.descricaoCurta || "";

  const preco = document.createElement("div");
  preco.className = "product-price";

  if (produto.precoPromocional != null) {
    const antigo = document.createElement("span");
    antigo.className = "old-price";
    antigo.textContent = formatarPreco(produto.preco);
    preco.appendChild(antigo);
    preco.append(formatarPreco(produto.precoPromocional));
  } else {
    preco.textContent = formatarPreco(produto.preco);
  }

  const link = document.createElement("a");
  link.className = "product-link";
  link.href = `produto.html?id=${encodeURIComponent(produto.id)}`;
  link.textContent = "CONHECER PRODUTO";

  info.append(categoria, nome, descricao, preco, link);
  card.append(linkImagem, info);

  return card;
}

// =====================================
// CONFIGURAÇÕES DA LOJA
// =====================================

async function carregarConfiguracoes() {
  if (!db) return;

  try {
    const ref = doc(db, "configuracoes", "loja");
    const snap = await getDoc(ref);

    if (!snap.exists()) return;

    const dados = snap.data();

    if (dados.logo) {
      const logo = document.getElementById("logo");
      logo.innerHTML = "";

      const imagem = criarImagem(
        dados.logo,
        "Lumina Essences",
        "logo-image"
      );

      logo.appendChild(imagem);
    }

    if (dados.banner) {
      document.getElementById("heroImage").style.backgroundImage =
        `linear-gradient(90deg, rgba(35,20,12,.85), rgba(35,20,12,.12)), url("${dados.banner}")`;
    }

    if (dados.bannerTitulo) {
      document.getElementById("heroTitle").textContent =
        dados.bannerTitulo;
    }

    if (dados.bannerSubtitulo) {
      document.getElementById("heroSubtitle").textContent =
        dados.bannerSubtitulo;
    }

    if (dados.bannerDescricao) {
      document.getElementById("heroDescription").textContent =
        dados.bannerDescricao;
    }

    if (dados.instagram) {
      const link = document.getElementById("instagramLink");
      link.href = dados.instagram;
    }

    if (dados.whatsapp) {
      const numero = String(dados.whatsapp).replace(/\D/g, "");
      const link = document.getElementById("whatsappLink");
      link.href = `https://wa.me/${numero}`;
    }

    if (dados.email) {
      const link = document.getElementById("emailLink");
      link.href = `mailto:${dados.email}`;
      link.textContent = dados.email;
    }

    if (dados.descricaoFooter) {
      document.getElementById("footerDescription").textContent =
        dados.descricaoFooter;
    }

  } catch (erro) {
    console.error("Erro nas configurações:", erro);
  }
}

// =====================================
// APRESENTAÇÃO DA LUMINA
// =====================================

async function carregarSobre() {
  if (!db) return;

  try {
    const ref = doc(db, "paginas", "sobre");
    const snap = await getDoc(ref);

    if (!snap.exists()) return;

    const dados = snap.data();

    if (dados.texto) {
      document.getElementById("aboutText").textContent =
        dados.texto;
    }

    if (dados.imagem) {
      const imagem = document.getElementById("aboutImage");
      imagem.style.backgroundImage = `url("${dados.imagem}")`;

      const placeholder = imagem.querySelector(".about-placeholder");
      if (placeholder) placeholder.remove();
    }

  } catch (erro) {
    console.error("Erro ao carregar apresentação:", erro);
  }
}

// =====================================
// INICIALIZAÇÃO
// =====================================

async function iniciarLoja() {
  await Promise.all([
    carregarConfiguracoes(),
    carregarSobre(),
    carregarCategorias(),
    carregarDestaques()
  ]);
}

iniciarLoja();
