import { addDoc, collection, doc, updateDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const fields = [
  ["name", "Nombre de la receta", "text", true],
  ["description", "Descripción", "textarea"],
  ["tipo", "Tipo", "text"],
  ["region", "Región", "text"],
  ["tiempoMinutos", "Tiempo de preparación", "select"],
  ["novedad", "¿Es una novedad?", "novelty"],
  ["etiquetas", "Etiquetas (una por línea)", "list"],
  ["materiasPrimas", "Materias primas (una por línea)", "list"],
  ["imageUrl", "URL de la imagen", "url"],
  ["ingredients", "Ingredientes (uno por línea)", "list", true],
  ["instructions", "Preparación: un paso por línea", "list", true],
  ["tips", "Consejos (uno por línea)", "list"],
  ["fuente", "Fuente", "text"],
  ["fecha", "Fecha", "text"],
  ["servings", "Raciones", "number"]
];

function addStyles() {
  const style = document.createElement("style");
  style.textContent = `
    .recipe-admin { margin-top: 18px; }
    .recipe-admin-toggle { display: flex; width: 100%; align-items: center; justify-content: space-between; text-align: left; }
    .recipe-admin-controls { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; margin-top: 14px; }
    .recipe-admin-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
    .recipe-admin-field { display: grid; gap: 6px; color: #536354; font-size: 12px; font-weight: 600; }
    .recipe-admin-field.full { grid-column: 1 / -1; }
    .recipe-admin-field input, .recipe-admin-field textarea, .recipe-admin-field select, .recipe-admin-controls select { width: 100%; min-height: 42px; padding: 10px 12px; color: #263d32; border: 1px solid #dedfd5; border-radius: 9px; background: #fffefa; font: inherit; font-weight: 400; }
    .recipe-admin-field textarea { min-height: 92px; resize: vertical; }
    .recipe-admin-field input:focus, .recipe-admin-field textarea:focus, .recipe-admin-field select:focus, .recipe-admin-controls select:focus { outline: 2px solid #7d9a7e; outline-offset: 1px; }
    .recipe-admin-help, .recipe-admin-status { grid-column: 1 / -1; margin: 0; color: #7b827a; font-size: 12px; line-height: 1.6; }
    .recipe-admin-status[data-state="error"] { color: #b44545; }
    .recipe-admin-status[data-state="success"] { color: #426a49; }
    .recipe-admin-edit-form[hidden], .recipe-admin-form[hidden] { display: none; }
    @media (max-width: 600px) { .recipe-admin-form { grid-template-columns: 1fr; } .recipe-admin-field.full, .recipe-admin-help, .recipe-admin-status { grid-column: 1; } .recipe-admin-controls { grid-template-columns: 1fr; } }
  `;
  document.head.append(style);
}

function createField([name, label, type, required = false]) {
  const wrapper = document.createElement("label");
  wrapper.className = `recipe-admin-field${["textarea", "list"].includes(type) ? " full" : ""}`;
  wrapper.htmlFor = `recipe-admin-${name}`;
  wrapper.append(document.createTextNode(label));

  let input;
  if (type === "textarea" || type === "list") {
    input = document.createElement("textarea");
    if (type === "list") input.placeholder = "Escribe un elemento por línea";
  } else if (type === "select" || type === "novelty") {
    input = document.createElement("select");
    const options = type === "select"
      ? [["", "Selecciona una duración"], ["<30 minutos", "<30 minutos"], ["entre 30 - 60 minutos", "entre 30 - 60 minutos"], [">1 hora", ">1 hora"], [">1 día", ">1 día"]]
      : [["", "Selecciona una opción"], ["No", "No"], ["Sí", "Sí"]];
    options.forEach(([value, text]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = text;
      input.append(option);
    });
  } else {
    input = document.createElement("input");
    input.type = type;
    if (type === "number") input.min = "1";
    if (type === "url") input.placeholder = "https://…";
  }
  input.id = `recipe-admin-${name}`;
  input.name = name;
  input.required = required;
  wrapper.append(input);
  return wrapper;
}

function createRecipeForm({ mode, onSubmit }) {
  const form = document.createElement("form");
  form.className = "recipe-admin-form";
  form.hidden = true;
  fields.forEach((field) => form.append(createField(field)));

  const help = document.createElement("p");
  help.className = "recipe-admin-help";
  help.textContent = "Las listas se editan con un elemento por línea. Los campos que dejes vacíos se guardarán vacíos.";

  const status = document.createElement("p");
  status.className = "recipe-admin-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  const actions = document.createElement("div");
  actions.className = "recipe-admin-field full";
  const submit = document.createElement("button");
  submit.className = "button button-primary";
  submit.type = "submit";
  submit.textContent = mode === "edit" ? "Guardar cambios en Firebase" : "Guardar receta en Firebase";
  actions.append(submit);
  form.append(help, status, actions);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    await onSubmit({ form, status, submit });
  });
  return form;
}

