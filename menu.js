document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.getElementById("menuButton");
  const closeMenu = document.getElementById("closeMenu");
  const sideMenu = document.getElementById("sideMenu");
  const menuOverlay = document.getElementById("menuOverlay");

  const categoryToggle = document.getElementById("menuCategoryToggle");
  const menuCategories = document.getElementById("menuCategories");

  if (!menuButton || !closeMenu || !sideMenu || !menuOverlay) {
    console.error("Menu: não foi possível encontrar todos os elementos.");
    return;
  }

  function abrirMenu() {
    sideMenu.classList.add("open");
    menuOverlay.classList.add("open");

    menuButton.setAttribute("aria-expanded", "true");
    sideMenu.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";
  }

  function fecharMenu() {
    sideMenu.classList.remove("open");
    menuOverlay.classList.remove("open");

    menuButton.setAttribute("aria-expanded", "false");
    sideMenu.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";
  }

  menuButton.addEventListener("click", abrirMenu);
  closeMenu.addEventListener("click", fecharMenu);
  menuOverlay.addEventListener("click", fecharMenu);

  // Abrir e fechar categorias
  if (categoryToggle && menuCategories) {
    categoryToggle.addEventListener("click", () => {
      const aberto =
        categoryToggle.getAttribute("aria-expanded") === "true";

      categoryToggle.setAttribute("aria-expanded", String(!aberto));

      menuCategories.hidden = aberto;
      categoryToggle.classList.toggle("active", !aberto);
    });
  }

  // Fecha ao selecionar um link
  sideMenu.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", fecharMenu);
  });

  // Fecha com ESC
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      fecharMenu();
    }
  });

  // Estado inicial
  fecharMenu();

  if (categoryToggle && menuCategories) {
    categoryToggle.setAttribute("aria-expanded", "false");
    menuCategories.hidden = true;
  }
});