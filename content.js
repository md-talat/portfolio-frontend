const searchInput = document.getElementById("q");
const categorySearch = document.getElementById("cq");
const categorySelect = document.getElementById("category");
const newCategory = document.getElementById("pick");
const typeSelect = document.getElementById("type");
const titleInput = document.getElementById("title");
const coverInput = document.getElementById("cover");
const bodyBox = document.getElementById("body");
const editor = document.getElementById("editor");
const reader = document.getElementById("reader");

let categories = [];
let activeCategory = "";
let projectCategories = [];
let projectCategory = "";
let projectList = [];
let coverImage = "";
let currentPost = null;
let editingId = null;
let searchTimer;
let isAdmin = false;
let allPosts = [];
let page = 1;
let postLimit = 4; // phone and tablet: articles shown
let projectLimit = 5; // phone and tablet: projects shown

// ===== Helpers =====
async function api(path, method, body) {
  const response = await fetch("api/" + path, {
    method: method || "GET",
    body: body && JSON.stringify(body)
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json();
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className || "";
  element.textContent = text || "";
  return element;
}

// Keep only the formatting (headings, bold, lists...). Colors, fonts and other
// styles from Word, Notion or VS Code are removed, and so is anything unsafe.
const KEEP_TAGS = ["P", "DIV", "BR", "H2", "H3", "H4", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "A", "UL", "OL", "LI",
  "BLOCKQUOTE", "PRE", "CODE", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "SUB", "SUP", "HR"];

function copyClean(from, to) {
  from.childNodes.forEach(function (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      to.append(node.textContent.replace(/\u00a0/g, " "));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || /^(SCRIPT|STYLE|TITLE|IFRAME|OBJECT)$/.test(node.tagName)) return;

    let tag = node.tagName === "H1" ? "H2" : node.tagName;
    const style = node.style || {};
    if (tag === "SPAN" && (style.fontWeight === "bold" || Number(style.fontWeight) >= 600)) tag = "B";
    else if (tag === "SPAN" && style.fontStyle === "italic") tag = "I";
    else if (tag === "B" && style.fontWeight === "normal") tag = "SPAN"; // Google Docs wrapper

    if (!KEEP_TAGS.includes(tag)) {
      copyClean(node, to); // keep the text, drop the tag
      return;
    }
    const element = document.createElement(tag);
    const link = node.getAttribute("href");
    if (tag === "A" && /^(https?:|mailto:)/i.test(link || "")) element.href = link;
    const align = style.textAlign || node.getAttribute("align");
    if (["center", "right", "justify"].includes(align)) element.style.textAlign = align;
    copyClean(node, element);
    to.append(element);
  });
}

function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const result = document.createElement("div");
  copyClean(doc.body, result);
  return result.innerHTML;
}

// Paste into the article box with clean formatting
bodyBox.addEventListener("paste", function (event) {
  event.preventDefault();
  let html = event.clipboardData.getData("text/html");
  if (!html) {
    const lines = event.clipboardData.getData("text/plain").split(/\r?\n/);
    const holder = document.createElement("div");
    lines.forEach(function (line) {
      const paragraph = document.createElement(lines.length > 1 ? "p" : "span");
      paragraph.textContent = line;
      if (!line) paragraph.innerHTML = "<br>";
      holder.append(paragraph);
    });
    html = holder.innerHTML;
  }
  document.execCommand("insertHTML", false, cleanHtml(html));
});

// ===== Categories =====
function addCategoryButton(box, label, value, selected, onChoose) {
  const button = createElement("button", value === selected ? "on" : "", label);
  button.type = "button";
  button.addEventListener("click", function () {
    onChoose(value);
  });
  box.appendChild(button);
}

function matchingCategories(text) {
  return categories.filter(function (name) {
    return name.toLowerCase().includes(text.trim().toLowerCase());
  });
}

