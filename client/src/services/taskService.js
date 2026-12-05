
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "import.meta.env.VITE_API_URL/api";

const API_URL = `${API_BASE_URL}/tasks`;
const TOKEN_KEY = "taskflow-token";

const getToken = () => localStorage.getItem(TOKEN_KEY);

// SAVE TOKEN
export const saveToken = (token) => {
  if (!token) {
    throw new Error("Authentication token is missing");
  }

  localStorage.setItem(TOKEN_KEY, token);
};

// REMOVE TOKEN
export const removeToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

// CENTRAL API REQUEST
const apiRequest = async (url, options = {}) => {
  try {
    const token = getToken();

    const headers = {
      ...(options.headers || {}),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    let result;

    try {
      result = await response.json();
    } catch {
      throw new Error("Invalid response from server");
    }

    if (response.status === 401) {
      removeToken();
      window.dispatchEvent(new Event("taskflow:unauthorized"));

      throw new Error(
        result.message || "Session expired. Please sign in again."
      );
    }

    if (!response.ok) {
      throw new Error(
        result.message || "Something went wrong"
      );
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

// GET ALL TASKS
export const getTasks = async () => {
  const result = await apiRequest(API_URL);
  return result.data;
};

// CREATE TASK
export const createTask = async (taskData) => {
  const result = await apiRequest(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(taskData),
  });

  return result.data;
};

// MOVE OR REORDER TASK
export const moveTaskAPI = async (
  taskId,
  destinationColumn,
  destinationIndex
) => {
  const result = await apiRequest(`${API_URL}/${taskId}/move`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      destinationColumn,
      destinationIndex,
    }),
  });

  return result.data;
};

// UPDATE TASK
export const updateTaskAPI = async (taskId, updates) => {
  const result = await apiRequest(`${API_URL}/${taskId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(updates),
  });

  return result.data;
};

// DELETE TASK
export const deleteTaskAPI = async (taskId) => {
  return apiRequest(`${API_URL}/${taskId}`, {
    method: "DELETE",
  });
};

// ADD COMMENT
export const addCommentAPI = async (taskId, text) => {
  const result = await apiRequest(
    `${API_URL}/${taskId}/comments`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    }
  );

  return result.data;
};

// GET TASK ACTIVITY
export const getTaskActivityAPI = async (taskId) => {
  const result = await apiRequest(
    `${API_URL}/${taskId}/activity`
  );

  return result.data;
};

export default apiRequest;
