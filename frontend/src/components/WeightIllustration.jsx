const GROUND = <line x1="12" y1="88" x2="148" y2="88" stroke="#E8DACB" strokeWidth="3" strokeLinecap="round" />;

function IllustrationContent({ type }) {
  switch (type) {
    case "car":
      return (
        <>
          {GROUND}
          <path d="M22 70 C24 57 34 50 46 48 L66 30 C71 25 78 23 86 23 H106 C117 23 124 27 130 35 L140 48 C148 50 153 56 153 64 V70 Z" fill="#F15A29" />
          <path d="M69 45 L82 33 H98 V45 Z" fill="#FFFCF8" />
          <path d="M104 45 V33 H108 C115 33 120 36 124 42 L128 45 Z" fill="#FFFCF8" />
          <circle cx="48" cy="70" r="11" fill="#35231C" />
          <circle cx="48" cy="70" r="4.5" fill="#F4C7A7" />
          <circle cx="122" cy="70" r="11" fill="#35231C" />
          <circle cx="122" cy="70" r="4.5" fill="#F4C7A7" />
          <rect x="144" y="54" width="7" height="6" rx="2" fill="#F4C7A7" />
          <rect x="20" y="56" width="8" height="6" rx="2" fill="#F4C7A7" />
          <path d="M88 28 H102" stroke="#FF8154" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "piano":
      return (
        <>
          {GROUND}
          <rect x="30" y="18" width="100" height="56" rx="7" fill="#35231C" />
          <rect x="34" y="27" width="92" height="4" rx="2" fill="#9A5B24" />
          <rect x="40" y="48" width="80" height="14" rx="3" fill="#FFFCF8" />
          {[48, 58, 68, 80, 90, 100, 110].map((x) => (
            <rect key={x} x={x} y="48" width="5" height="8" rx="1.5" fill="#35231C" />
          ))}
          <rect x="42" y="74" width="8" height="14" rx="2.5" fill="#35231C" />
          <rect x="110" y="74" width="8" height="14" rx="2.5" fill="#35231C" />
          <circle cx="118" cy="14" r="4.5" fill="#F15A29" />
          <path d="M122.5 14 V4 L136 7.5 V11.5" fill="none" stroke="#F15A29" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "elephant":
      return (
        <>
          {GROUND}
          <path d="M128 46 C138 48 144 58 140 70 C137 78 128 82 123 76" fill="none" stroke="#A89182" strokeWidth="10" strokeLinecap="round" />
          <path d="M38 66 C38 46 58 32 84 32 C108 32 124 44 128 60 C131 70 124 74 114 74 H56 C44 74 38 70 38 66 Z" fill="#A89182" />
          <rect x="52" y="68" width="16" height="18" rx="6" fill="#A89182" />
          <rect x="74" y="68" width="16" height="18" rx="6" fill="#968074" />
          <rect x="100" y="68" width="16" height="18" rx="6" fill="#A89182" />
          <rect x="116" y="66" width="14" height="18" rx="6" fill="#968074" />
          <path d="M88 40 C100 36 112 44 110 56 C108 68 94 72 84 66 C76 60 77 44 88 40 Z" fill="#968074" />
          <circle cx="116" cy="50" r="3" fill="#35231C" />
          <path d="M124 66 C130 70 136 68 139 63" fill="none" stroke="#FFFCF8" strokeWidth="4" strokeLinecap="round" />
          <path d="M38 62 C30 64 26 70 28 76" fill="none" stroke="#968074" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "backpack":
      return (
        <>
          {GROUND}
          <path d="M64 32 C62 14 98 14 96 32" fill="none" stroke="#9A5B24" strokeWidth="7" strokeLinecap="round" />
          <rect x="48" y="28" width="64" height="58" rx="18" fill="#527A52" />
          <path d="M58 36 C44 46 42 72 50 84" fill="none" stroke="#F4C7A7" strokeWidth="5" strokeLinecap="round" />
          <path d="M102 36 C116 46 118 72 110 84" fill="none" stroke="#F4C7A7" strokeWidth="5" strokeLinecap="round" />
          <rect x="60" y="56" width="40" height="20" rx="8" fill="#FFFCF8" />
          <path d="M68 62 H92" stroke="#E8DACB" strokeWidth="3" strokeLinecap="round" />
          <circle cx="80" cy="44" r="4" fill="#F4C7A7" />
        </>
      );
    case "kettlebell":
      return (
        <>
          {GROUND}
          <path d="M62 42 C62 24 98 24 98 42" fill="none" stroke="#9A5B24" strokeWidth="9" strokeLinecap="round" />
          <circle cx="80" cy="62" r="27" fill="#F15A29" />
          <circle cx="72" cy="54" r="7" fill="#FF8154" opacity="0.75" />
          <rect x="68" y="43" width="24" height="9" rx="4" fill="#CE4318" />
        </>
      );
    default:
      return (
        <>
          {GROUND}
          <path d="M80 16 L87 38 L109 45 L87 52 L80 74 L73 52 L51 45 L73 38 Z" fill="#F4C7A7" />
          <path d="M122 24 L125 32 L133 35 L125 38 L122 46 L119 38 L111 35 L119 32 Z" fill="#F15A29" />
          <path d="M40 48 L43 56 L51 59 L43 62 L40 70 L37 62 L29 59 L37 56 Z" fill="#527A52" />
        </>
      );
  }
}

export default function WeightIllustration({ type = "kettlebell", alt = "", className = "" }) {
  return (
    <svg viewBox="0 0 160 100" role="img" aria-label={alt} className={className}>
      <IllustrationContent type={type} />
    </svg>
  );
}
