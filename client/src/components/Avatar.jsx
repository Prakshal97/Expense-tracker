import { initials, avatarColor } from "../lib/format";

export default function Avatar({ name, index = 0, size = 34 }) {
  return (
    <div
      className="flex items-center justify-center rounded-full font-semibold text-white shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: avatarColor(index),
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  );
}
