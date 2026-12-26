// ===== Side menu =====
const header = document.querySelector("header");
const menuButton = document.getElementById("menu");

function setMenu(isOpen) {
  header.classList.toggle("open", isOpen);
  if (menuButton) {
    menuButton.setAttribute("aria-expanded", isOpen);
  }
}

if (menuButton) {
  menuButton.addEventListener("click", function () {
    setMenu(!header.classList.contains("open"));
  });

  // Click on the blurred area closes the menu
  header.addEventListener("click", function (event) {
    if (event.target === header && event.clientY > header.offsetHeight) {
      setMenu(false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      setMenu(false);
    }
  });
}

document.querySelectorAll("nav a").forEach(function (link) {
  link.addEventListener("click", function () {
    setMenu(false);
  });
});

// ===== Highlight the current section in the navbar =====
function updateNavbar() {
  let currentId = "home";

  document.querySelectorAll("section").forEach(function (section) {
    if (section.getBoundingClientRect().top < window.innerHeight * 0.4) {
      currentId = section.id;
    }
  });

  if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 5) {
    currentId = "contact";
  }

  document.querySelectorAll("nav a").forEach(function (link) {
    link.classList.toggle("on", link.hash === "#" + currentId);
  });
}

if (document.getElementById("home")) {
  window.addEventListener("scroll", updateNavbar);
  updateNavbar();
}

// ===== Fade animation =====
const fadeObserver = new IntersectionObserver(
  function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
        fadeObserver.unobserve(entry.target); // animate only once
      }
    });
  },
  { threshold: 0.05 }
);

document.querySelectorAll(".fade").forEach(function (element) {
  fadeObserver.observe(element);
});

// ===== Skill circles =====
const skills = [
  { name: "HTML", percent: 95, logo: "html" },
  { name: "CSS", percent: 75, logo: "css" },
  { name: "JavaScript", percent: 65, logo: "js" },
  { name: "PowerPoint", percent: 90, logo: "powerpoint" },
  { name: "Canva", percent: 80, logo: "canva" },
  { name: "Premiere Pro", percent: 70, logo: "premiere" },
  { name: "After Effects", percent: 70, logo: "aftereffects" }
];

