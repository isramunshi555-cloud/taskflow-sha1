
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import App from "./App.jsx";
import Auth from "./Auth.jsx";
import { removeToken } from "./services/taskService";

function Root() {
  const [authenticated, setAuthenticated] = useState(
    () => Boolean(localStorage.getItem("taskflow-token"))
  );

  useEffect(() => {
    const handleUnauthorized = () => {
      removeToken();
      setAuthenticated(false);
    };

    window.addEventListener(
      "taskflow:unauthorized",
      handleUnauthorized
    );

    return () => {
      window.removeEventListener(
        "taskflow:unauthorized",
        handleUnauthorized
      );
    };
  }, []);

  const handleAuthenticated = () => {
    setAuthenticated(true);
  };

  const handleLogout = () => {
    removeToken();
    setAuthenticated(false);
  };

  return authenticated ? (
    <App onLogout={handleLogout} />
  ) : (
    <Auth onAuthenticated={handleAuthenticated} />
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
