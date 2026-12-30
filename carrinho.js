
import { db } from "./firebase.js";
import {
  collection,
  getDocs,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const CART_KEY = "lumina_cart";

const cartItems = document.getElementById("cartItems");
const subtotalElement = document.getElementById("subtotal");
const totalElement = document.getElementById("total");
const itemsLabel = document.getElementById("itemsLabel");
const cartCount = document.getElementById("cartCount");
const currentYear = document.getElementById("currentYear");

let productsInCart = [];

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");

    if (!Array.isArray(saved)) return [];

    return saved
      .filter(item => item && item.productId)
      .map(item => ({
        productId: String(item.productId),
        quantidade: Math.max(1, Number(item.quantidade) || 1)
      }));
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(
    productsInCart.map(item => ({
      productId: item.productId,
      quantidade: item.quantidade
    }))
  ));

  updateHeaderCount();
}

function money(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getProductImage(product) {
  const images = product.imagens;

  if (images && !Array.isArray(images)) {
    const principal = images.principal;

    if (typeof principal === "string" && principal) {
      return principal;
    }

    if (principal && typeof principal === "object" && principal.url) {
      return principal.url;
    }
  }

  if (Array.isArray(images) && images.length) {
    const first = images[0];

    if (typeof first === "string") return first;
    if (first && first.url) return first.url;
  }

  if (images?.galeria?.length) {
    const first = images.galeria[0];

    if (typeof first === "string") return first;
    if (first?.url) return first.url;
  }

  return product.imagemUrl || "";
}

function getPrice(product) {
  const promotional = Number(product.precoPromocional);
  const regular = Number(product.preco);

  if (promotional > 0 && regular > 0 && promotional < regular) {
    return promotional;
  }

  return regular > 0 ? regular : 0;
}

function updateHeaderCount() {
  const quantity = productsInCart.reduce(
    (sum, item) => sum + item.quantidade,
    0
  );

  if (cartCount) {
    cartCount.textContent = quantity;
    cartCount.style.display = quantity ? "grid" : "none";
  }
}

function renderEmpty() {
  cartItems.innerHTML = `
    <div class="cart-empty">
      <h3>Seu carrinho está vazio</h3>
      <p>Que tal descobrir algo especial para sua rotina de cuidado?</p>
      <a href="produtos.html">Explorar produtos</a>
    </div>
  `;

  updateTotals();
}

function updateTotals() {
  const quantity = productsInCart.reduce(
    (sum, item) => sum + item.quantidade,
    0
  );

  const subtotal = productsInCart.reduce(
    (sum, item) => sum + item.price * item.quantidade,
    0
  );

  subtotalElement.textContent = money(subtotal);
  totalElement.textContent = money(subtotal);
  itemsLabel.textContent = `${quantity} ${quantity === 1 ? "item" : "itens"}`;

  updateHeaderCount();
}

function renderCart() {
  if (!productsInCart.length) {
    renderEmpty();
    return;
  }

  cartItems.innerHTML = productsInCart.map(item => {
    const image = item.image || "";
    const imageHTML = image
      ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(item.nome)}" loading="lazy">`
      : "";

    return `
      <article class="cart-item" data-id="${escapeHTML(item.productId)}">
        <div class="cart-item-image">
          ${imageHTML}
        </div>

        <div class="cart-item-info">
          <h3>${escapeHTML(item.nome)}</h3>
          <p>${escapeHTML(item.descricaoCurta || item.categoria || "Produto Lumina Essences")}</p>

          <div class="cart-item-price">${money(item.price)} cada</div>

          <div class="cart-item-actions">
            <div class="quantity-control">
              <button type="button" data-action="decrease" aria-label="Diminuir quantidade">−</button>
              <span>${item.quantidade}</span>
              <button
                type="button"
                data-action="increase"
                aria-label="Aumentar quantidade"
                ${item.quantidade >= item.stock ? "disabled" : ""}
              >+</button>
            </div>

            <button type="button" class="remove-item" data-action="remove">
              Remover
            </button>
          </div>
        </div>

        <div class="cart-item-total">
          ${money(item.price * item.quantidade)}
        </div>
      </article>
    `;
  }).join("");

  updateTotals();
}

async function loadCart() {
  productsInCart = readCart();
  updateHeaderCount();

  if (!productsInCart.length) {
    renderEmpty();
    return;
  }

  try {
    const validItems = [];

    for (const savedItem of productsInCart) {
      const productRef = doc(db, "produtos", savedItem.productId);
      const snapshot = await getDoc(productRef);

      if (!snapshot.exists()) continue;

      const product = snapshot.data();

      if (product.ativo !== true) continue;

      const price = getPrice(product);
      const stock = Math.max(0, Number(product.estoque) || 0);

      if (price <= 0 || stock <= 0) continue;

      validItems.push({
        productId: savedItem.productId,
        nome: product.nome || "Produto sem nome",
        descricaoCurta: product.descricaoCurta || "",
        categoria: product.categoria || "",
        image: getProductImage(product),
        price,
        stock,
        quantidade: Math.min(savedItem.quantidade, stock)
      });
    }

    productsInCart = validItems;
    saveCart();
    renderCart();

  } catch (error) {
    console.error("Erro ao carregar carrinho:", error);

    cartItems.innerHTML = `
      <div class="cart-error">
        Não foi possível carregar os produtos agora.
        <br>
        Verifique sua conexão e tente novamente.
        <br>
        <button type="button" id="retryCart">Tentar novamente</button>
      </div>
    `;

    document.getElementById("retryCart")?.addEventListener("click", loadCart);
  }
}

cartItems.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const itemElement = button.closest(".cart-item");
  const productId = itemElement?.dataset.id;
  if (!productId) return;

  const item = productsInCart.find(
    product => product.productId === productId
  );

  if (!item) return;

  const action = button.dataset.action;

  if (action === "increase" && item.quantidade < item.stock) {
    item.quantidade++;
  }

  if (action === "decrease") {
    item.quantidade--;

    if (item.quantidade < 1) {
      item.quantidade = 1;
    }
  }

  if (action === "remove") {
    productsInCart = productsInCart.filter(
      product => product.productId !== productId
    );
  }

  saveCart();
  renderCart();
});

// Menu lateral
const menuToggle = document.getElementById("menuToggle");
const sideMenu = document.getElementById("sideMenu");
const menuOverlay = document.getElementById("menuOverlay");

function toggleMenu(open) {
  sideMenu?.classList.toggle("open", open);
  menuOverlay?.classList.toggle("open", open);
  menuToggle?.setAttribute("aria-expanded", String(open));
  sideMenu?.setAttribute("aria-hidden", String(!open));
}

menuToggle?.addEventListener("click", () => {
  const isOpen = sideMenu.classList.contains("open");
  toggleMenu(!isOpen);
});

menuOverlay?.addEventListener("click", () => toggleMenu(false));

document.addEventListener("keydown", event => {
  if (event.key === "Escape") toggleMenu(false);
});

loadCart();
