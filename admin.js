
import { auth, signOut } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const administradores = [
  "carolinahenique@gmail.com",
  "polyanadesn02@gmail.com"
];

const logoutButton = document.getElementById("logoutButton");

onAuthStateChanged(auth, (usuario) => {
  if (!usuario) {
    window.location.replace("login.html");
    return;
  }

  const email = usuario.email?.toLowerCase();

  if (
    !usuario.emailVerified ||
    !administradores.includes(email)
  ) {
    signOut(auth).finally(() => {
      window.location.replace("login.html");
    });
  }
});

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  try {
    await signOut(auth);
    window.location.replace("login.html");
  } catch (error) {
    console.error("Erro ao sair:", error);
    alert("Não foi possível sair da conta. Tente novamente.");
    logoutButton.disabled = false;
  }
});
