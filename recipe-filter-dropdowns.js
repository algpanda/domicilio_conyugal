// Pliega los filtros de tipo y duración; materias primas y regiones ya usan <details>.
(() => {
  const filterForm = document.querySelector("#recipe-filter-form");
  if (!filterForm) return;

  const dropdowns = [];
  [
    ["#recipe-type", "Tipo de receta"],
    ["#recipe-time", "Tiempo de cocinado"]
  ].forEach(([selector, title]) => {
    const select = filterForm.querySelector(selector);
    const label = select?.closest("label");
    if (!label) return;

    const details = document.createElement("details");
    details.className = "recipe-multi-select recipe-filter-dropdown";
    const summary = document.createElement("summary");
    summary.textContent = title;
    summary.setAttribute("aria-label", `${title}, desplegar opciones`);
    details.append(summary, label);
    label.classList.add("recipe-filter-dropdown-content");
    label.style.marginTop = "12px";
    label.style.minWidth = "min(280px, 75vw)";
    details.addEventListener("toggle", () => {
      if (!details.open) return;
      filterForm.querySelectorAll(".recipe-multi-select[open]").forEach((other) => {
        if (other !== details) other.open = false;
      });
    });
    dropdowns.push(details);
    label.replaceWith(details);
  });

  // Asegura que al abrir cualquier filtro solo quede desplegado ese control.
  document.addEventListener("pointerdown", (event) => {
    const clickedDropdown = event.target.closest?.(".recipe-multi-select");
    filterForm.querySelectorAll(".recipe-multi-select[open]").forEach((details) => {
      if (details !== clickedDropdown) details.open = false;
    });
  });
})();
