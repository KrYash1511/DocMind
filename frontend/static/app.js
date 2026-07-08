const docsEl = document.querySelector("#documents");
const messagesEl = document.querySelector("#messages");
const citationsEl = document.querySelector("#citations");
const pdfViewer = document.querySelector("#pdfViewer");
const input = document.querySelector("#queryInput");
const statusEl = document.querySelector("#appStatus");
const selectedDocs = new Set();

const setStatus = (text) => { statusEl.textContent = text; };
const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

async function api(path, options = {}) {
  const response = await fetch(path, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.detail || "Request failed");
  return payload;
}

function badge(status) {
  return `<span class="badge ${status}">${status}</span>`;
}

async function loadDocuments() {
  const docs = await api("/api/documents");
  docsEl.innerHTML = docs.length ? "" : `<p class="muted">No documents yet.</p>`;
  docs.forEach((doc) => {
    if (doc.status === "ready" && selectedDocs.size === 0) selectedDocs.add(doc.id);
    const active = selectedDocs.has(doc.id) ? "active" : "";
    const div = document.createElement("button");
    div.className = `doc ${active}`;
    div.type = "button";
    div.innerHTML = `
      <span class="doc-name">${escapeHtml(doc.file_name)}</span>
      <span class="doc-meta">${doc.pages || 0} pages &middot; ${doc.chunks || 0} chunks ${badge(doc.status)}</span>
      ${doc.error ? `<span class="doc-error">${escapeHtml(doc.error)}</span>` : ""}
    `;
    div.onclick = () => {
      if (selectedDocs.has(doc.id)) selectedDocs.delete(doc.id);
      else selectedDocs.add(doc.id);
      loadDocuments();
    };
    docsEl.appendChild(div);
  });
}

function addMessage(role, html) {
  const article = document.createElement("article");
  article.className = `message ${role}`;
  article.innerHTML = `<div class="bubble">${html}</div>`;
  messagesEl.appendChild(article);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return article;
}

function renderCitations(citations) {
  citationsEl.innerHTML = citations.length ? "" : `<p class="muted">No citations returned.</p>`;
  citations.forEach((cite) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "citation";
    item.innerHTML = `
      <strong>${escapeHtml(cite.source_id)} &middot; ${escapeHtml(cite.file_name)}</strong>
      <span>Page ${cite.page}</span>
      <p>${escapeHtml(cite.preview)}</p>
    `;
    item.onclick = () => {
      pdfViewer.src = `/api/documents/${cite.document_id}/file#page=${cite.page}`;
    };
    citationsEl.appendChild(item);
  });
}

async function pollJob(jobId) {
  for (;;) {
    const job = await api(`/api/jobs/${jobId}`);
    if (job.status === "finished") return job.result;
    if (job.status === "failed") throw new Error(job.error || "Job failed");
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
}

document.querySelector("#pdfInput").addEventListener("change", async (event) => {
  const files = [...event.target.files];
  if (!files.length) return;
  const data = new FormData();
  files.forEach((file) => data.append("files", file));
  try {
    setStatus("Uploading");
    const upload = await api("/api/documents", { method: "POST", body: data });
    upload.documents.forEach((doc) => selectedDocs.add(doc.id));
    await loadDocuments();
    setStatus("Indexing");
    await Promise.all(upload.job_ids.map(pollJob));
    await loadDocuments();
    setStatus("Ready");
  } catch (error) {
    setStatus("Needs attention");
    addMessage("assistant", `<p>${error.message}</p>`);
  } finally {
    event.target.value = "";
  }
});

document.querySelector("#refreshDocs").addEventListener("click", loadDocuments);

document.querySelector("#chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = input.value.trim();
  if (!query) return;
  input.value = "";
  addMessage("user", `<p>${escapeHtml(query)}</p>`);
  const loading = addMessage("assistant", `<div class="typing"><span></span><span></span><span></span></div>`);
  try {
    setStatus("Thinking");
    const job = await api("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, document_ids: [...selectedDocs] }),
    });
    const result = await pollJob(job.id);
    loading.querySelector(".bubble").innerHTML = `<p>${escapeHtml(result.answer).replace(/\n/g, "<br />")}</p>`;
    renderCitations(result.citations || []);
    setStatus("Ready");
  } catch (error) {
    loading.querySelector(".bubble").innerHTML = `<p>${error.message}</p>`;
    setStatus("Needs attention");
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
});

loadDocuments().catch((error) => {
  setStatus("Offline");
  docsEl.innerHTML = `<p class="muted">${error.message}</p>`;
});
