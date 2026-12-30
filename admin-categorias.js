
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

let categories = [];
let products = [];
let editingId = null;
let currentImage = null;
let selectedFile = null;
let previewUrl = null;

const modal = $("categoryModal");
const form = $("categoryForm");
const categoryList = $("categoryList");

function isAdmin(user) {
  return Boolean(
    user &&
    user.emailVerified &&
    ADMINS.includes((user.email || "").toLowerCase())
  );
}

onAuthStateChanged(auth, async (user) => {
  if (!isAdmin(user)) {
    window.location.replace("login.html");
    return;
  }

  await loadData();
});

$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.replace("login.html");
});

$("newCategoryBtn").addEventListener("click", openNewCategory);
$("refreshBtn").addEventListener("click", loadData);
$("closeModalBtn").addEventListener("click", closeModal);
$("cancelBtn").addEventListener("click", closeModal);
$("modalBackdrop").addEventListener("click", closeModal);

$("searchInput").addEventListener("input", renderCategories);
$("statusFilter").addEventListener("change", renderCategories);

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function setMessage(message, success = false) {
  $("formMessage").textContent = message;
  $("formMessage").style.color =
    success ? "#48765a" : "#a64b43";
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

async function loadData() {
  $("loading").hidden = false;
  $("emptyState").hidden = true;
  categoryList.innerHTML = "";

  try {
    const [categorySnapshot, productSnapshot] = await Promise.all([
      getDocs(collection(db, "categorias")),
      getDocs(collection(db, "produtos"))
    ]);

    categories = categorySnapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    products = productSnapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    categories.sort((a, b) => {
      return (Number(a.ordem) || 0) - (Number(b.ordem) || 0);
    });

    updateStats();
    renderCategories();

  } catch (error) {
    console.error("Erro ao carregar categorias:", error);
    notify("Erro ao carregar os dados. Confira as regras do Firebase.");
  } finally {
    $("loading").hidden = true;
  }
}

function updateStats() {
  $("totalCategories").textContent = categories.length;

  $("activeCategories").textContent =
    categories.filter(item => item.ativo === true).length;

  $("linkedProducts").textContent =
    products.filter(item =>
      categories.some(category => category.id === item.categoriaId)
    ).length;
}

function renderCategories() {
  categoryList.innerHTML = "";

  const search = $("searchInput").value.toLowerCase().trim();
  const filter = $("statusFilter").value;

  const filtered = categories.filter(category => {
    const name = (category.nome || "").toLowerCase();

    const matchesSearch = name.includes(search);

    let matchesFilter = true;

    if (filter === "ativas") {
      matchesFilter = category.ativo === true;
    }

    if (filter === "inativas") {
      matchesFilter = category.ativo !== true;
    }

    return matchesSearch && matchesFilter;
  });

  $("emptyState").hidden = filtered.length > 0;

  filtered.forEach(category => {
    const card = document.createElement("article");
    card.className = "category-card";

    const image = document.createElement("img");
    image.className = "category-thumb";
    image.alt = category.nome || "Categoria";
    image.src = category.imagemUrl ||
      "https://placehold.co/200x200/f8f6f2/60432f?text=Lumina";

    const info = document.createElement("div");
    info.className = "category-info";

    const name = document.createElement("h3");
    name.textContent = category.nome || "Sem nome";

    const description = document.createElement("p");
    description.textContent =
      category.descricao || "Sem descrição.";

    const meta = document.createElement("div");
    meta.className = "category-meta";

    const status = document.createElement("span");
    status.className =
      category.ativo === true ? "tag active" : "tag inactive";

    status.textContent =
      category.ativo === true ? "Ativa" : "Inativa";

    const order = document.createElement("span");
    order.className = "tag";
    order.textContent = `Ordem: ${Number(category.ordem) || 0}`;

    const linked = products.filter(
      product => product.categoriaId === category.id
    ).length;

    const quantity = document.createElement("span");
    quantity.className = "tag";
    quantity.textContent = `${linked} produto(s)`;

    meta.append(status, order, quantity);
    info.append(name, description, meta);

    const actions = document.createElement("div");
    actions.className = "category-actions";

    const editButton = document.createElement("button");
    editButton.textContent = "Editar";
    editButton.addEventListener("click", () => {
      editCategory(category.id);
    });

    const statusButton = document.createElement("button");
    statusButton.textContent =
      category.ativo === true ? "Desativar" : "Ativar";

    statusButton.addEventListener("click", () => {
      toggleCategory(category.id);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Excluir";

    deleteButton.addEventListener("click", () => {
      removeCategory(category.id);
    });

    actions.append(editButton, statusButton, deleteButton);
    card.append(image, info, actions);
    categoryList.appendChild(card);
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

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }
}

function resetImage() {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }

  selectedFile = null;
  $("categoryImage").value = "";
  $("imagePreview").innerHTML = "";
}

function renderImage() {
  const preview = $("imagePreview");
  preview.innerHTML = "";

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }

  let source = currentImage?.url || "";

  if (selectedFile) {
    previewUrl = URL.createObjectURL(selectedFile);
    source = previewUrl;
  }

  if (source) {
    const image = document.createElement("img");
    image.src = source;
    image.alt = "Prévia da imagem da categoria";
    preview.appendChild(image);
  }
}

function openNewCategory() {
  editingId = null;
  currentImage = null;
  resetImage();
  form.reset();

  $("formTitle").textContent = "Nova categoria";
  $("saveBtn").textContent = "Salvar categoria";
  $("categoryOrder").value = 0;
  $("categoryActive").checked = true;

  setMessage("");
  openModal();
}

function editCategory(id) {
  const category = categories.find(item => item.id === id);
  if (!category) return;

  editingId = id;

  currentImage = category.imagemUrl
    ? {
        url: category.imagemUrl,
        path: category.imagemPath || ""
      }
    : null;

  resetImage();
  form.reset();

  $("formTitle").textContent = "Editar categoria";
  $("saveBtn").textContent = "Salvar alterações";

  $("categoryName").value = category.nome || "";
  $("categoryDescription").value = category.descricao || "";
  $("categoryOrder").value = category.ordem ?? 0;
  $("categoryActive").checked = category.ativo === true;

  setMessage("");
  renderImage();
  openModal();
}

$("categoryImage").addEventListener("change", () => {
  const file = $("categoryImage").files?.[0];

  if (!file) return;

  const validTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!validTypes.includes(file.type)) {
    notify("Formato inválido. Use JPG, PNG ou WebP.");
    resetImage();
    renderImage();
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    notify("A imagem deve ter no máximo 5 MB.");
    resetImage();
    renderImage();
    return;
  }

  selectedFile = file;
  renderImage();
});

async function uploadImage(categoryId) {
  if (!selectedFile) return currentImage;

  const safeName = selectedFile.name.replace(
    /[^a-zA-Z0-9._-]/g,
    "-"
  );

  const path =
    `categorias/${categoryId}/${Date.now()}-${safeName}`;

  const imageRef = ref(storage, path);

  await uploadBytes(imageRef, selectedFile, {
    contentType: selectedFile.type
  });

  const url = await getDownloadURL(imageRef);

  return { url, path };
}

form.addEventListener("submit", async event => {
  event.preventDefault();

  const nome = $("categoryName").value.trim();
  const descricao = $("categoryDescription").value.trim();
  const ordem = Number($("categoryOrder").value);

  if (!nome) {
    setMessage("Informe o nome da categoria.");
    return;
  }

  if (!Number.isInteger(ordem) || ordem < 0) {
    setMessage("Informe uma ordem válida, usando um número inteiro.");
    return;
  }

  const duplicate = categories.some(category =>
    category.id !== editingId &&
    (category.slug || slugify(category.nome)) === slugify(nome)
  );

  if (duplicate) {
    setMessage("Já existe uma categoria com esse nome.");
    return;
  }

  const saveButton = $("saveBtn");
  saveButton.disabled = true;
  saveButton.textContent = "Salvando...";

  let uploadedImage = null;

  try {
    let categoryId = editingId;

    if (!categoryId) {
      const newCategory = await addDoc(
        collection(db, "categorias"),
        {
          nome,
          slug: slugify(nome),
          descricao,
          imagemUrl: "",
          imagemPath: "",
          ordem,
          ativo: $("categoryActive").checked,
          criadoEm: serverTimestamp(),
          atualizadoEm: serverTimestamp()
        }
      );

      categoryId = newCategory.id;
    }

    if (selectedFile) {
      uploadedImage = await uploadImage(categoryId);
    }

    const image = uploadedImage || currentImage;

    await updateDoc(doc(db, "categorias", categoryId), {
      nome,
      slug: slugify(nome),
      descricao,
      imagemUrl: image?.url || "",
      imagemPath: image?.path || "",
      ordem,
      ativo: $("categoryActive").checked,
      atualizadoEm: serverTimestamp()
    });

    // Só apaga a imagem antiga depois de salvar a nova.
    if (
      uploadedImage &&
      currentImage?.path &&
      currentImage.path !== uploadedImage.path
    ) {
      try {
        await deleteObject(ref(storage, currentImage.path));
      } catch (error) {
        console.warn("Não foi possível remover a imagem antiga:", error);
      }
    }

    closeModal();
    notify(editingId ? "Categoria atualizada!" : "Categoria criada!");

    await loadData();

  } catch (error) {
    console.error("Erro ao salvar categoria:", error);

    if (uploadedImage?.path) {
      try {
        await deleteObject(ref(storage, uploadedImage.path));
      } catch (cleanupError) {
        console.warn("Não foi possível limpar o arquivo:", cleanupError);
      }
    }

    if (error.code === "storage/unauthorized") {
      setMessage("O Storage não autorizou o envio. Confira as regras.");
    } else if (error.code === "permission-denied") {
      setMessage("Acesso negado pelo Firestore. Confira as regras.");
    } else {
      setMessage("Não foi possível salvar a categoria. Tente novamente.");
    }

  } finally {
    saveButton.disabled = false;
    saveButton.textContent = editingId
      ? "Salvar alterações"
      : "Salvar categoria";
  }
});

async function toggleCategory(id) {
  const category = categories.find(item => item.id === id);
  if (!category) return;

  const linked = products.filter(
    product => product.categoriaId === id
  );

  if (category.ativo === true && linked.length > 0) {
    const confirmed = window.confirm(
      `Existem ${linked.length} produto(s) vinculados. Ao desativar esta categoria, eles deixarão de aparecer normalmente na loja. Deseja continuar?`
    );

    if (!confirmed) return;
  }

  try {
    await updateDoc(doc(db, "categorias", id), {
      ativo: category.ativo !== true,
      atualizadoEm: serverTimestamp()
    });

    notify(
      category.ativo === true
        ? "Categoria desativada."
        : "Categoria ativada."
    );

    await loadData();

  } catch (error) {
    console.error(error);
    notify("Não foi possível alterar a categoria.");
  }
}

async function removeCategory(id) {
  const category = categories.find(item => item.id === id);
  if (!category) return;

  const linked = products.filter(
    product => product.categoriaId === id
  );

  if (linked.length > 0) {
    notify(
      `Não é possível excluir: existem ${linked.length} produto(s) vinculados.`
    );
    return;
  }

  const confirmed = window.confirm(
    `Deseja excluir a categoria "${category.nome}"? Essa ação não poderá ser desfeita.`
  );

  if (!confirmed) return;

  try {
    await deleteDoc(doc(db, "categorias", id));

    if (category.imagemPath) {
      try {
        await deleteObject(ref(storage, category.imagemPath));
      } catch (error) {
        console.warn("Imagem não encontrada ou não removida:", error);
      }
    }

    notify("Categoria excluída.");
    await loadData();

  } catch (error) {
    console.error(error);
    notify("Não foi possível excluir a categoria.");
  }
}