function readRecipe(form) {
  const recipe = {};
  fields.forEach(([name, , type]) => {
    const value = form.elements.namedItem(name).value.trim();
    if (type === "list") recipe[name] = value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    else if (type === "number") recipe[name] = value ? Number(value) : null;
    else recipe[name] = value;
  });
  return recipe;
}

function setFormValues(form, recipe) {
  fields.forEach(([name, , type]) => {
    const input = form.elements.namedItem(name);
    let value = recipe[name];
    if (name === "tiempoMinutos") value = recipe.tiempoMinutos || recipe.duracion || "";
    if (type === "list") input.value = Array.isArray(value) ? value.join("\n") : value ? String(value) : "";
    else input.value = value === null || value === undefined ? "" : String(value);
  });
}

function setStatus(status, state, message) {
  status.dataset.state = state;
  status.textContent = message;
}

function setupRecipeAdmin() {
  const dashboard = document.querySelector("#inicio");
  if (!dashboard || !window.FIREBASE_DB) return;
  addStyles();

  const section = document.createElement("section");
  section.className = "recipe-admin panel";
  section.setAttribute("aria-labelledby", "recipe-admin-title");

  const heading = document.createElement("div");
  heading.className = "panel-heading";
  const titleGroup = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = "GESTIONA TU RECETARIO";
  const title = document.createElement("h2");
  title.id = "recipe-admin-title";
  title.textContent = "Añadir o editar recetas";
  titleGroup.append(eyebrow, title);
  heading.append(titleGroup);

  const addToggle = document.createElement("button");
  addToggle.className = "button button-primary recipe-admin-toggle";
  addToggle.type = "button";
  addToggle.setAttribute("aria-expanded", "false");
  addToggle.textContent = "Añadir una receta ＋";

  const addForm = createRecipeForm({
    mode: "add",
    onSubmit: async ({ form, status, submit }) => {
      submit.disabled = true;
      setStatus(status, "", "Guardando receta…");
      const recipe = readRecipe(form);
      try {
        const saved = await addDoc(collection(window.FIREBASE_DB, "recetas"), recipe);
        window.RECETAS = [...(window.RECETAS || []), { id: saved.id, ...recipe }];
        setStatus(status, "success", `Receta «${recipe.name}» guardada. Actualizando el recetario…`);
        window.setTimeout(() => window.location.reload(), 700);
      } catch (error) {
        console.error("No se pudo guardar la receta:", error);
        setStatus(status, "error", "No se pudo guardar. Comprueba la conexión y las reglas de Firestore.");
      } finally {
        submit.disabled = false;
      }
    }
  });
  addToggle.addEventListener("click", () => {
    addForm.hidden = !addForm.hidden;
    addToggle.setAttribute("aria-expanded", String(!addForm.hidden));
    addToggle.textContent = addForm.hidden ? "Añadir una receta ＋" : "Cerrar formulario de alta −";
    if (!addForm.hidden) addForm.querySelector("input")?.focus();
  });

  const editToggle = document.createElement("button");
  editToggle.className = "button button-primary recipe-admin-toggle";
  editToggle.type = "button";
  editToggle.setAttribute("aria-expanded", "false");
  editToggle.textContent = "Editar una receta ✎";

  const editPanel = document.createElement("div");
  editPanel.hidden = true;
  const controls = document.createElement("div");
  controls.className = "recipe-admin-controls";
  const recipeSelect = document.createElement("select");
  recipeSelect.setAttribute("aria-label", "Selecciona una receta para editar");
  const selectPlaceholder = document.createElement("option");
  selectPlaceholder.value = "";
  selectPlaceholder.textContent = "Selecciona una receta…";
  recipeSelect.append(selectPlaceholder);
  const loadButton = document.createElement("button");
  loadButton.className = "button";
  loadButton.type = "button";
  loadButton.textContent = "Cargar receta";
  controls.append(recipeSelect, loadButton);

  const editForm = createRecipeForm({
    mode: "edit",
    onSubmit: async ({ form, status, submit }) => {
      const recipe = (window.RECETAS || []).find((item) => item.id === recipeSelect.value);
      if (!recipe?.id) {
        setStatus(status, "error", "Selecciona una receta válida antes de guardar.");
        return;
      }
      submit.disabled = true;
      setStatus(status, "", "Guardando cambios…");
      const updates = readRecipe(form);
      try {
        await updateDoc(doc(window.FIREBASE_DB, "recetas", recipe.id), updates);
        Object.assign(recipe, updates);
        setStatus(status, "success", `Cambios de «${updates.name}» guardados. Actualizando el recetario…`);
        window.setTimeout(() => window.location.reload(), 700);
      } catch (error) {
        console.error("No se pudieron actualizar los cambios de la receta:", error);
        setStatus(status, "error", "No se pudieron guardar los cambios. Comprueba la conexión y las reglas de actualización de Firestore.");
      } finally {
        submit.disabled = false;
      }
    }
  });

  function refreshRecipeOptions() {
    const selectedId = recipeSelect.value;
    recipeSelect.replaceChildren(selectPlaceholder);
    (window.RECETAS || []).forEach((recipe) => {
      if (!recipe.id) return;
      const option = document.createElement("option");
      option.value = recipe.id;
      option.textContent = recipe.name || "Receta sin nombre";
      recipeSelect.append(option);
    });
    if ([...recipeSelect.options].some((option) => option.value === selectedId)) recipeSelect.value = selectedId;
  }

  loadButton.addEventListener("click", () => {
    const recipe = (window.RECETAS || []).find((item) => item.id === recipeSelect.value);
    if (!recipe) {
      recipeSelect.focus();
      return;
    }
    setFormValues(editForm, recipe);
    editForm.hidden = false;
    const status = editForm.querySelector(".recipe-admin-status");
    setStatus(status, "", `Editando «${recipe.name}». Los cambios se guardarán en Firestore.`);
    editForm.querySelector("input")?.focus();
  });

  recipeSelect.addEventListener("change", () => {
    editForm.hidden = true;
    editForm.reset();
  });
  editToggle.addEventListener("click", () => {
    editPanel.hidden = !editPanel.hidden;
    editToggle.setAttribute("aria-expanded", String(!editPanel.hidden));
    editToggle.textContent = editPanel.hidden ? "Editar una receta ✎" : "Cerrar edición −";
    if (!editPanel.hidden) {
      refreshRecipeOptions();
      recipeSelect.focus();
    }
  });

  editPanel.append(controls, editForm);
  section.append(heading, addToggle, addForm, editToggle, editPanel);
  dashboard.insertBefore(section, dashboard.querySelector(".footer-note"));
}

setupRecipeAdmin();
