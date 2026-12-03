import Image from "next/image";

type CoverImageProps = { src: string | null; alt: string; size: number; className?: string };

export function CoverImage({ src, alt, size, className = "" }: CoverImageProps) {
  if (!src) {
    return (
      <div
        aria-hidden={alt === "" ? true : undefined}
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-blossom-400 to-viola-700 text-white ${className}`}
      >
        <svg viewBox="0 0 24 24" className="h-1/3 w-1/3" fill="currentColor" aria-hidden="true">
          <path d="M9 18V6l11-2v12" stroke="currentColor" strokeWidth="2" fill="none" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="17.5" cy="16" r="2.5" />
        </svg>
      </div>
    );
  }
  return <Image src={src} alt={alt} width={size} height={size} className={`shrink-0 object-cover ${className}`} />;
}
