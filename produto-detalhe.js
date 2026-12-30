
import { db } from "./firebase.js";

import {
  doc,
  getDoc,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const params = new URLSearchParams(location.search);
const productId = params.get("id");

const loading = document.getElementById("productLoading");
const detail = document.getElementById("productDetail");
const notFound = document.getElementById("notFound");

let currentProduct = null;
let quantity = 1;

function money(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function getImages(product) {
  const images = [];

  const principal =
    product.imagens?.principal?.url ||
    product.imagens?.principal ||
    product.imagemUrl ||
    "";

  if (principal) images.push(principal);

  const gallery = product.imagens?.galeria ||
    (Array.isArray(product.imagens) ? product.imagens : []);

  if (Array.isArray(gallery)) {
    gallery.forEach(item => {
      const url = typeof item === "string" ? item : item?.url;
      if (url && !images.includes(url)) images.push(url);
    });
  }

  return images;
}

function priceOf(product) {
  const normal = Number(product.preco || 0);
  const promo = Number(product.precoPromocional || 0);

  return promo > 0 && promo < normal ? promo : normal;
}

async function getCategoryName(id) {
  if (!id) return "";

  try {
    const snapshot = await getDoc(doc(db, "categorias", id));
    return snapshot.exists() ? snapshot.data().nome : "";
  } catch {
    return "";
  }
}

function showNotFound() {
  loading.hidden = true;
  detail.hidden = true;
  notFound.hidden = false;
}

function renderGallery(images, name) {
  const mainImage = document.getElementById("mainImage");
  const gallery = document.getElementById("thumbnailGallery");

  gallery.replaceChildren();

  if (!images.length) {
    images = ["images/produto-placeholder.png"];
  }

  mainImage.src = images[0];
  mainImage.alt = name;

  mainImage.onerror = () => {
    mainImage.src = "images/produto-placeholder.png";
  };

  images.forEach((url, index) => {
    const thumbnail = document.createElement("img");

    thumbnail.src = url;
    thumbnail.alt = `${name} - imagem ${index + 1}`;

    if (index === 0) thumbnail.classList.add("active");

    thumbnail.addEventListener("click", () => {
      mainImage.src = url;

      gallery.querySelectorAll("img").forEach(item => {
        item.classList.remove("active");
      });

      thumbnail.classList.add("active");
    });

    gallery.appendChild(thumbnail);
  });
}

function renderSpecifications(specifications) {
  const section = document.getElementById("specificationsSection");
  const grid = document.getElementById("specificationsGrid");

  grid.replaceChildren();

  if (!specifications || typeof specifications !== "object") {
    section.hidden = true;
    return;
  }

  const entries = Object.entries(specifications)
    .filter(([key, value]) =>
      value !== null &&
      value !== undefined &&
      String(value).trim() !== ""
    );

  if (!entries.length) {
    section.hidden = true;
    return;
  }

  entries.forEach(([key, value]) => {
    const item = document.createElement("div");
    item.className = "specification-item";

    const label = document.createElement("span");
    label.textContent = key
      .replace(/([A-Z])/g, " $1")
      .replace(/_/g, " ");

    const content = document.createElement("strong");
    content.textContent = Array.isArray(value)
      ? value.join(", ")
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);

    item.append(label, content);
    grid.appendChild(item);
  });

  section.hidden = false;
}

function renderProduct(product, categoryName) {
  currentProduct = product;

  const images = getImages(product);
  const normalPrice = Number(product.preco || 0);
  const currentPrice = priceOf(product);

  document.title = `${product.nome} | Lumina Essences`;

  document.getElementById("breadcrumbName").textContent =
    product.nome || "Produto";

  document.getElementById("detailName").textContent =
    product.nome || "Produto";

  document.getElementById("detailCategory").textContent =
    categoryName;

  document.getElementById("detailShortDescription").textContent =
    product.descricaoCurta || product.resumo || "";

  document.getElementById("detailDescription").textContent =
    product.descricao || "Informações em breve.";

  document.getElementById("detailPrice").textContent =
    money(currentPrice);

  const oldPrice = document.getElementById("oldPrice");
  const badge = document.getElementById("discountBadge");

  if (currentPrice < normalPrice) {
    oldPrice.textContent = money(normalPrice);
    oldPrice.hidden = false;

    const discount = Math.round(
      (1 - currentPrice / normalPrice) * 100
    );

    badge.textContent = `${discount}% OFF`;
    badge.hidden = false;
  } else {
    oldPrice.hidden = true;
    badge.hidden = true;
  }

  const stock = Number(product.estoque || 0);
  const stockStatus = document.getElementById("stockStatus");
  const addButton = document.getElementById("addToCart");

  if (stock > 0) {
    stockStatus.textContent = "Disponível para compra";
    stockStatus.classList.remove("unavailable");
    addButton.disabled = false;
  } else {
    stockStatus.textContent = "Produto indisponível no momento";
    stockStatus.classList.add("unavailable");
    addButton.disabled = true;
  }

  renderGallery(images, product.nome);
  renderSpecifications(product.especificacoes);

  loading.hidden = true;
  notFound.hidden = true;
  detail.hidden = false;
}

async function loadProduct() {
  if (!productId) {
    showNotFound();
    return;
  }

  try {
    const snapshot = await getDoc(
      doc(db, "produtos", productId)
    );

    if (!snapshot.exists()) {
      showNotFound();
      return;
    }

    const product = {
      id: snapshot.id,
      ...snapshot.data()
    };

    if (product.ativo !== true) {
      showNotFound();
      return;
    }

    const categoryName = await getCategoryName(
      product.categoriaId
    );

    renderProduct(product, categoryName);

  } catch (error) {
    console.error("Erro ao abrir produto:", error);
    showNotFound();
  }
}

// QUANTIDADE

const quantityInput = document.getElementById("quantity");

function updateQuantity(value) {
  const max = Math.min(
    99,
    Number(currentProduct?.estoque || 0)
  );

  quantity = Math.max(1, Math.min(max, Number(value) || 1));
  quantityInput.value = quantity;
}

document.getElementById("decreaseQuantity").addEventListener("click", () => {
  updateQuantity(quantity - 1);
});

document.getElementById("increaseQuantity").addEventListener("click", () => {
  updateQuantity(quantity + 1);
});

quantityInput.addEventListener("change", () => {
  updateQuantity(quantityInput.value);
});

// CARRINHO LOCAL TEMPORÁRIO

document.getElementById("addToCart").addEventListener("click", () => {
  if (!currentProduct) return;

  const stock = Number(currentProduct.estoque || 0);

  updateQuantity(quantity);

  if (quantity > stock || stock <= 0) {
    return;
  }

  try {
    const cart = JSON.parse(
      localStorage.getItem("lumina_cart") || "[]"
    );

    const existing = cart.find(item =>
      item.productId === currentProduct.id
    );

    if (existing) {
      if (existing.quantidade + quantity > stock) {
        document.getElementById("cartMessage").textContent =
          "Quantidade superior ao estoque disponível.";
        return;
      }

      existing.quantidade += quantity;
    } else {
      cart.push({
        productId: currentProduct.id,
        quantidade: quantity
      });
    }

    localStorage.setItem("lumina_cart", JSON.stringify(cart));

    document.getElementById("cartMessage").textContent =
      "Produto adicionado ao carrinho!";

  } catch (error) {
    console.error("Erro no carrinho:", error);

    document.getElementById("cartMessage").textContent =
      "Não foi possível adicionar o produto.";
  }
});

document.getElementById("currentYear").textContent =
  new Date().getFullYear();

loadProduct();