function animateCircle(circle, label, percent) {
  let startTime = null;

  function step(time) {
    if (startTime === null) {
      startTime = time;
    }
    const progress = Math.min((time - startTime) / 1500, 1);
    const value = Math.round(percent * progress);

    circle.style.setProperty("--p", value);
    label.textContent = value + "%";

    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

const rings = document.getElementById("rings");

if (rings) {
  skills.forEach(function (skill) {
    const box = document.createElement("div");
    box.innerHTML =
      '<div class="ring"><b><img src="assets/logos/' + skill.logo + '.png" alt=""></b></div>' +
      "<strong>0%</strong>" +
      skill.name;
    rings.appendChild(box);

    const observer = new IntersectionObserver(
      function (entries) {
        if (entries[0].isIntersecting) {
          observer.disconnect();
          animateCircle(box.querySelector(".ring"), box.querySelector("strong"), skill.percent);
        }
      },
      { threshold: 0.6 }
    );
    observer.observe(box);
  });
}

// ===== Page numbers (also used by the Content page) =====
function drawPager(box, pageCount, current, onChoose) {
  box.innerHTML = "";
  if (pageCount < 2) return;
  for (let page = 1; page <= pageCount; page++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = page;
    button.className = page === current ? "on" : "";
    button.addEventListener("click", function () {
      onChoose(page);
    });
    box.appendChild(button);
  }
}

// ===== Project filter, page numbers and Show More =====
const gallery = document.querySelector("#projects .grid");
const tabs = document.querySelector("#projects .tabs");
const smallScreen = window.matchMedia("(max-width: 1024px), (pointer: coarse)");
let filter = "All";
let projectPage = 1;
let showAll = false;

function renderGallery() {
  const figures = Array.from(gallery.querySelectorAll("figure"));
  const matching = figures.filter(function (figure) {
    return filter === "All" || figure.dataset.t === filter;
  });
  const pageCount = Math.ceil(matching.length / 6);
  projectPage = Math.min(projectPage, pageCount || 1);
  const start = smallScreen.matches ? 0 : (projectPage - 1) * 6;
  const end = smallScreen.matches && showAll ? matching.length : start + 6;
  const visible = matching.slice(start, end);

  // PC: keep the height of two rows, even if a page has fewer projects
  gallery.style.minHeight = "";
  if (!smallScreen.matches && pageCount > 1) {
    figures.forEach(function (figure) {
      figure.hidden = !matching.slice(0, 6).includes(figure);
    });
    gallery.style.minHeight = gallery.offsetHeight + "px";
  }

  figures.forEach(function (figure) {
    figure.hidden = !visible.includes(figure);
  });
  document.getElementById("more").hidden = !smallScreen.matches || showAll || matching.length <= 6;
  drawPager(document.getElementById("ppager"), smallScreen.matches ? 0 : pageCount, projectPage, function (page) {
    const forward = page > projectPage;
    projectPage = page;
    swipeGallery(forward);
  });
}

// The old page moves out while the new page moves in
function swipeGallery(forward) {
  gallery.parentElement.querySelectorAll(".ghost").forEach(function (old) {
    old.remove();
  });

  // a copy of the old page that stays on top while it leaves
  const ghost = gallery.cloneNode(true);
  ghost.classList.add("ghost");
  ghost.style.top = gallery.offsetTop + "px";
  ghost.style.left = gallery.offsetLeft + "px";
  ghost.style.width = gallery.offsetWidth + "px";
  gallery.after(ghost);
  renderGallery();

  const distance = forward ? 100 : -100;
  const timing = { duration: 700, easing: "ease-in-out" };
  gallery.animate(
    [{ transform: "translateX(" + distance + "%)", opacity: 0 }, { transform: "none", opacity: 1 }],
    timing
  );
  ghost.animate(
    [{ transform: "none", opacity: 1 }, { transform: "translateX(" + -distance + "%)", opacity: 0 }],
    { duration: 700, easing: "ease-in-out", fill: "forwards" }
  ).onfinish = function () {
    ghost.remove();
  };
}

// Projects from the database. Without a server, the 6 projects in index.html stay.
async function loadGallery() {
  try {
    const response = await fetch("api/projects?public=1");
    const list = await response.json();
    const names = await (await fetch("api/categories?kind=projects")).json();

    // one filter button for every category that has a project
    tabs.innerHTML = "";
    ["All"].concat(names).forEach(function (name) {
      const used = list.some(function (item) {
        return item.type === name;
      });
      if (name !== "All" && !used) return;
      const button = document.createElement("button");
      button.className = name === "All" ? "btn solid" : "btn";
      button.dataset.f = name;
      button.textContent = name;
      tabs.appendChild(button);
    });

    gallery.innerHTML = "";
    list.forEach(function (item) {
      const figure = document.createElement("figure");
      figure.tabIndex = 0;
      figure.setAttribute("role", "button");
      figure.dataset.t = item.type;
      figure.innerHTML = '<img alt=""><figcaption><b></b><span></span></figcaption>';
      figure.querySelector("img").src = item.cover;
      figure.querySelector("b").textContent = item.name;
      figure.querySelector("span").textContent = item.type;
      figure.project = {
        title: item.title,
        description: item.description,
        tools: JSON.parse(item.tools).map(function (logo) {
          return { logo: logo, name: toolNames[logo] };
        })
      };
      gallery.appendChild(figure);
    });
  } catch (error) {
    // no server: keep the built-in projects
  }
  renderGallery();
}

const toolNames = {
  html: "HTML", css: "CSS", js: "JavaScript", Node: "Node.js", Express: "Express.js",
  Mongodb: "MongoDB", Mongoose: "Mongoose", JWT: "JWT", React: "React", sslcommerz: "SSLCommerz",
  canva: "Canva", powerpoint: "PowerPoint", premiere: "Premiere Pro", aftereffects: "After Effects"
};

if (gallery) {
  tabs.addEventListener("click", function (event) {
    const button = event.target.closest("[data-f]");
    if (!button) return;
    filter = button.dataset.f;
    projectPage = 1;
    showAll = false;
    tabs.querySelectorAll("[data-f]").forEach(function (other) {
      other.classList.toggle("solid", other === button);
    });
    renderGallery();
  });
  document.getElementById("more").addEventListener("click", function () {
    const hiddenBefore = Array.from(gallery.querySelectorAll("figure[hidden]"));
    hiddenBefore.forEach(function (figure) {
      figure.classList.add("fade"); // added while still hidden, so it starts invisible
    });
    showAll = true;
    renderGallery();

    // the new projects fade in like the other sections
    hiddenBefore.forEach(function (figure) {
      if (figure.hidden) {
        figure.classList.remove("fade");
        return;
      }
      figure.offsetWidth; // draw it hidden first, so the fade can play
      fadeObserver.observe(figure);
      figure.addEventListener("transitionend", function done(event) {
        if (event.propertyName === "opacity") {
          figure.classList.remove("fade", "show");
          figure.removeEventListener("transitionend", done);
        }
      });
    });
  });
  smallScreen.addEventListener("change", renderGallery);
  window.addEventListener("resize", renderGallery);
  loadGallery();
}

// ===== Contact form =====
// Get your free key at https://web3forms.com and paste it between the quotes
const WEB3FORMS_KEY = "a4578640-57cb-444e-870b-c3aeff784e6e";

const mailForm = document.getElementById("mail");

if (mailForm) {
  const sendButton = mailForm.querySelector("button");
  const status = document.createElement("p");
  status.className = "wide";
  status.id = "mailstatus";
  status.setAttribute("role", "status");
  mailForm.appendChild(status);

  mailForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const data = new FormData(mailForm);

    if (!WEB3FORMS_KEY) {
      status.textContent = "The form is not set up yet. Please email mushfiqtalat@gmail.com.";
      return;
    }

    sendButton.disabled = true;
    status.textContent = "Sending…";
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: data.get("s") || "Portfolio message",
          name: data.get("n"),
          email: data.get("e"), // your Reply button answers this address
          message: data.get("m")
        })
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.message);

      mailForm.reset();
      mailForm.querySelector("textarea").dispatchEvent(new Event("input")); // word count back to 0
      status.textContent = "Thank you! Your message has been sent.";
    } catch (error) {
      status.textContent = "Not sent. Please try again, or email mushfiqtalat@gmail.com.";
    }
    sendButton.disabled = false;
  });

  // Message box: 200 words at most
  const messageBox = mailForm.querySelector("textarea");
  let lastText = "";

  function checkWords(event) {
    const words = Array.from(messageBox.value.matchAll(/\S+/g));

    if (words.length > 200) {
      if (/Paste|Drop/.test(event.inputType || "")) {
        const lastWord = words[199];
        messageBox.value = messageBox.value.slice(0, lastWord.index + lastWord[0].length);
      } else {
        const added = messageBox.value.length - lastText.length;
        const cursor = Math.max(0, messageBox.selectionStart - added);
        messageBox.value = lastText;
        messageBox.setSelectionRange(cursor, cursor);
      }
    }

    lastText = messageBox.value;
    document.getElementById("count").textContent = Math.min(words.length, 200) + " / 200 words";
  }

  messageBox.addEventListener("input", function (event) {
    if (!event.isComposing) {
      checkWords(event);
    }
  });
  messageBox.addEventListener("compositionend", checkWords);
}

