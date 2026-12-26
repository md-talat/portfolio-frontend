const searchInput = document.getElementById("q");
const categorySearch = document.getElementById("cq");
const categoryInput = document.getElementById("pick");
const titleInput = document.getElementById("title");
const coverInput = document.getElementById("cover");
const bodyBox = document.getElementById("body");
const editor = document.getElementById("editor");
const reader = document.getElementById("reader");

let categories = [];
let activeCategory = "";
let pickedCategory = "";
let coverImage = "";
let currentPost = null;
let editingId = null;
let searchTimer;

// ===== Helpers =====
async function api(path, method, body) {
  const response = await fetch("/api/" + path, {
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

// Remove anything unsafe from article HTML
function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");

  doc.querySelectorAll("script, style, iframe, object, embed, form, meta, link").forEach(function (node) {
    node.remove();
  });

  doc.querySelectorAll("*").forEach(function (node) {
    Array.from(node.attributes).forEach(function (attribute) {
      if (attribute.name.startsWith("on") || /^\s*javascript:/i.test(attribute.value)) {
        node.removeAttribute(attribute.name);
      }
    });
  });

  return doc.body.innerHTML;
}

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
    showSidebarCategories();
    loadPosts();
  }

  addCategoryButton(box, "All", "", activeCategory, choose);
  matchingCategories(categorySearch.value).forEach(function (name) {
    addCategoryButton(box, name, name, activeCategory, choose);
  });
}

function showEditorCategories() {
  const box = document.getElementById("picks");
  const typed = categoryInput.value.trim();
  box.innerHTML = "";

  function choose(value) {
    pickedCategory = value;
    if (!categories.includes(value)) {
      categories.push(value);
    }
    categoryInput.value = "";
    showEditorCategories();
  }

  if (typed && !categories.includes(typed)) {
    addCategoryButton(box, "+ Create “" + typed + "”", typed, pickedCategory, choose);
  }
  matchingCategories(typed).forEach(function (name) {
    addCategoryButton(box, name, name, pickedCategory, choose);
  });

  categoryInput.placeholder = pickedCategory ? "Category: " + pickedCategory : "Search or type a new category";
}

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

    list.innerHTML = "";
    data.posts.forEach(function (post) {
      list.appendChild(createCard(post, false));
    });
    if (data.posts.length === 0) {
      list.textContent = "No articles found.";
    }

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
  pickedCategory = post ? post.category : "";
  coverImage = post ? post.cover || "" : "";
  titleInput.value = post ? post.title : "";
  bodyBox.innerHTML = post ? cleanHtml(post.body) : "";
  coverInput.value = "";
  categoryInput.value = "";
  showEditorCategories();
  editor.showModal();
}

async function savePost() {
  const title = titleInput.value.trim();
  const text = bodyBox.innerText.trim();

  if (!title || !text || !pickedCategory) {
    alert("Add a title, a category and some text.");
    return;
  }

  const post = { title: title, category: pickedCategory, cover: coverImage, body: bodyBox.innerHTML, text: text };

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

  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / image.width);
  const canvas = document.createElement("canvas");
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  coverImage = canvas.toDataURL("image/jpeg", 0.75);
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
categoryInput.addEventListener("input", showEditorCategories);
coverInput.addEventListener("change", resizeCover);

searchInput.addEventListener("input", function () {
  clearTimeout(searchTimer);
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

loadPosts();
