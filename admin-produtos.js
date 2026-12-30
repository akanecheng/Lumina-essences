
import { db, storage, auth, signOut } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  collection,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

const ADMINS = [
  "carolinahenique@gmail.com",
  "polyanadesn02@gmail.com"
];

const $ = (id) => document.getElementById(id);

const productList = $("productList");
const loading = $("loading");
const emptyState = $("emptyState");
const modal = $("productModal");
const form = $("productForm");
const imageInput = $("productImages");
const imagePreview = $("imagePreview");

let products = [];
let categories = [];
let editingId = null;
let editingImages = [];
let selectedFiles = [];

function isAdmin(user) {
  return Boolean(
    user &&
    user.emailVerified &&
    ADMINS.includes((user.email || "").toLowerCase())
  );
}

onAuthStateChanged(auth, async (user) => {
  if (!isAdmin(user)) {
    window.location.href = "login.html";
    return;
  }

  await loadCategories();
  await loadProducts();
});

$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "login.html";
});

$("newProductBtn").addEventListener("click", () => {
  openNewProduct();
});

$("closeModalBtn").addEventListener("click", closeModal);
$("cancelBtn").addEventListener("click", closeModal);
$("modalBackdrop").addEventListener("click", closeModal);

$("refreshBtn").addEventListener("click", async () => {
  await loadProducts();
  await loadCategories();
});

$("searchInput").addEventListener("input", renderProducts);
$("statusFilter").addEventListener("change", renderProducts);

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function setMessage(message, success = false) {
  const element = $("formMessage");
  element.textContent = message;
  element.style.color = success ? "#48765a" : "#a64b43";
}

function formatPrice(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function loadCategories() {
  const select = $("productCategory");
  select.innerHTML = '<option value="">Sem categoria</option>';

  try {
    const snapshot = await getDocs(collection(db, "categorias"));

    categories = snapshot.docs
      .map((item) => ({
        id: item.id,
        ...item.data()
      }))
      .filter((category) => category.ativo !== false);

    categories.forEach((category) => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent =
        category.nome ||
        category.name ||
        category.titulo ||
        "Categoria";

      select.appendChild(option);
    });
  } catch (error) {
    console.error("Erro ao carregar categorias:", error);
    showToast("Não foi possível carregar as categorias.");
  }
}

async function loadProducts() {
  loading.hidden = false;
  emptyState.hidden = true;
  productList.innerHTML = "";

  try {
    const snapshot = await getDocs(collection(db, "produtos"));

    products = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    products.sort((a, b) => {
      const dateA = a.atualizadoEm?.toMillis?.() || 0;
      const dateB = b.atualizadoEm?.toMillis?.() || 0;
      return dateB - dateA;
    });

    updateStats();
    renderProducts();

  } catch (error) {
    console.error("Erro ao carregar produtos:", error);
    showToast("Erro ao carregar o catálogo. Verifique as regras do Firestore.");
  } finally {
    loading.hidden = true;
  }
}

function updateStats() {
  $("totalProducts").textContent = products.length;

  $("activeProducts").textContent =
    products.filter((product) => product.ativo === true).length;

  $("featuredProducts").textContent =
    products.filter((product) => product.destaque === true).length;
}

