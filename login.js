
import {
  auth,
  googleProvider,
  signInWithPopup,
  signOut
} from "./firebase.js";

const administradores = [
  "carolinahenique@gmail.com",
  "polyanadesn02@gmail.com"
];

const botao = document.getElementById("googleLogin");
const mensagem = document.getElementById("mensagem");

botao.addEventListener("click", async () => {
  botao.disabled = true;
  mensagem.textContent = "Verificando acesso...";

  try {
    const resultado = await signInWithPopup(auth, googleProvider);
    const usuario = resultado.user;

    const email = usuario.email?.toLowerCase();

    if (
      !usuario.emailVerified ||
      !administradores.includes(email)
    ) {
      await signOut(auth);

      mensagem.textContent =
        "Esta conta não possui autorização para acessar o painel.";

      return;
    }

    mensagem.style.color = "#52765b";
    mensagem.textContent = "Acesso autorizado! Redirecionando...";

    window.location.href = "admin.html";

  } catch (erro) {
    console.error("Erro no login:", erro);

    mensagem.textContent =
      "Não foi possível entrar. Tente novamente.";

  } finally {
    botao.disabled = false;
  }
});
