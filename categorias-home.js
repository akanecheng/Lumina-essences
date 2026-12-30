import { db } from "./firebase.js";

import {
  collection,
  getDocs,
  query,
  where,
  orderBy
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const container = document.getElementById("categoriesGrid");
const menuCategories = document.getElementById("menuCategories");

export async function loadHomeCategories() {
  if (!container && !menuCategories) return;

  try {
    const categoriesQuery = query(
      collection(db, "categorias"),
      where("ativo", "==", true),
      orderBy("ordem", "asc")
    );

    const snapshot = await getDocs(categoriesQuery);

    if (container) {
      container.replaceChildren();
    }

    if (menuCategories) {
      menuCategories.replaceChildren();
    }

    snapshot.forEach(item => {
      const category = item.data();

      const categoryName = category.nome || "Categoria";

      const categoryUrl =
        `produtos.html?categoria=${encodeURIComponent(item.id)}`;

      // CATEGORIA DA VITRINE
      if (container) {
        const link = document.createElement("a");
        link.className = "category-item";
        link.href = categoryUrl;

        const image = document.createElement("img");
        image.src = category.imagemUrl ||
          "images/categoria-placeholder.png";

        image.alt = categoryName;
        image.loading = "lazy";

        image.addEventListener("error", () => {
          image.src = "images/categoria-placeholder.png";
        }, { once: true });

        const name = document.createElement("span");
        name.textContent = categoryName;

        link.append(image, name);
        container.appendChild(link);
      }

      // CATEGORIA DO MENU
      if (menuCategories) {
        const menuLink = document.createElement("a");

        menuLink.className = "menu-category-link";
        menuLink.href = categoryUrl;
        menuLink.textContent = categoryName;

        menuCategories.appendChild(menuLink);
      }
    });

    if (!snapshot.size) {
      if (container) {
        container.textContent = "Novidades em breve.";
      }

      if (menuCategories) {
        menuCategories.textContent = "Nenhuma categoria disponível.";
      }
    }

  } catch (error) {
    console.error("Erro ao carregar categorias:", error);

    if (container) {
      container.textContent =
        "Não foi possível carregar as categorias.";
    }

    if (menuCategories) {
      menuCategories.textContent =
        "Não foi possível carregar as categorias.";
    }
  }
}

loadHomeCategories();