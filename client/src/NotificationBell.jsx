
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  X,
  Plus,
  Pencil,
  ArrowRight,
  Clock,
} from "lucide-react";

const iconMap = {
  created: Plus,
  updated: Pencil,
  moved: ArrowRight,
  deleted: Trash2,
  due: Clock,
};

export default function NotificationBell({
  notifications = [],
  onMarkAllRead,
  onMarkRead,
  onClear,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  const formatDate = (date) => {
    if (!date) return "Recently";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Recently";
    }

    return parsedDate.toLocaleString([], {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const styles = {
    wrapper: {
      position: "relative",
      display: "inline-flex",
      alignItems: "center",
    },
    bellButton: {
      position: "relative",
      width: "42px",
      height: "42px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: "1px solid var(--border-color, #e5e7eb)",
      borderRadius: "12px",
      background: "var(--card-bg, #ffffff)",
      color: "var(--text-primary, #333333)",
      cursor: "pointer",
    },
    badge: {
      position: "absolute",
      top: "-5px",
      right: "-5px",
      minWidth: "18px",
      height: "18px",
      padding: "0 4px",
      borderRadius: "20px",
      background: "#ef4444",
      color: "#ffffff",
      fontSize: "10px",
      fontWeight: "700",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    dropdown: {
      position: "absolute",
      top: "52px",
      right: "0",
      width: "350px",
      maxWidth: "calc(100vw - 32px)",
      background: "var(--card-bg, #ffffff)",
      color: "var(--text-primary, #222222)",
      border: "1px solid var(--border-color, #e5e7eb)",
      borderRadius: "16px",
      boxShadow: "0 12px 40px rgba(0,0,0,0.15)",
      zIndex: 1000,
      overflow: "hidden",
    },
    header: {
      padding: "16px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      borderBottom: "1px solid var(--border-color, #e5e7eb)",
    },
    actions: {
      display: "flex",
      alignItems: "center",
      gap: "12px",
    },
    actionButton: {
      border: "none",
      background: "transparent",
      color: "var(--text-secondary, #64748b)",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      gap: "5px",
      fontSize: "12px",
    },
    list: {
      maxHeight: "380px",
      overflowY: "auto",
    },
    notification: {
      display: "flex",
      alignItems: "flex-start",
      gap: "12px",
      padding: "14px 16px",
      borderBottom: "1px solid var(--border-color, #e5e7eb)",
      cursor: "pointer",
    },
    icon: {
      width: "34px",
      height: "34px",
      flexShrink: 0,
      borderRadius: "10px",
      background: "var(--hover-bg, #f1f5f9)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    content: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      fontSize: "13px",
      fontWeight: "600",
      marginBottom: "4px",
    },
    message: {
      fontSize: "12px",
      color: "var(--text-secondary, #64748b)",
      lineHeight: "1.5",
    },
    date: {
      fontSize: "10px",
      color: "var(--text-secondary, #94a3b8)",
      marginTop: "6px",
    },
    empty: {
      padding: "40px 20px",
      textAlign: "center",
      color: "var(--text-secondary, #64748b)",
      fontSize: "13px",
    },
    footer: {
      padding: "12px",
      borderTop: "1px solid var(--border-color, #e5e7eb)",
      textAlign: "center",
    },
  };

  return (
    <div style={styles.wrapper} ref={dropdownRef}>
      <button
        type="button"
        style={styles.bellButton}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span style={styles.badge}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div style={styles.dropdown}>
          <div style={styles.header}>
            <div>
              <div style={{ fontSize: "15px", fontWeight: "700" }}>
                Notifications
              </div>
              <div
                style={{
                  fontSize: "11px",
                  color: "var(--text-secondary, #64748b)",
                  marginTop: "3px",
                }}
              >
                {unreadCount} unread notifications
              </div>
            </div>

            <div style={styles.actions}>
              <button
                type="button"
                style={styles.actionButton}
                onClick={onMarkAllRead}
                title="Mark all as read"
              >
                <CheckCheck size={15} />
                Read all
              </button>

              <button
                type="button"
                style={{
                  ...styles.actionButton,
                  padding: "4px",
                }}
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div style={styles.list}>
            {notifications.length === 0 ? (
              <div style={styles.empty}>
                <Bell
                  size={30}
                  style={{ marginBottom: "10px", opacity: 0.5 }}
                />
                <div>No notifications yet</div>
                <div style={{ fontSize: "11px", marginTop: "5px" }}>
                  Your task updates will appear here.
                </div>
              </div>
            ) : (
              notifications.map((notification) => {
                const Icon =
                  iconMap[notification.type] || Bell;

                return (
                  <div
                    key={notification.id}
                    style={{
                      ...styles.notification,
                      background: notification.read
                        ? "transparent"
                        : "var(--hover-bg, #f8fafc)",
                    }}
                    onClick={() =>
                      !notification.read &&
                      onMarkRead(notification.id)
                    }
                  >
                    <div style={styles.icon}>
                      <Icon size={17} />
                    </div>

                    <div style={styles.content}>
                      <div style={styles.title}>
                        {notification.title || "Task update"}
                      </div>

                      <div style={styles.message}>
                        {notification.message || ""}
                      </div>

                      <div style={styles.date}>
                        {formatDate(
                          notification.date ||
                          notification.createdAt
                        )}
                      </div>
                    </div>

                    {!notification.read && (
                      <div
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          background: "#6366f1",
                          marginTop: "5px",
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {notifications.length > 0 && (
            <div style={styles.footer}>
              <button
                type="button"
                style={{
                  ...styles.actionButton,
                  margin: "auto",
                  color: "#ef4444",
                }}
                onClick={() => {
                  onClear();
                }}
              >
                <Trash2 size={14} />
                Clear all notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