function showSidebarCategories() {
  const box = document.getElementById("cats");
  box.innerHTML = "";

  function choose(value) {
    activeCategory = value;
    postLimit = 4;
    showSidebarCategories();
    loadPosts();
  }

  addCategoryButton(box, "All", "", activeCategory, choose);
  matchingCategories(categorySearch.value).forEach(function (name) {
    addCategoryButton(box, name, name, activeCategory, choose);
    if (isAdmin && name !== "Uncategorized") {
      box.appendChild(deleteButton("Delete category “" + name + "”? Its articles stay, as Uncategorized.", "categories/" + encodeURIComponent(name) + "?kind=posts", function () {
        activeCategory = "";
      }));
    }
  });
}

// ===== Dropdown with our own colors =====
function makeDropdown(select) {
  const box = createElement("div", "dd");
  const button = createElement("button", "dd-btn");
  const list = createElement("div", "dd-list");
  button.type = "button";
  list.hidden = true;
  box.append(button, list);
  select.after(box);
  select.hidden = true;

  select.refresh = function () {
    button.textContent = select.selectedOptions[0] ? select.selectedOptions[0].text : "";
    list.innerHTML = "";
    Array.from(select.options).forEach(function (option) {
      const item = createElement("button", option.selected ? "on" : "", option.text);
      item.type = "button";
      item.addEventListener("click", function () {
        select.value = option.value;
        list.hidden = true;
        select.refresh();
      });
      list.appendChild(item);
    });
  };

  button.addEventListener("click", function () {
    list.hidden = !list.hidden;
  });
  document.addEventListener("click", function (event) {
    if (!box.contains(event.target)) list.hidden = true;
  });
  select.refresh();
}

function fillSelect(select, names, selected) {
  select.innerHTML = "";
  names.forEach(function (name) {
    select.add(new Option(name, name));
  });
  select.value = names.includes(selected) ? selected : names[0];
  if (select.refresh) select.refresh();
}

// ===== Project categories =====
function showProjectList() {
  const side = document.getElementById("pcats");
  side.innerHTML = "";

  function choose(value) {
    projectCategory = value;
    projectLimit = 5;
    showProjectList();
  }

  addCategoryButton(side, "All", "", projectCategory, choose);
  projectCategories.forEach(function (name) {
    addCategoryButton(side, name, name, projectCategory, choose);
    side.appendChild(deleteButton("Delete category “" + name + "”? Its projects stay, under All.", "categories/" + encodeURIComponent(name) + "?kind=projects", function () {
      projectCategory = "";
    }));
  });

  const box = document.getElementById("plist");
  box.innerHTML = "";
  const matching = projectList.filter(function (project) {
    return !projectCategory || project.type === projectCategory;
  });
  const shown = smallScreen.matches ? matching.slice(0, projectLimit) : matching;
  document.getElementById("pmore").hidden = shown.length === matching.length;

  shown.forEach(function (project) {
    const row = createElement("div", "row");
    const name = createElement("button", "open");
    name.type = "button";
    name.append(createElement("b", "", project.name), createElement("small", "", " · " + project.type));
    row.append(name, adminControls("projects", project));

    // a click anywhere on the row (except the switch and Delete) opens the details
    row.addEventListener("click", function (event) {
      if (!event.target.closest(".controls")) showProject(project);
    });
    box.appendChild(row);
  });
}

// The same popup as on the home page
function showProject(project) {
  const figure = document.createElement("figure");
  const picture = document.createElement("img");
  picture.src = project.cover;
  figure.appendChild(picture);
  figure.project = {
    title: project.title,
    description: project.description,
    tools: JSON.parse(project.tools).map(function (logo) {
      return { logo: logo, name: toolNames[logo] };
    })
  };
  window.openProject(figure);
}

// "New category" boxes in the two sidebars
function setupAddCategory(inputId, buttonId, kind) {
  const input = document.getElementById(inputId);

  async function add() {
    const name = input.value.trim();
    if (!name) return;
    try {
      await api("categories", "POST", { kind: kind, name: name });
      input.value = "";
      loadPosts();
      loadProjects();
    } catch (error) {
      alert("Not added: " + error.message);
    }
  }

  document.getElementById(buttonId).addEventListener("click", add);
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter") add();
  });
}

