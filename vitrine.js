
import { db } from "./firebase.js";

import {
  collection,
  doc,
  getDoc,
  getDocs
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const featuredGrid = document.getElementById("featuredGrid");
const featuredSection = document.getElementById("featuredSection");

function money(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function productImage(product) {
  return product.imagemUrl ||
    product.imagens?.[0]?.url ||
    "";
}

function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "featured-card";

  const image = document.createElement("img");
  image.className = "featured-image";
  image.src = productImage(product) || "images/produto-placeholder.png";
  image.alt = product.nome || "Produto Lumina";
  image.loading = "lazy";

  const info = document.createElement("div");
  info.className = "featured-info";

  const name = document.createElement("h3");
  name.textContent = product.nome || "Produto";

  const description = document.createElement("p");
  description.textContent = product.resumo ||
    product.descricaoCurta ||
    product.descricao ||
    "";

  const price = document.createElement("strong");
  price.className = "featured-price";
  price.textContent = money(product.preco);

  const link = document.createElement("a");
  link.className = "featured-link";
  link.href = `produto.html?id=${encodeURIComponent(product.id)}`;
  link.textContent = "Ver produto";

  image.addEventListener("error", () => {
    image.src = "images/produto-placeholder.png";
  }, { once: true });

  info.append(name, description, price, link);
  card.append(image, info);

  return card;
}

export async function loadFeaturedProducts() {
  if (!featuredGrid) return;

  featuredGrid.replaceChildren();

  try {
    const featuredSnapshot = await getDoc(
      doc(db, "vitrine", "home")
    );

    if (!featuredSnapshot.exists()) {
      featuredGrid.textContent =
        "Nossa seleção especial estará disponível em breve.";
      return;
    }

    const ids = featuredSnapshot.data().produtoIds || [];

    if (!Array.isArray(ids) || ids.length !== 9) {
      featuredGrid.textContent =
        "Nossa seleção especial estará disponível em breve.";
      return;
    }

    const uniqueIds = [...new Set(ids)];

    if (uniqueIds.length !== 9) {
      featuredGrid.textContent =
        "Nossa seleção especial estará disponível em breve.";
      return;
    }

    const snapshots = await Promise.all(
      uniqueIds.map(id =>
        getDoc(doc(db, "produtos", id))
      )
    );

    const orderedProducts = snapshots
      .map((snapshot, index) => {
        if (!snapshot.exists()) return null;

        return {
          id: snapshot.id,
          ...snapshot.data(),
          ordemVitrine: index
        };
      })
      .filter(product =>
        product &&
        product.ativo === true
      )
      .sort((a, b) => a.ordemVitrine - b.ordemVitrine);

    if (!orderedProducts.length) {
      featuredGrid.textContent =
        "Novidades estão chegando!";
      return;
    }

    const fragment = document.createDocumentFragment();

    orderedProducts.forEach(product => {
      fragment.appendChild(createProductCard(product));
    });

    featuredGrid.appendChild(fragment);

  } catch (error) {
    console.error("Erro ao carregar a vitrine:", error);
    featuredGrid.textContent =
      "Não foi possível carregar os produtos. Tente novamente mais tarde.";
  }
}

loadFeaturedProducts();
