
const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/notifications`;

const TOKEN_KEY = "taskflow-token";

const getToken = () => localStorage.getItem(TOKEN_KEY);

const apiRequest = async (url, options = {}) => {
  try {
    const token = getToken();

    if (!token) {
      throw new Error("Please login to access notifications.");
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });

    let result;

    try {
      result = await response.json();
    } catch {
      throw new Error("Invalid server response.");
    }

    if (!response.ok) {
      throw new Error(
        result.message || "Notification request failed."
      );
    }

    return result;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Cannot connect to notification server."
      );
    }

    throw error;
  }
};

const normalizeNotification = (notification) => ({
  ...notification,
  id: notification._id,
  date: notification.createdAt,
});

export const getNotificationsAPI = async () => {
  const result = await apiRequest(API_URL);

  return (result.data || []).map(normalizeNotification);
};

export const createNotificationAPI = async (
  type,
  title,
  message
) => {
  const result = await apiRequest(API_URL, {
    method: "POST",
    body: JSON.stringify({
      type,
      title,
      message,
    }),
  });

  return normalizeNotification(result.data);
};

export const markNotificationReadAPI = async (id) => {
  const result = await apiRequest(
    `${API_URL}/${id}/read`,
    {
      method: "PATCH",
    }
  );

  return normalizeNotification(result.data);
};

export const markAllNotificationsReadAPI = async () => {
  return apiRequest(`${API_URL}/read-all`, {
    method: "PATCH",
  });
};

export const clearNotificationsAPI = async () => {
  return apiRequest(API_URL, {
    method: "DELETE",
  });
};