// ===== Admin controls =====
function deleteButton(question, path, after) {
  const button = createElement("button", "del", "Delete");
  button.type = "button";
  button.addEventListener("click", async function (event) {
    event.stopPropagation();
    if (!confirm(question)) return;
    try {
      await api(path, "DELETE");
      if (after) after();
      loadPosts();
      loadProjects();
    } catch (error) {
      alert("Not deleted: " + error.message);
    }
  });
  return button;
}

// Public / private switch plus delete button
function adminControls(kind, item) {
  const row = createElement("div", "controls");
  const label = createElement("label", "switch");
  const input = createElement("input");
  input.type = "checkbox";
  input.checked = !!item.public;
  const text = createElement("span", "", item.public ? "Public" : "Private");

  input.addEventListener("change", async function () {
    try {
      await api(kind + "/" + item.id, "PATCH", { public: input.checked });
      item.public = input.checked ? 1 : 0;
      text.textContent = input.checked ? "Public" : "Private";
    } catch (error) {
      input.checked = !input.checked;
      alert("Not changed: " + error.message);
    }
  });
  label.append(input, createElement("i"), text);
  label.addEventListener("click", function (event) {
    event.stopPropagation();
  });
  row.append(label, deleteButton("Delete “" + (item.title || item.name) + "”?", kind + "/" + item.id));
  return row;
}

async function loadProjects() {
  if (!isAdmin) return;
  projectList = await api("projects");
  projectCategories = await api("categories?kind=projects");
  showProjectList();
}

// 4 rows on each page
function showPage() {
  const list = document.getElementById("posts");
  const columns = getComputedStyle(list).gridTemplateColumns.split(" ").length;
  const size = columns * 4;
  const pageCount = Math.ceil(allPosts.length / size);
  page = Math.min(page, pageCount || 1);

  // phone and tablet use Show More, PC uses page numbers
  const shown = smallScreen.matches ? allPosts.slice(0, postLimit) : allPosts.slice((page - 1) * size, page * size);
  document.getElementById("amore").hidden = !smallScreen.matches || allPosts.length <= postLimit;

  list.innerHTML = "";
  shown.forEach(function (post) {
    list.appendChild(createCard(post, false));
  });
  if (allPosts.length === 0) list.textContent = "No articles found.";
  drawPager(document.getElementById("pager"), smallScreen.matches ? 0 : pageCount, page, function (next) {
    page = next;
    showPage();
    document.getElementById("content").scrollIntoView();
  });
}

// Show More: only the new items should animate
function showMore(boxId, draw) {
  const box = document.getElementById(boxId);
  const before = box.children.length;
  draw();
  Array.from(box.children).slice(0, before).forEach(function (item) {
    item.style.animation = "none";
  });
}

document.getElementById("amore").addEventListener("click", function () {
  postLimit += 4;
  showMore("posts", showPage);
});
document.getElementById("pmore").addEventListener("click", function () {
  projectLimit += 5;
  showMore("plist", showProjectList);
});
smallScreen.addEventListener("change", function () {
  showPage();
  if (isAdmin) showProjectList();
});

// ===== Article list =====
function createCard(post, isSmall) {
  const card = createElement("div", isSmall ? "post mini" : "post");
  let picture;

  if (post.cover) {
    picture = createElement("img");
    picture.src = post.cover;
    picture.alt = "";
  } else {
    picture = createElement("div", "ph");
  }

  const info = createElement("div");
  info.appendChild(createElement("small", "", formatDate(post.created) + " · " + post.category));
  info.appendChild(createElement("h4", "", post.title));
  if (!isSmall) {
    info.appendChild(createElement("p", "", post.excerpt));
  }

  if (!isSmall && isAdmin) info.appendChild(adminControls("posts", post));
  card.append(picture, info);
  card.addEventListener("click", function () {
    openPost(post.id);
  });
  return card;
}

