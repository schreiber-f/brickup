import { cn } from "@/lib/utils";

interface StudProgressProps {
  value: number;
  max: number;
  segments?: number;
  className?: string;
}

export function StudProgress({
  value,
  max,
  segments = 18,
  className,
}: StudProgressProps) {
  const safeMax = Math.max(max, 1);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const filled = value > 0 ? Math.max(1, Math.round(ratio * segments)) : 0;

  return (
    <div
      role="progressbar"
      aria-label="Rausgesuchte Teile"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className={cn("flex items-end gap-[3px]", className)}
    >
      {Array.from({ length: segments }, (_, index) => {
        const active = index < filled;

        return (
          <span
            key={index}
            className={cn(
              "relative h-2 flex-1 rounded-[3px] transition-colors duration-300",
              active ? "bg-lego-yellow" : "bg-white/10",
            )}
          >
            {active && (
              <span className="absolute -top-[3px] left-1/2 h-[3px] w-[42%] -translate-x-1/2 rounded-t-[2px] bg-lego-yellow" />
            )}
          </span>
        );
      })}
    </div>
  );
}
