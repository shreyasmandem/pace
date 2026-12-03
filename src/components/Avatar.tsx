import { useEffect, useState } from 'react';

interface AvatarProps {
  src?: string | null;
  name?: string | null;
  className?: string;
  fallbackClassName?: string;
}

/** Renders a user avatar with `referrerPolicy="no-referrer"` and graceful fallback to initials on ORB/network error. */
export default function Avatar({ src, name, className, fallbackClassName }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        className={className}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }

  return <span className={fallbackClassName || className}>{initial}</span>;
}
