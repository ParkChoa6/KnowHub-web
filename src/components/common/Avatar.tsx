import { useState } from "react";

type AvatarProps = {
  name: string;
  src?: string | null;
  imageClassName?: string;
  fallbackClassName?: string;
  initial?: string;
};

const legacyPlaceholder = "https://static.zhiguang.cn/default-avatar.png";

const Avatar = ({ name, src, imageClassName, fallbackClassName, initial }: AvatarProps) => {
  const [failed, setFailed] = useState<string | null>(null);
  if (src && src !== legacyPlaceholder && src !== failed) {
    return <img src={src} alt={name} className={imageClassName} onError={() => setFailed(src)} />;
  }
  return <span className={fallbackClassName} aria-hidden="true">{initial ?? (name.trim().charAt(0).toUpperCase() || "知")}</span>;
};

export default Avatar;
