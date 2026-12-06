export function Clear402Mark({
  variant = "light",
  size = 20,
}: {
  variant?: "light" | "dark";
  size?: number;
}) {
  const barColor = variant === "dark" ? "#ffffff" : "#0c0a08";
  const slashColor = variant === "dark" ? "#e4f222" : "#0c0a08";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="3" height="16" fill={barColor} />
      <rect x="18" y="4" width="3" height="16" fill={barColor} />
      <path
        d="M9 17L15 7"
        stroke={slashColor}
        strokeWidth="2.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function CeloEmblem({ size = 88 }: { size?: number }) {
  return (
    <div className="celo-float inline-flex items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        className="celo-rotate"
        role="img"
        aria-label="Celo official geometric mark"
      >
        <rect
          x="6"
          y="6"
          width="88"
          height="88"
          rx="4"
          fill="#FCFF52"
          stroke="#0c0a08"
          strokeWidth="2.5"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M22 22H78V42H62V38H38V62H62V58H78V78H22V22Z"
          fill="#0c0a08"
        />
      </svg>
    </div>
  );
}