async function loadPosts() {
  const list = document.getElementById("posts");

  try {
    const query = searchInput.value;
    const data = await api("posts?" + new URLSearchParams({ q: query, cat: activeCategory }));

    categories = data.categories;
    showSidebarCategories();

    allPosts = data.posts;
    showPage();

    if (!query && !activeCategory) {
      const recent = document.getElementById("recent");
      recent.innerHTML = "";
      data.posts.slice(0, 3).forEach(function (post) {
        recent.appendChild(createCard(post, true));
      });
    }
  } catch (error) {
    list.textContent = "Articles need the server running. See README.";
  }
}

// ===== Read, write and delete =====
async function openPost(id) {
  currentPost = await api("posts/" + id);

  const image = document.getElementById("rimg");
  image.src = currentPost.cover || "";
  image.hidden = !currentPost.cover;

  document.getElementById("rtitle").textContent = currentPost.title;
  document.getElementById("rmeta").textContent = formatDate(currentPost.created) + " · " + currentPost.category;
  document.getElementById("rbody").innerHTML = cleanHtml(currentPost.body);
  reader.showModal();
}

function openEditor(post) {
  editingId = post ? post.id : null;
  document.getElementById("visibility").value = post && !post.public ? "0" : "1";
  coverImage = post ? post.cover || "" : "";
  titleInput.value = post ? post.title : "";
  bodyBox.innerHTML = post ? cleanHtml(post.body) : "";
  coverInput.value = "";
  newCategory.value = "";

  // oldest category is selected for a new article
  let names = categories.length ? categories.slice() : ["Uncategorized"];
  if (post && !names.includes(post.category)) names.push(post.category);
  fillSelect(categorySelect, names, post && post.category);
  document.getElementById("visibility").refresh();
  editor.showModal();
}

async function savePost() {
  const title = titleInput.value.trim();
  const text = bodyBox.innerText.trim();

  const category = newCategory.value.trim() || categorySelect.value;

  if (!title || !text) {
    alert("Add a title and some text.");
    return;
  }

  const post = { title: title, category: category, cover: coverImage, body: bodyBox.innerHTML, text: text, public: document.getElementById("visibility").value === "1" };

  try {
    if (editingId) {
      await api("posts/" + editingId, "PUT", post);
    } else {
      await api("posts", "POST", post);
    }
    editor.close();
    loadPosts();
  } catch (error) {
    alert("Not saved: " + error.message);
  }
}

async function deletePost() {
  if (!confirm("Delete this article?")) {
    return;
  }
  await api("posts/" + currentPost.id, "DELETE");
  reader.close();
  loadPosts();
}

// Make the cover photo smaller (1000px wide at most)
async function resizeCover() {
  const file = coverInput.files[0];
  if (!file) {
    return;
  }

  coverImage = await shrinkImage(file);
}

async function shrinkImage(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / image.width);
  const canvas = document.createElement("canvas");
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

// ===== Text editor buttons =====
const tools = [
  ["B", "bold"], ["I", "italic"], ["U", "underline"], ["S", "strikeThrough"],
  ["H2", "formatBlock", "h2"], ["H3", "formatBlock", "h3"], ["¶", "formatBlock", "p"],
  ["• List", "insertUnorderedList"], ["1. List", "insertOrderedList"],
  ["Left", "justifyLeft"], ["Center", "justifyCenter"], ["Right", "justifyRight"], ["Justify", "justifyFull"],
  ["Link", "createLink"], ["Undo", "undo"], ["Redo", "redo"]
];

tools.forEach(function (tool) {
  const label = tool[0];
  const command = tool[1];
  const button = createElement("button", "", label);
  button.type = "button";

  button.addEventListener("mousedown", function (event) {
    event.preventDefault(); // keeps the selected text
    const value = command === "createLink" ? prompt("Link URL") : tool[2];
    if (value !== null) {
      document.execCommand(command, false, value);
    }
  });

  document.getElementById("tools").appendChild(button);
});