function renderProducts() {
  productList.innerHTML = "";

  const search = $("searchInput").value
    .trim()
    .toLowerCase();

  const filter = $("statusFilter").value;

  const filtered = products.filter((product) => {
    const name = (product.nome || "").toLowerCase();
    const sku = (product.sku || "").toLowerCase();

    const matchesSearch =
      name.includes(search) || sku.includes(search);

    let matchesFilter = true;

    if (filter === "ativos") {
      matchesFilter = product.ativo === true;
    }

    if (filter === "inativos") {
      matchesFilter = product.ativo !== true;
    }

    if (filter === "destaques") {
      matchesFilter = product.destaque === true;
    }

    return matchesSearch && matchesFilter;
  });

  emptyState.hidden = filtered.length > 0;

  filtered.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";

    const image = document.createElement("img");
    image.className = "product-thumb";
    image.alt = product.nome || "Produto";

    image.src =
      product.imagemUrl ||
      product.imagens?.[0]?.url ||
      "https://placehold.co/200x200/f8f6f2/60432f?text=Lumina";

    const info = document.createElement("div");
    info.className = "product-info";

    const name = document.createElement("h3");
    name.textContent = product.nome || "Produto sem nome";

    const description = document.createElement("p");
    description.textContent =
      product.descricaoCurta ||
      product.categoriaNome ||
      "Sem descrição curta.";

    const price = document.createElement("div");
    price.className = "product-price";
    price.textContent = formatPrice(product.preco);

    const tags = document.createElement("div");
    tags.className = "product-tags";

    const statusTag = document.createElement("span");
    statusTag.className =
      product.ativo === true ? "tag active" : "tag inactive";

    statusTag.textContent =
      product.ativo === true ? "Ativo" : "Inativo";

    tags.appendChild(statusTag);

    if (product.destaque === true) {
      const featuredTag = document.createElement("span");
      featuredTag.className = "tag";
      featuredTag.textContent = "Em destaque";
      tags.appendChild(featuredTag);
    }

    info.append(name, description, price, tags);

    const actions = document.createElement("div");
    actions.className = "product-actions";

    const editButton = document.createElement("button");
    editButton.textContent = "Editar";
    editButton.addEventListener("click", () => {
      editProduct(product.id);
    });

    const statusButton = document.createElement("button");
    statusButton.textContent =
      product.ativo === true ? "Desativar" : "Ativar";

    statusButton.addEventListener("click", () => {
      toggleProductStatus(product.id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Excluir";

    deleteButton.addEventListener("click", () => {
      removeProduct(product.id);
    });

    actions.append(editButton, statusButton, deleteButton);
    card.append(image, info, actions);
    productList.appendChild(card);
  });
}

function openModal() {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function openNewProduct() {
  editingId = null;
  editingImages = [];
  selectedFiles = [];

  form.reset();

  $("formTitle").textContent = "Novo produto";
  $("saveBtn").textContent = "Salvar produto";
  $("productActive").checked = true;
  $("productStock").value = 0;

  imagePreview.innerHTML = "";
  imageInput.value = "";
  setMessage("");

  openModal();
}

function editProduct(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;

  editingId = id;
  editingImages = Array.isArray(product.imagens)
    ? [...product.imagens]
    : [];

  if (!editingImages.length && product.imagemUrl) {
    editingImages = [{
      url: product.imagemUrl,
      path: product.imagemPath || null
    }];
  }

  selectedFiles = [];
  form.reset();

  $("formTitle").textContent = "Editar produto";
  $("saveBtn").textContent = "Salvar alterações";

  $("productName").value = product.nome || "";
  $("productShortDescription").value =
    product.descricaoCurta || "";

  $("productDescription").value =
    product.descricao || "";

  $("productCategory").value =
    product.categoriaId || "";

  $("productPrice").value = product.preco ?? "";
  $("productOldPrice").value = product.precoAnterior ?? "";
  $("productStock").value = product.estoque ?? 0;
  $("productSku").value = product.sku || "";

  $("productActive").checked = product.ativo === true;
  $("productFeatured").checked = product.destaque === true;

  imageInput.value = "";
  setMessage("");
  renderImagePreview();

  openModal();
}

imageInput.addEventListener("change", () => {
  selectedFiles = Array.from(imageInput.files || []);

  const validFiles = selectedFiles.filter((file) => {
    const validType = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ].includes(file.type);

    const validSize = file.size <= 5 * 1024 * 1024;

    return validType && validSize;
  });

  if (validFiles.length !== selectedFiles.length) {
    showToast("Algumas imagens foram ignoradas. Use JPG, PNG ou WebP de até 5 MB.");
  }

  selectedFiles = validFiles.slice(0, 5 - editingImages.length);

  if (selectedFiles.length === 0 && editingImages.length >= 5) {
    showToast("Este produto já possui cinco imagens.");
  }

  renderImagePreview();
});

function renderImagePreview() {
  imagePreview.innerHTML = "";

  editingImages.forEach((item) => {
    const image = document.createElement("img");
    image.src = item.url;
    image.alt = "Imagem já cadastrada";
    imagePreview.appendChild(image);
  });

  selectedFiles.forEach((file) => {
    const image = document.createElement("img");
    image.src = URL.createObjectURL(file);
    image.alt = file.name;
    imagePreview.appendChild(image);
  });
}

async function uploadProductImages(productId) {
  const uploadedImages = [];

  for (const file of selectedFiles) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `produtos/${productId}/${Date.now()}-${safeName}`;
    const imageRef = ref(storage, path);

    await uploadBytes(imageRef, file, {
      contentType: file.type
    });

    const url = await getDownloadURL(imageRef);

    uploadedImages.push({
      url,
      path
    });
  }

  return uploadedImages;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = $("productName").value.trim();
  const description = $("productDescription").value.trim();
  const price = Number($("productPrice").value);
  const oldPriceValue = $("productOldPrice").value;
  const stock = Number($("productStock").value || 0);

  if (!name || !description || !Number.isFinite(price) || price < 0) {
    setMessage("Preencha o nome, a descrição e um preço válido.");
    return;
  }

  if (!Number.isInteger(stock) || stock < 0) {
    setMessage("Informe uma quantidade de estoque válida.");
    return;
  }

  if (editingImages.length + selectedFiles.length > 5) {
    setMessage("O produto pode ter no máximo cinco imagens.");
    return;
  }

  const categoryId = $("productCategory").value;
  const category = categories.find((item) => item.id === categoryId);

  const saveButton = $("saveBtn");
  saveButton.disabled = true;
  saveButton.textContent = "Salvando...";
  setMessage("");

  try {
    let productId = editingId;

    if (!productId) {
      const newDoc = await addDoc(collection(db, "produtos"), {
        nome: name,
        slug: slugify(name),
        descricao: description,
        descricaoCurta: $("productShortDescription").value.trim(),
        categoriaId: categoryId,
        categoriaNome: category
          ? category.nome || category.name || category.titulo || ""
          : "",
        preco: price,
        precoAnterior: oldPriceValue === "" ? null : Number(oldPriceValue),
        estoque: stock,
        sku: $("productSku").value.trim(),
        ativo: $("productActive").checked,
        destaque: $("productFeatured").checked,
        imagemUrl: "",
        imagens: [],
        criadoEm: serverTimestamp(),
        atualizadoEm: serverTimestamp()
      });

      productId = newDoc.id;
    }

    const newImages = await uploadProductImages(productId);
    const allImages = [...editingImages, ...newImages];

    const productData = {
      nome: name,
      slug: slugify(name),
      descricao: description,
      descricaoCurta: $("productShortDescription").value.trim(),
      categoriaId: categoryId,
      categoriaNome: category
        ? category.nome || category.name || category.titulo || ""
        : "",
      preco: price,
      precoAnterior: oldPriceValue === "" ? null : Number(oldPriceValue),
      estoque: stock,
      sku: $("productSku").value.trim(),
      ativo: $("productActive").checked,
      destaque: $("productFeatured").checked,
      imagemUrl: allImages[0]?.url || "",
      imagemPath: allImages[0]?.path || "",
      imagens: allImages,
      atualizadoEm: serverTimestamp()
    };

    await updateDoc(doc(db, "produtos", productId), productData);

    closeModal();
    showToast(editingId ? "Produto atualizado!" : "Produto cadastrado!");

    await loadProducts();

  } catch (error) {
    console.error("Erro ao salvar produto:", error);

    if (error.code === "storage/unauthorized") {
      setMessage("O Storage não autorizou o envio das imagens. Confira as regras de armazenamento.");
    } else if (error.code === "permission-denied") {
      setMessage("Acesso negado pelo Firestore. Confira as regras de segurança.");
    } else {
      setMessage("Não foi possível salvar. Verifique sua conexão e tente novamente.");
    }

  } finally {
    saveButton.disabled = false;
    saveButton.textContent = editingId
      ? "Salvar alterações"
      : "Salvar produto";
  }
});

