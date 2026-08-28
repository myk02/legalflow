import visaUrl from "@/assets/payments/visa.svg";
import mastercardUrl from "@/assets/payments/mastercard.svg";
import mpesaUrl from "@/assets/payments/mpesa.svg";

const CHIP_STYLES = {
  sm: { box: "h-5 px-1", img: "max-h-3" },
  md: { box: "h-7 px-1.5", img: "max-h-4" },
} as const;

type ChipSize = keyof typeof CHIP_STYLES;

function BrandChip({ src, alt, size }: { src: string; alt: string; size: ChipSize }) {
  const s = CHIP_STYLES[size];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border border-black/10 bg-white shadow-sm ${s.box}`}
    >
      <img src={src} alt={alt} className={`w-auto ${s.img}`} draggable={false} />
    </span>
  );
}

/** Official Visa + Mastercard marks (vendored SVGs, no external requests). */
export function CardBrandLogos({ size = "md" }: { size?: ChipSize }) {
  return (
    <span className="inline-flex items-center gap-1">
      <BrandChip src={visaUrl} alt="Visa" size={size} />
      <BrandChip src={mastercardUrl} alt="Mastercard" size={size} />
    </span>
  );
}

export function MpesaLogo({ size = "md" }: { size?: ChipSize }) {
  return <BrandChip src={mpesaUrl} alt="M-PESA" size={size} />;
}