// ===== Project popup =====
// The number is the picture number in assets/work
const projects = {
  1: {
    title: "Campus Portal – Student & Academic Management Platform",
    description:
      "Campus Portal is a comprehensive student and academic management platform designed to simplify and organize everyday academic activities. It features secure student and teacher login, personalized dashboards, student profile management, class routine viewing, course information, attendance tracking, regular assessment updates, assignment management, and academic performance monitoring. Teachers can manage courses, update attendance, upload assessments, and publish student results. The platform also includes an admin dashboard for managing students, teachers, courses, and academic activities. With a responsive and user-friendly interface, it provides easy access to important academic information across desktop, tablet, and mobile devices.",
    tools: [
      { name: "HTML", logo: "html" },
      { name: "CSS", logo: "css" },
      { name: "JavaScript", logo: "js" },
      { name: "Node.js", logo: "Node" },
      { name: "Express.js", logo: "Express" },
      { name: "MongoDB", logo: "Mongodb" },
      { name: "Mongoose", logo: "Mongoose" },
      { name: "JWT", logo: "JWT" }
    ]
  },
  2: {
    title: "Elegant Card Design 1",
    description:
      "A premium and elegant business card design created using Canva. Featuring a sophisticated dark green and gold color combination, clean typography, and a modern layout, this design reflects professionalism and brand identity. Created to give the business a stylish, memorable, and professional first impression.",
    tools: [
      { name: "Canva", logo: "canva" }
    ]
  },
  3: {
    title: "VEXEL – Digital Product Platform Presentation",
    description:
      "A professional project presentation showcasing VEXEL, an e-commerce platform for digital products such as eBooks, templates, UI kits, coding snippets, and PowerPoint slides. Created with a modern dark-themed design and vibrant blue accents, the presentation covers project scope, stakeholder roles, planning and scheduling, development technologies, key features, and risk management.",
    tools: [
      { name: "PowerPoint", logo: "powerpoint" }
    ]
  },
  4: {
    title: "Layered Structured Presentation Template",
    description:
      "A bold, crimson-and-white PowerPoint template designed for presenting layered concepts, multi-tier frameworks, and step-by-step breakdowns. Features clean slides for a cover, agenda, overview, numbered layer diagrams, key takeaways, summary, and closing screen—great for technical decks, strategies, workflows, and educational presentations.",
    tools: [
      { name: "PowerPoint", logo: "powerpoint" }
    ]
  },
  5: {
    title: "JAJCO TRADING – Scientific & Medical E-Commerce Website Development",
    description:
      "JAJCO TRADING is a fully functional scientific and medical equipment e-commerce platform featuring secure user registration and login, product browsing by category, advanced search and filtering, detailed product information, shopping cart, and wishlist management. Customers can place orders, make secure online payments through integrated payment gateways, view order history, and track their purchases. The platform also includes a comprehensive admin dashboard for managing products, inventory, customers, orders, and payments. With a responsive and user-friendly interface, the website ensures a smooth shopping experience across desktop, tablet, and mobile devices.",
    tools: [
      { name: "HTML", logo: "html" },
      { name: "CSS", logo: "css" },
      { name: "JavaScript", logo: "js" },
      { name: "Node.js", logo: "Node" },
      { name: "Express.js", logo: "Express" },
      { name: "MongoDB", logo: "Mongodb" },
      { name: "Mongoose", logo: "Mongoose" },
      { name: "JWT", logo: "JWT" },
      { name: "SSLCommerz", logo: "sslcommerz" }
    ]
  },
  6: {
    title: "Elegant Card Design 2",
    description:
      "A premium business card design created using Canva, featuring a sophisticated navy blue and gold color combination. The design combines elegant typography, minimal geometric elements, and a clean layout to create a luxurious and professional brand identity. It includes essential business information and contact details while maintaining a stylish and visually balanced appearance.",
    tools: [
      { name: "Canva", logo: "canva" }
    ]
  }
};

