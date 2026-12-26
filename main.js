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

// ===== Project filter buttons =====
const filterButtons = document.querySelectorAll("[data-f]");

filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    filterButtons.forEach(function (other) {
      other.classList.toggle("solid", other === button);
    });

    document.querySelectorAll("figure").forEach(function (figure) {
      figure.hidden = button.dataset.f !== "All" && figure.dataset.t !== button.dataset.f;
    });
  });
});

// ===== Contact form =====
const mailForm = document.getElementById("mail");

if (mailForm) {
  mailForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = new FormData(mailForm);
    const subject = data.get("s") || "Portfolio message";
    const body = data.get("m") + "\n\n" + data.get("n") + " (" + data.get("e") + ")";

    window.location.href =
      "mailto:mushfiqtalat@gmail.com?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);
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
    const number = picture.getAttribute("src").match(/(\d+)\.jpg/)[1];
    const project = projects[number];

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

  document.querySelectorAll("figure").forEach(function (figure) {
    figure.addEventListener("click", function () {
      openPopup(figure);
    });
    figure.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPopup(figure);
      }
    });
  });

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
