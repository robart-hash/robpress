import Image from "next/image";

const frames = [1, 2, 3, 4, 5];

export function PhotoCollage({ placement }: { placement: "backdrop" | "hero" }) {
  return (
    <div className={`photo-collage photo-collage--${placement}`} aria-hidden="true">
      {frames.map((frame) => (
        <div className={`collage-frame collage-frame-${frame}`} key={frame}>
          <Image src={`/collage/frame-${frame}.webp`} alt="" fill unoptimized sizes={placement === "hero" ? "20vw" : "60vw"} />
        </div>
      ))}
    </div>
  );
}
