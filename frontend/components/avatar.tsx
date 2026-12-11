type Props = { name: string; image: string | null; size?: number };

export function Avatar({ name, image, size = 36 }: Props) {
  const style = { width: size, height: size };
  if (image) return <img src={image} alt="" style={style} className="shrink-0 rounded-full object-cover" />;
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('');
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.4 }} className="grid shrink-0 place-content-center rounded-full bg-mint-soft font-semibold text-teal">
      {initials}
    </span>
  );
}
