import { initializeCatalog } from "./catalog.js";

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!expanded));
    menuButton.setAttribute("aria-label", expanded ? "Open navigation menu" : "Close navigation menu");
    navigation.classList.toggle("is-open", !expanded);
  });
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

initializeCatalog();

const inquiryForm = document.querySelector(".inquiry-form");

if (inquiryForm) {
  const parameters = new URLSearchParams(window.location.search);
  const beat = parameters.get("beat");
  const license = parameters.get("license");
  if (beat) {
    const beatSelect = inquiryForm.querySelector("#beat");
    if ([...beatSelect.options].some((option) => option.value === beat)) {
      beatSelect.value = beat;
    }
  }
  if (license) {
    const licenseSelect = inquiryForm.querySelector("#license");
    if ([...licenseSelect.options].some((option) => option.value === license)) {
      licenseSelect.value = license;
    }
  }

  document.querySelectorAll("[data-license-link]").forEach((link) => {
    link.addEventListener("click", () => {
      inquiryForm.querySelector("#license").value = link.dataset.licenseLink;
    });
  });
}

const reviewFields = document.querySelectorAll("[data-field]");

if (reviewFields.length) {
  const parameters = new URLSearchParams(window.location.search);
  const fieldLabels = {
    name: "Not provided",
    email: "Not provided",
    beat: "Not specified",
    license: "Not specified",
    message: "No project details provided."
  };
  const hasInquiry = ["name", "email", "message"].some((key) => parameters.has(key));

  reviewFields.forEach((field) => {
    const value = parameters.get(field.dataset.field);
    if (value) {
      field.textContent = value;
    } else {
      field.textContent = fieldLabels[field.dataset.field];
    }
  });

  if (!hasInquiry) {
    document.querySelector("[data-review-status]").textContent =
      "No inquiry details were provided. Use the form to prepare a new licensing inquiry.";
  }
}
