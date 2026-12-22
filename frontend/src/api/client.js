const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
const API_PREFIX = `${API_BASE_URL}/api/v1`;

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, options);
  } catch {
    throw new Error("Cannot reach the backend. Check that the API server is running.");
  }

  if (response.status === 204) return null;

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("The backend returned an invalid response.");
  }
  if (!response.ok) {
    throw new Error(data?.error?.message ?? "The backend request failed.");
  }
  return data;
}

export function listDocuments() {
  return request("/documents");
}

export function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/documents", { method: "POST", body: formData });
}

export function deleteDocument(documentId) {
  return request(`/documents/${encodeURIComponent(documentId)}`, { method: "DELETE" });
}

export function listConversations() {
  return request("/chat-sessions");
}

export function deleteConversation(conversationId) {
  return request(`/chat-sessions/${encodeURIComponent(conversationId)}`, { method: "DELETE" });
}

export function sendChatMessage({ question, documentId, conversationId }) {
  return request("/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question,
      document_id: documentId,
      conversation_id: conversationId,
    }),
  });
}

export function getWorkspaceStatus() {
  return request("/workspace-status");
}
