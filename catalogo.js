
import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const grid = document.getElementById("catalogGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const sortFilter = document.getElementById("sortFilter");
const count = document.getElementById("productCount");
const emptyState = document.getElementById("emptyState");

let products = [];
let categories = [];

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function imageOf(product) {
  return product.imagemUrl ||
    product.imagens?.principal?.url ||
    product.imagens?.principal ||
    product.imagens?.[0]?.url ||
    "";
}

function priceOf(product) {
  const normal = Number(product.preco || 0);
  const promotional = Number(product.precoPromocional || 0);

  return promotional > 0 && promotional < normal
    ? promotional
    : normal;
}

function money(value) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function categoryName(id) {
  return categories.find(item => item.id === id)?.nome || "";
}

function renderProducts() {
  const search = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const sort = sortFilter.value;

  let filtered = products.filter(product => {
    const name = (product.nome || "").toLowerCase();
    const description = (
      product.descricaoCurta ||
      product.resumo ||
      ""
    ).toLowerCase();

    const matchesSearch =
      name.includes(search) || description.includes(search);

    const matchesCategory =
      !category || product.categoriaId === category;

    return matchesSearch && matchesCategory;
  });

  if (sort === "menor-preco") {
    filtered.sort((a, b) => priceOf(a) - priceOf(b));
  }

  if (sort === "maior-preco") {
    filtered.sort((a, b) => priceOf(b) - priceOf(a));
  }

  if (sort === "nome") {
    filtered.sort((a, b) =>
      (a.nome || "").localeCompare(b.nome || "", "pt-BR")
    );
  }

  if (sort === "recentes") {
    filtered.sort((a, b) => {
      const dateA = a.criadoEm?.toMillis?.() || 0;
      const dateB = b.criadoEm?.toMillis?.() || 0;
      return dateB - dateA;
    });
  }

  count.textContent = `${filtered.length} produto(s)`;

  grid.replaceChildren();
  emptyState.hidden = filtered.length > 0;

  const fragment = document.createDocumentFragment();

  filtered.forEach(product => {
    const card = document.createElement("article");
    card.className = "catalog-card";

    const link = document.createElement("a");
    link.href = `produto.html?id=${encodeURIComponent(product.id)}`;

    const image = document.createElement("img");
    image.className = "catalog-card-image";
    image.src = imageOf(product) || "images/produto-placeholder.png";
    image.alt = product.nome || "Produto Lumina";
    image.loading = "lazy";

    image.addEventListener("error", () => {
      image.src = "images/produto-placeholder.png";
    }, { once: true });

    link.appendChild(image);

    const info = document.createElement("div");
    info.className = "catalog-card-info";

    const categoryLabel = document.createElement("span");
    categoryLabel.className = "catalog-card-category";
    categoryLabel.textContent = categoryName(product.categoriaId);

    const name = document.createElement("h3");
    name.textContent = product.nome || "Produto";

    const description = document.createElement("p");
    description.textContent =
      product.descricaoCurta || product.resumo || "";

    const price = document.createElement("strong");
    price.className = "catalog-card-price";

    const normal = Number(product.preco || 0);
    const current = priceOf(product);

    if (current < normal) {
      const oldPrice = document.createElement("del");
      oldPrice.textContent = money(normal);
      price.appendChild(oldPrice);
    }

    price.appendChild(document.createTextNode(money(current)));

    const details = document.createElement("a");
    details.href = `produto.html?id=${encodeURIComponent(product.id)}`;
    details.textContent = "Conhecer produto";

    info.append(categoryLabel, name, description, price, details);
    card.append(link, info);

    fragment.appendChild(card);
  });

  grid.appendChild(fragment);

  const active = [];
  if (search) active.push(`Busca: ${search}`);
  if (category) active.push(`Categoria: ${categoryName(category)}`);

  document.getElementById("activeFilters").textContent =
    active.join(" · ");
}

async function loadCatalog() {
  try {
    const [productSnapshot, categorySnapshot] = await Promise.all([
      getDocs(collection(db, "produtos")),
      getDocs(collection(db, "categorias"))
    ]);

    products = productSnapshot.docs
      .map(item => ({
        id: item.id,
        ...item.data()
      }))
      .filter(product =>
        product.ativo === true &&
        priceOf(product) > 0
      );

    categories = categorySnapshot.docs
      .map(item => ({
        id: item.id,
        ...item.data()
      }))
      .filter(category => category.ativo === true);

    categories.sort((a, b) =>
      Number(a.ordem || 0) - Number(b.ordem || 0)
    );

    categoryFilter.innerHTML =
      '<option value="">Todas as categorias</option>';

    categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = category.nome;
      categoryFilter.appendChild(option);
    });

    const params = new URLSearchParams(location.search);
    const selectedCategory = params.get("categoria");

    if (selectedCategory &&
        categories.some(item => item.id === selectedCategory)) {
      categoryFilter.value = selectedCategory;
    }

    renderProducts();

  } catch (error) {
    console.error("Erro ao carregar catálogo:", error);
    count.textContent = "Erro ao carregar";
    grid.textContent =
      "Não foi possível carregar os produtos. Tente novamente.";
  }
}

searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);
sortFilter.addEventListener("change", renderProducts);

document.getElementById("clearFilters").addEventListener("click", () => {
  searchInput.value = "";
  categoryFilter.value = "";
  sortFilter.value = "recentes";
  renderProducts();
});

document.getElementById("currentYear").textContent =
  new Date().getFullYear();

loadCatalog();
