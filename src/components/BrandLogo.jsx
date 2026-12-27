export default function BrandLogo({ className = 'h-10 w-10', alt = 'Shyrmex' }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#2e43e8] ${className}`}>
      <img
        src="/shyrmex-mark.webp"
        alt={alt}
        className="h-full w-full object-contain mix-blend-screen"
      />
    </span>
  );
}
