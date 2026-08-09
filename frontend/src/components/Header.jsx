import { Search, Bell } from 'lucide-react';

export default function Header() {
  let displayName = 'User';
  let role = 'Staff';

  try {
    const raw = localStorage.getItem('hms_user');
    if (raw) {
      const user = JSON.parse(raw);
      displayName = user.displayName || 'User';
      role = user.role === 'ADMIN' ? 'Administrator' : user.role === 'DOCTOR' ? 'Doctor' : (user.role || 'Staff');
    }
  } catch {
    // graceful fallback — keep defaults
  }

  const initials = displayName
    .split(' ')
    .map((w) => w.charAt(0))
    .slice(0, 3)
    .join('')
    .toUpperCase();

  return (
    <header className="header">
      <div className="header-search">
        <Search />
        <input type="text" placeholder="Search patients, records..." />
      </div>
      <button className="header-bell">
        <Bell />
        <span className="dot"></span>
      </button>
      <div className="header-user">
        <div className="header-user-info">
          <div className="name">{displayName}</div>
          <div className="role">{role}</div>
        </div>
        <div className="header-avatar">{initials}</div>
      </div>
    </header>
  );
}
