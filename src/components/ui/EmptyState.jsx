import Icon from "./Icon";

export default function EmptyState({ emoji = "📖", icon, title = "Rien pour le moment", text = "", children }) {
  return (
    <div className="empty">
      <div className="empty__emoji">{icon ? <Icon name={icon} size={40} stroke={1.2} /> : emoji}</div>
      <div className="empty__title">{title}</div>
      {text && <p className="empty__text">{text}</p>}
      {children && <div style={{ marginTop: "var(--space-m)" }}>{children}</div>}
    </div>
  );
}
