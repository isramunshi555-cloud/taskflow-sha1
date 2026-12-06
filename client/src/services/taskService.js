
const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = `${API_BASE_URL}/api/tasks`;
const TOKEN_KEY = "taskflow-token";

const getToken = () => localStorage.getItem(TOKEN_KEY);

export const saveToken = (token) => {
  if (!token) {
    throw new Error("Authentication token is missing");
  }

  localStorage.setItem(TOKEN_KEY, token);
};

export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

const apiRequest = async (url, options = {}) => {
  try {
    const token = getToken();

    const headers = {
      Accept: "application/json",
      ...(options.headers || {}),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      throw new Error(
        `Server returned ${contentType || "an unknown response"} instead of JSON. Check API URL: ${url}`
      );
    }

    const result = await response.json();

    if (response.status === 401) {
      removeToken();
      window.dispatchEvent(new Event("taskflow:unauthorized"));

      throw new Error(
        result.message || "Session expired. Please sign in again."
      );
    }

    if (!response.ok) {
      throw new Error(result.message || "Something went wrong");
    }

    return result;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Cannot connect to server. Please check your backend."
      );
    }

    throw error;
  }
};

export const getTasks = async () => {
  const result = await apiRequest(API_URL);
  return {
    tasks: result.data,
    revision: result.revision,
  };
};

export const createTask = async (taskData) => {
  const result = await apiRequest(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(taskData),
  });

  return result.data;
};

export const moveTaskAPI = async (
  taskId,
  destinationColumn,
  destinationIndex,
  expectedRevision
) => {
  const result = await apiRequest(`${API_URL}/${taskId}/move`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      destinationColumn,
      destinationIndex,
      expectedRevision,
    }),
  });

  return result.data;
};

export const updateTaskAPI = async (taskId, updates) => {
  const result = await apiRequest(`${API_URL}/${taskId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });

  return result.data;
};

export const deleteTaskAPI = async (taskId) => {
  return apiRequest(`${API_URL}/${taskId}`, {
    method: "DELETE",
  });
};

export const addCommentAPI = async (taskId, text) => {
  const result = await apiRequest(`${API_URL}/${taskId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  return result.data;
};

export const getTaskActivityAPI = async (taskId) => {
  const result = await apiRequest(`${API_URL}/${taskId}/activity`);
  return result.data;
};

export default apiRequest;
