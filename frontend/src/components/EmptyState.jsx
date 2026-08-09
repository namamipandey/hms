export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && <Icon size={48} className="empty-state-icon" />}
      <h3>{title}</h3>
      <p>{description}</p>
      {action && (
        <button className="btn-action" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
