const API_BASE = '/api';

async function parseApiResponse(response) {
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.error || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function fetchSessions() {
  const response = await fetch(`${API_BASE}/sessions`);
  return parseApiResponse(response);
}

export async function fetchSessionById(sessionId) {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}`);
  return parseApiResponse(response);
}

export async function fetchMemory({ status } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  const query = params.toString();
  const response = await fetch(`${API_BASE}/memory${query ? `?${query}` : ''}`);
  return parseApiResponse(response);
}

export async function uploadResumeSession({
  file,
  companyRole,
  jdText,
  experienceLevel = '',
}) {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('companyRole', companyRole);
  formData.append('jdText', jdText);
  if (experienceLevel) {
    formData.append('experienceLevel', experienceLevel);
  }

  const response = await fetch(`${API_BASE}/sessions/upload`, {
    method: 'POST',
    body: formData,
  });
  return parseApiResponse(response);
}

export async function generateSessionQuestions(sessionId, options = {}) {
  const response = await fetch(
    `${API_BASE}/sessions/${sessionId}/generate-questions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    }
  );
  return parseApiResponse(response);
}
