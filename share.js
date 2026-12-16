"use strict";
const $ = (id) => document.getElementById(id);
const dialog = $("shareDialog"),
  input = $("postUrl"),
  status = $("status");
let selectedPost;

function publicLink(value) {
  try {
    if (!/^https?:\/\//i.test(value.trim())) return null;
    const u = new URL(value);
    const host = u.hostname.replace(/\.$/, "");
    if (
      u.username ||
      u.password ||
      !host.includes(".") ||
      /(^|\.)github\.io$/.test(host) ||
      host.startsWith("[") ||
      /\.(localhost|local|internal)$/.test(host)
    )
      return null;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      const [a, b] = host.split(".").map(Number);
      if (
        [0, 10, 127].includes(a) ||
        a >= 224 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)
      )
        return null;
    }
    return u.href;
  } catch {
    return null;
  }
}
function message(text, error = false) {
  status.textContent = text;
  status.classList.toggle("error", error);
}
function refresh({ title, url }) {
  input.value = url || "";
  $("copyBtn").disabled = $("nativeBtn").disabled = !url;
  message(url ? "" : "Post link unavailable.", !url);
  const u = encodeURIComponent(url || ""),
    t = encodeURIComponent(title);
  const targets = {
    linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + u,
    facebook: "https://www.facebook.com/sharer/sharer.php?u=" + u,
    whatsapp:
      "https://api.whatsapp.com/send?text=" +
      encodeURIComponent(title + " " + (url || "")),
    twitter: "https://twitter.com/intent/tweet?url=" + u + "&text=" + t,
  };
  for (const [id, href] of Object.entries(targets)) {
    const a = $(id);
    if (url) {
      a.href = href;
      a.removeAttribute("aria-disabled");
    } else {
      a.removeAttribute("href");
      a.setAttribute("aria-disabled", "true");
    }
  }
}
for (const button of document.querySelectorAll(".post .share")) {
  button.addEventListener("click", () => {
    const post = button.closest(".post");
    selectedPost = {
      url: publicLink(post.dataset.postUrl || ""),
      title: post.querySelector("h1").textContent.trim().replace(/\s+/g, " "),
    };
    refresh(selectedPost);
    dialog.showModal();
  });
}
$("closeBtn").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
$("copyBtn").addEventListener("click", async () => {
  const { url } = selectedPost;
  try {
    if (!navigator.clipboard) throw Error("Clipboard unavailable");
    await navigator.clipboard.writeText(url);
    if (selectedPost.url === url) message("Link copied!");
  } catch {
    if (selectedPost.url !== url) return;
    input.value = url;
    input.focus();
    input.select();
    try {
      if (document.execCommand("copy")) message("Link copied!");
      else message("Copy the selected link manually.", true);
    } catch {
      message("Copy the selected link manually.", true);
    }
  }
});
if (typeof navigator.share === "function") {
  $("nativeBtn").hidden = false;
  $("nativeBtn").addEventListener("click", async () => {
    const { title, url } = selectedPost;
    try {
      await navigator.share({ title, url });
      message("Link sent to the share menu.");
    } catch (e) {
      if (e.name !== "AbortError")
        message("Sharing unavailable. Use a platform or copy the link.", true);
    }
  });
}
