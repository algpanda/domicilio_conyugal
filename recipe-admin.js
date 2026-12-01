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
    .recipe-admin-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
    .recipe-admin-field { display: grid; gap: 6px; color: #536354; font-size: 12px; font-weight: 600; }
    .recipe-admin-field.full { grid-column: 1 / -1; }
    .recipe-admin-field input, .recipe-admin-field textarea, .recipe-admin-field select { width: 100%; min-height: 42px; padding: 10px 12px; color: #263d32; border: 1px solid #dedfd5; border-radius: 9px; background: #fffefa; font: inherit; font-weight: 400; box-sizing: border-box; }
    .recipe-admin-field textarea { min-height: 92px; resize: vertical; }
    .recipe-admin-field input:focus, .recipe-admin-field textarea:focus, .recipe-admin-field select:focus { outline: 2px solid #7d9a7e; outline-offset: 1px; }
    .recipe-admin-help, .recipe-admin-status { grid-column: 1 / -1; margin: 0; color: #7b827a; font-size: 12px; line-height: 1.6; }
    .recipe-admin-status[data-state="error"] { color: #b44545; }
    .recipe-admin-status[data-state="success"] { color: #426a49; }
    .recipe-admin-form[hidden] { display: none; }
    .recipe-edit-dialog { width: min(760px, calc(100% - 28px)); max-width: none; max-height: 90vh; overflow-y: auto; padding: 24px; border: 1px solid #eeece4; border-radius: 16px; background: #fffefa; color: #263d32; }
    .recipe-edit-dialog::backdrop { background: #1d2c24cc; backdrop-filter: blur(3px); }
    .recipe-edit-dialog-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
    .recipe-edit-dialog-header h2 { margin: 0; color: #344c3b; font-size: 20px; }
    .recipe-edit-close { border: 0; background: transparent; color: #536354; font-size: 26px; cursor: pointer; }
    .recipe-edit-dialog .recipe-admin-form { margin-top: 0; }
    .recipe-edit-trigger { margin-top: 18px; }
    @media (max-width: 600px) { .recipe-admin-form { grid-template-columns: 1fr; } .recipe-admin-field.full, .recipe-admin-help, .recipe-admin-status { grid-column: 1; } .recipe-edit-dialog { padding: 18px; } }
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
  if (mode === "edit") form.hidden = false;
  else form.hidden = true;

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
    const value = name === "tiempoMinutos" ? recipe.tiempoMinutos || recipe.duracion || "" : recipe[name];
    if (type === "list") input.value = Array.isArray(value) ? value.join("\n") : value ? String(value) : "";
    else input.value = value === null || value === undefined ? "" : String(value);
  });
}

function setStatus(status, state, message) {
  status.dataset.state = state;
  status.textContent = message;
}

function setupRecipeEditor() {
  const dialog = document.createElement("dialog");
  dialog.id = "recipe-edit-dialog";
  dialog.className = "recipe-edit-dialog";
  dialog.setAttribute("aria-labelledby", "recipe-edit-title");

  const header = document.createElement("div");
  header.className = "recipe-edit-dialog-header";
  const title = document.createElement("h2");
  title.id = "recipe-edit-title";
  title.textContent = "Editar receta";
  const close = document.createElement("button");
  close.className = "recipe-edit-close";
  close.type = "button";
  close.setAttribute("aria-label", "Cerrar edición");
  close.textContent = "×";
  close.addEventListener("click", () => dialog.close());
  header.append(title, close);

  let activeRecipe = null;
  const form = createRecipeForm({
    mode: "edit",
    onSubmit: async ({ form, status, submit }) => {
      if (!activeRecipe?.id) {
        setStatus(status, "error", "No se encontró el identificador de esta receta en Firestore.");
        return;
      }
      submit.disabled = true;
      setStatus(status, "", "Guardando cambios…");
      const updates = readRecipe(form);
      try {
        await updateDoc(doc(window.FIREBASE_DB, "recetas", activeRecipe.id), updates);
        Object.assign(activeRecipe, updates);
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

  dialog.append(header, form);
  document.body.append(dialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  document.addEventListener("recipe:edit", (event) => {
    const recipe = (window.RECETAS || []).find((item) => item.id === event.detail?.recipeId);
    if (!recipe) return;

    activeRecipe = recipe;
    form.hidden = false;
    setFormValues(form, recipe);
    const status = form.querySelector(".recipe-admin-status");
    setStatus(status, "", `Editando «${recipe.name}». Los cambios se guardarán en Firestore.`);

    const detailsDialog = document.querySelector("#recipe-details-dialog");
    if (detailsDialog?.open) detailsDialog.close();

    window.requestAnimationFrame(() => {
      if (!dialog.open) dialog.showModal();
      form.querySelector("input")?.focus();
    });
  });
}

function setupRecipeAdmin() {
  const dashboard = document.querySelector("#inicio");
  if (!dashboard || !window.FIREBASE_DB) return;
  addStyles();
  setupRecipeEditor();

  const section = document.createElement("section");
  section.className = "recipe-admin panel";
  section.setAttribute("aria-labelledby", "recipe-admin-title");

  const heading = document.createElement("div");
  heading.className = "panel-heading";
  const titleGroup = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = "AMPLÍA TU RECETARIO";
  const title = document.createElement("h2");
  title.id = "recipe-admin-title";
  title.textContent = "Añadir una receta";
  titleGroup.append(eyebrow, title);
  heading.append(titleGroup);

  const form = createRecipeForm({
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

  const toggle = document.createElement("button");
  toggle.className = "button button-primary recipe-admin-toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  toggle.textContent = "Abrir formulario  ＋";
  toggle.addEventListener("click", () => {
    form.hidden = !form.hidden;
    toggle.setAttribute("aria-expanded", String(!form.hidden));
    toggle.textContent = form.hidden ? "Abrir formulario  ＋" : "Cerrar formulario  −";
    if (!form.hidden) form.querySelector("input")?.focus();
  });

  section.append(heading, toggle, form);
  dashboard.insertBefore(section, dashboard.querySelector(".footer-note"));
}

setupRecipeAdmin();
