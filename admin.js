
import {
  auth,
  signOut,
  db,
  collection,
  getDocs
} from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const administradores = [
  "carolinahenique@gmail.com",
  "polyanadesn02@gmail.com"
];

const usuario = document.getElementById("usuario");
const aviso = document.getElementById("aviso");

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }

  const email = user.email?.toLowerCase();

  if (!user.emailVerified || !administradores.includes(email)) {
    await signOut(auth);
    window.location.replace("login.html");
    return;
  }

  usuario.textContent = email;

  await carregarResumo();
});

async function carregarResumo() {
  try {
    const [produtos, categorias, pedidos] = await Promise.all([
      getDocs(collection(db, "produtos")),
      getDocs(collection(db, "categorias")),
      getDocs(collection(db, "pedidos"))
    ]);

    document.getElementById("totalProdutos").textContent =
      produtos.size;

    document.getElementById("totalCategorias").textContent =
      categorias.size;

    document.getElementById("totalPedidos").textContent =
      pedidos.size;

  } catch (erro) {
    console.error("Erro ao carregar resumo:", erro);

    aviso.textContent =
      "Não foi possível carregar os dados. Confira as regras do Firestore.";
  }
}

document.getElementById("sair").addEventListener("click", async () => {
  try {
    await signOut(auth);
    window.location.replace("login.html");
  } catch (erro) {
    aviso.textContent = "Não foi possível sair da conta.";
    console.error(erro);
  }
});

document.getElementById("menu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});
