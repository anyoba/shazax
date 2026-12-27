export default function BrandLogo({ className = 'h-10 w-10', alt = 'Shyrmex' }) {
  return (
    <img
      src="/shyrmex-mark.webp"
      alt={alt}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