const popup = document.getElementById("project");

if (popup) {
  let closeTimer;

  function openPopup(figure) {
    const picture = figure.querySelector("img");
    const number = (picture.getAttribute("src").match(/(\d+)\.jpg/) || [])[1];
    const project = figure.project || projects[number];

    clearTimeout(closeTimer);
    document.getElementById("pimg").src = picture.src;
    document.getElementById("pimg").alt = project.title;
    document.getElementById("ptitle").textContent = project.title;
    document.getElementById("pdesc").textContent = project.description;

    const list = document.getElementById("ptools");
    list.innerHTML = "";
    project.tools.forEach(function (tool) {
      const item = document.createElement("li");
      item.innerHTML = '<img src="assets/logos/' + tool.logo + '.png" alt="">' + tool.name;
      list.appendChild(item);
    });

    popup.showModal();
    popup.querySelector(".body").scrollTop = 0;
    popup.offsetWidth; // needed so the opening animation plays
    popup.classList.add("show");
  }

  function closePopup() {
    popup.classList.remove("show");
    closeTimer = setTimeout(function () {
      popup.close();
    }, 300);
  }

  window.openProject = openPopup; // the Content page uses this too

  if (gallery) {
    gallery.addEventListener("click", function (event) {
      const figure = event.target.closest("figure");
      if (figure) openPopup(figure);
    });
    gallery.addEventListener("keydown", function (event) {
      if (event.target.matches("figure") && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        openPopup(event.target);
      }
    });
  }

  popup.querySelector(".close").addEventListener("click", closePopup);

  popup.addEventListener("click", function (event) {
    if (event.target === popup) {
      closePopup();
    }
  });

  popup.addEventListener("cancel", function (event) {
    event.preventDefault();
    closePopup();
  });
}
