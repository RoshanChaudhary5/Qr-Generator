const form = document.querySelector("#qr-form");
const input = document.querySelector("#url-input");
const inputWrap = document.querySelector("#input-wrap");
const clearInput = document.querySelector("#clear-input");
const formMessage = document.querySelector("#form-message");
const generateButton = document.querySelector("#generate-button");
const previewStatus = document.querySelector("#preview-status");
const emptyState = document.querySelector("#empty-state");
const qrResult = document.querySelector("#qr-result");
const qrImageWrap = document.querySelector("#qr-image-wrap");
const qrResultUrl = document.querySelector("#qr-result-url");
const previewActions = document.querySelector("#preview-actions");
const downloadMessage = document.querySelector("#download-message");
const downloadPngButton = document.querySelector("#download-png");
const downloadSvgButton = document.querySelector("#download-svg");
const copyUrlButton = document.querySelector("#copy-url");
const regenerateButton = document.querySelector("#regenerate");

let currentUrl = "";
let currentSvg = "";

function setFormError(message) {
  formMessage.textContent = message;
  inputWrap.classList.toggle("is-invalid", Boolean(message));
  input.setAttribute("aria-invalid", String(Boolean(message)));
  previewStatus.classList.toggle("is-error", Boolean(message));
  previewStatus.classList.toggle("is-ready", Boolean(currentSvg) && !message);
  if (message) {
    previewStatus.lastChild.textContent = " Check your link";
  } else {
    previewStatus.lastChild.textContent = currentSvg ? " QR code ready" : " Ready when you are";
  }
}

function normalizeAndValidateUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return { error: "Please enter a URL to get started." };

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return { error: "Enter a valid URL, including https:// or http://." };
  }

  if (!["http:", "https:"].includes(url.protocol) || !url.hostname) {
    return { error: "Enter a valid website URL, including https:// or http://." };
  }
  if (url.hostname === "." || url.hostname.startsWith(".") || url.hostname.endsWith(".") || /\s/.test(url.hostname)) {
    return { error: "That URL doesn't look quite right. Please check it and try again." };
  }
  return { url: url.href };
}

function resetPreview() {
  currentUrl = "";
  currentSvg = "";
  qrImageWrap.replaceChildren();
  qrResultUrl.textContent = "";
  qrResultUrl.removeAttribute("title");
  qrResult.hidden = true;
  emptyState.hidden = false;
  previewActions.hidden = true;
  copyUrlButton.classList.remove("is-copied");
  copyUrlButton.innerHTML = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="7" width="9" height="10" rx="1.5" /><path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v7A1.5 1.5 0 0 0 5.5 14H7" /></svg> Copy link';
  downloadMessage.textContent = "";
  setFormError("");
}

function updateInputControls() {
  clearInput.hidden = !input.value;
}

function setLoading(isLoading) {
  generateButton.disabled = isLoading;
  generateButton.querySelector("span").textContent = isLoading ? "Generating…" : "Generate QR code";
}

function renderQrCode(url) {
  if (typeof window.qrcode !== "function") {
    throw new Error("The QR code generator could not be loaded. Check your connection and try again.");
  }
  const qr = window.qrcode(0, "H");
  qr.addData(url);
  qr.make();
  return qr.createSvgTag(10, 4);
}

function generateFromInput() {
  setFormError("");
  downloadMessage.textContent = "";
  const validation = normalizeAndValidateUrl(input.value);
  if (validation.error) {
    setFormError(validation.error);
    input.focus();
    return;
  }

  setLoading(true);
  window.setTimeout(() => {
    try {
      const svg = renderQrCode(validation.url);
      currentUrl = validation.url;
      currentSvg = svg;
      qrImageWrap.innerHTML = currentSvg;
      qrResultUrl.textContent = currentUrl;
      qrResultUrl.title = currentUrl;
      emptyState.hidden = true;
      qrResult.hidden = false;
      previewActions.hidden = false;
      previewStatus.classList.remove("is-error");
      previewStatus.classList.add("is-ready");
      previewStatus.lastChild.textContent = " QR code ready";
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, 0);
}

function downloadBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function downloadSvg() {
  if (!currentSvg) return;
  const svg = currentSvg.replace("<svg ", '<svg style="background:#ffffff" ');
  downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), "qr-code.svg");
  downloadMessage.textContent = "SVG downloaded.";
}

async function downloadPng() {
  if (!currentSvg) return;
  downloadPngButton.disabled = true;
  downloadMessage.textContent = "Preparing your PNG…";
  const svgBlob = new Blob([currentSvg], { type: "image/svg+xml;charset=utf-8" });
  const objectUrl = URL.createObjectURL(svgBlob);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const canvas = document.createElement("canvas");
    const size = 1024;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser couldn't prepare the PNG. Please try another browser.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size, size);
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0, size, size);

    const png = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Your browser couldn't create the PNG. Please try again."));
      }, "image/png");
    });
    downloadBlob(png, "qr-code.png");
    downloadMessage.textContent = "PNG downloaded.";
  } catch (error) {
    downloadMessage.textContent = error instanceof Error ? error.message : "Couldn't create the PNG. Please try again.";
  } finally {
    URL.revokeObjectURL(objectUrl);
    downloadPngButton.disabled = false;
  }
}

async function copyUrl() {
  if (!currentUrl) return;
  try {
    await navigator.clipboard.writeText(currentUrl);
  } catch {
    const temporaryInput = document.createElement("textarea");
    temporaryInput.value = currentUrl;
    temporaryInput.setAttribute("readonly", "");
    temporaryInput.style.position = "fixed";
    temporaryInput.style.opacity = "0";
    document.body.append(temporaryInput);
    temporaryInput.select();
    const copied = document.execCommand("copy");
    temporaryInput.remove();
    if (!copied) {
      downloadMessage.textContent = "Couldn't copy the link. Please copy it from the URL field.";
      return;
    }
  }

  copyUrlButton.classList.add("is-copied");
  copyUrlButton.innerHTML = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8" /></svg> Copied';
  downloadMessage.textContent = "Link copied to clipboard.";
  window.setTimeout(() => {
    copyUrlButton.classList.remove("is-copied");
    copyUrlButton.innerHTML = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="7" width="9" height="10" rx="1.5" /><path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v7A1.5 1.5 0 0 0 5.5 14H7" /></svg> Copy link';
  }, 1800);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  generateFromInput();
});

input.addEventListener("input", () => {
  updateInputControls();
  if (formMessage.textContent) setFormError("");
});

clearInput.addEventListener("click", () => {
  input.value = "";
  updateInputControls();
  resetPreview();
  input.focus();
});

downloadSvgButton.addEventListener("click", downloadSvg);
downloadPngButton.addEventListener("click", downloadPng);
copyUrlButton.addEventListener("click", copyUrl);
regenerateButton.addEventListener("click", generateFromInput);

updateInputControls();
