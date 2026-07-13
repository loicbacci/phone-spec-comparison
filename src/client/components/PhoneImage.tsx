import type { Phone } from "../lib/api";

type Props = {
  phone: Pick<Phone, "imagePath" | "brand" | "model">;
  className?: string;
};

export function PhoneImage({ phone, className = "w-12 h-16 object-contain" }: Props) {
  if (phone.imagePath) {
    return (
      <img
        src={`/api/${phone.imagePath}`}
        alt={`${phone.brand} ${phone.model}`}
        className={className}
      />
    );
  }
  return (
    <div
      class={`bg-base-300 flex items-center justify-center rounded ${className}`}
      aria-label="No image"
    >
      <svg class="w-6 h-6 opacity-40" viewBox="0 0 24 24" fill="currentColor">
        <path d="M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zm0 2v16h10V4H7zm5 13a3 3 0 100-6 3 3 0 000 6z" />
      </svg>
    </div>
  );
}
