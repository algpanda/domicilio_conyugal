// Crea las opciones de filtrado a partir de las recetas cargadas desde Firestore.
(() => {
  const recipes = window.RECETAS || [];
  const filterForm = document.querySelector("#recipe-filter-form");
  const searchForm = document.querySelector("#recipe-form");
  if (!filterForm || !searchForm) return;

  const textValues = (value) => (Array.isArray(value) ? value : [value])
    .map((item) => String(item ?? "").trim())
    .filter(Boolean);
  const uniqueSorted = (values) => [...new Map(values.map((value) => [
    value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es"), value
  ])).values()].sort((a, b) => a.localeCompare(b, "es"));
  const typeLabel = (recipe) => {
    const type = String(recipe.tipo || recipe.category || "").trim();
    const normalized = type.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
    if (normalized === "principal" || normalized === "salado") return "Salado";
    if (normalized === "guarnicion") return "Guarnición";
    if (normalized === "postre") return "Postre";
    return type;
  };
  const fillSelect = (select, values, placeholder) => {
    if (!select) return;
    select.replaceChildren(new Option(placeholder, ""));
    values.forEach((value) => select.add(new Option(value, value)));
  };
  const fillCheckboxes = (container, name, values, prefix, className = "recipe-multi-option") => {
    if (!container) return;

    // Mantén el <details> creado por app.js para que las opciones sigan dentro
    // del desplegable. Sustituir el contenido del contenedor exterior lo borraba.
    const list = container.querySelector(".recipe-multi-options") || container;
    list.replaceChildren();
    values.forEach((value, index) => {
      const label = document.createElement("label");
      label.className = className;
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.name = name;
      checkbox.value = value;
      checkbox.id = `${prefix}-${index}`;
      const text = document.createElement("span");
      text.textContent = value;
      label.append(checkbox, text);
      list.append(label);
    });
  };

  const types = uniqueSorted(recipes.map(typeLabel).filter(Boolean));
  const ingredients = uniqueSorted(recipes.flatMap((recipe) => textValues(recipe.materiasPrimas)));
  const regions = uniqueSorted(recipes.flatMap((recipe) => textValues(recipe.region)));
  const durations = uniqueSorted(recipes.flatMap((recipe) => textValues(recipe.duracion || recipe.tiempoMinutos || recipe.minutes)));
  const tags = uniqueSorted(recipes.flatMap((recipe) => textValues(recipe.etiquetas)));

  fillSelect(filterForm.querySelector("#recipe-type"), types, "Todos los tipos");
  fillSelect(filterForm.querySelector("#recipe-time"), durations, "Cualquier duración");
  fillCheckboxes(filterForm.querySelector("#recipe-ingredient-filters"), "recipe-ingredient-group", ingredients, "recipe-ingredient-filter");
  fillCheckboxes(filterForm.querySelector("#recipe-region-filters"), "recipe-region", regions, "recipe-region-filter");
  fillCheckboxes(filterForm.querySelector("#recipe-tag-options"), "recipe-tag", tags, "recipe-tag", "recipe-option");
  const noTags = filterForm.querySelector("#recipe-no-tags");
  if (noTags) noTags.hidden = tags.length > 0;

  // app.js aún compara duraciones con sus antiguas opciones codificadas. Para
  // mantener su búsqueda y paginación, adaptamos temporalmente los datos durante
  // el submit cuando se selecciona una duración que no esté en esa lista antigua.
  searchForm.addEventListener("submit", () => {
    const durationSelect = filterForm.querySelector("#recipe-time");
    const selectedDuration = durationSelect?.value;
    if (!selectedDuration) return;

    const knownDurations = new Set(["<30 minutos", "entre 30 - 60 minutos", ">1 hora", ">1 día"]);
    if (knownDurations.has(selectedDuration)) return;

    const originalValues = recipes.map((recipe) => recipe.duracion);
    recipes.forEach((recipe) => {
      recipe.duracion = textValues(recipe.duracion || recipe.tiempoMinutos || recipe.minutes).includes(selectedDuration)
        ? "<30 minutos"
        : "entre 30 - 60 minutos";
    });
    durationSelect.value = "under30";
    window.setTimeout(() => {
      recipes.forEach((recipe, index) => { recipe.duracion = originalValues[index]; });
      durationSelect.value = selectedDuration;
    }, 0);
  }, true);
})();