async function toggleProductStatus(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;

  try {
    await updateDoc(doc(db, "produtos", id), {
      ativo: product.ativo !== true,
      atualizadoEm: serverTimestamp()
    });

    showToast(
      product.ativo === true
        ? "Produto desativado."
        : "Produto ativado."
    );

    await loadProducts();

  } catch (error) {
    console.error(error);
    showToast("Não foi possível alterar o status.");
  }
}

async function removeProduct(id) {
  const product = products.find((item) => item.id === id);
  if (!product) return;

  const confirmed = window.confirm(
    `Deseja realmente excluir "${product.nome}"? Essa ação não poderá ser desfeita.`
  );

  if (!confirmed) return;

  try {
    const images = Array.isArray(product.imagens)
      ? product.imagens
      : [];

    const paths = images
      .map((image) => image.path)
      .filter(Boolean);

    if (product.imagemPath) {
      paths.push(product.imagemPath);
    }

    for (const path of [...new Set(paths)]) {
      try {
        await deleteObject(ref(storage, path));
      } catch (error) {
        console.warn("Não foi possível excluir uma imagem:", error);
      }
    }

    await deleteDoc(doc(db, "produtos", id));

    showToast("Produto excluído.");
    await loadProducts();

  } catch (error) {
    console.error(error);
    showToast("Não foi possível excluir o produto.");
  }
}