// ===== Events =====
categorySearch.addEventListener("input", showSidebarCategories);
setupAddCategory("addpost", "addpostbtn", "posts");
setupAddCategory("addproject", "addprojectbtn", "projects");
["visibility", "pvisibility"].forEach(function (id) {
  makeDropdown(document.getElementById(id));
});
makeDropdown(categorySelect);
makeDropdown(typeSelect);
coverInput.addEventListener("change", resizeCover);

searchInput.addEventListener("input", function () {
  clearTimeout(searchTimer);
  postLimit = 4;
  searchTimer = setTimeout(loadPosts, 300);
});

document.getElementById("new").addEventListener("click", function () {
  openEditor(null);
});
document.getElementById("edit").addEventListener("click", function () {
  reader.close();
  openEditor(currentPost);
});
document.getElementById("del").addEventListener("click", deletePost);
document.getElementById("post").addEventListener("click", savePost);

document.querySelectorAll("[data-close]").forEach(function (button) {
  button.addEventListener("click", function () {
    button.closest("dialog").close();
  });
});

// ===== Login =====
async function checkLogin() {
  try {
    isAdmin = (await api("me")).admin;
  } catch (error) {
    isAdmin = false;
  }
  document.getElementById("login").hidden = isAdmin;
  ["new", "newproject", "logout", "mine", "edit", "del"].forEach(function (id) {
    document.getElementById(id).hidden = !isAdmin;
  });
  document.querySelector("aside .addcat").hidden = !isAdmin;
  loadPosts();
  loadProjects();
}

document.getElementById("login").addEventListener("click", function () {
  document.getElementById("loginbox").showModal();
});

document.getElementById("loginform").addEventListener("submit", async function (event) {
  event.preventDefault();
  const form = event.target;
  try {
    await api("login", "POST", { user: form.user.value, pass: form.pass.value });
    form.reset();
    document.getElementById("loginerror").textContent = "";
    document.getElementById("loginbox").close();
    checkLogin();
  } catch (error) {
    document.getElementById("loginerror").textContent = "Wrong username or password";
  }
});

document.getElementById("logout").addEventListener("click", async function () {
  await api("logout", "POST");
  checkLogin();
});

// ===== New project =====
Object.keys(toolNames).forEach(function (logo) {
  const label = createElement("label");
  label.innerHTML = '<input type="checkbox" value="' + logo + '"><img src="assets/logos/' + logo + '.png" alt="">' + toolNames[logo];
  document.getElementById("toolpick").appendChild(label);
});

document.getElementById("newproject").addEventListener("click", function () {
  document.getElementById("projectform").reset();
  fillSelect(typeSelect, ["All"].concat(projectCategories), "All");
  document.getElementById("pvisibility").refresh();
  document.getElementById("pform").showModal();
});

document.getElementById("projectform").addEventListener("submit", async function (event) {
  event.preventDefault();
  const form = event.target;
  try {
    await api("projects", "POST", {
      name: form.elements.name.value,
      type: document.getElementById("newtype").value.trim() || typeSelect.value,
      title: form.elements.title.value,
      description: form.elements.description.value,
      cover: await shrinkImage(document.getElementById("pcover").files[0]),
      tools: Array.from(form.querySelectorAll("#toolpick input:checked"), (input) => input.value),
      public: form.elements.visibility.value === "1"
    });
    form.reset();
    document.getElementById("pform").close();
    loadProjects();
    alert("Project posted.");
  } catch (error) {
    alert("Not saved: " + error.message);
  }
});

// Redraw only when the width changes (phones also "resize" while scrolling)
let pageWidth = window.innerWidth;
window.addEventListener("resize", function () {
  if (window.innerWidth === pageWidth) return;
  pageWidth = window.innerWidth;
  showPage();
});
checkLogin();
