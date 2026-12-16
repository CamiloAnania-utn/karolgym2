import { Link } from "react-router-dom";
import Icon from "./Icon";
import { getPackImage } from "../utils/images";

const currency = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

export default function PackCard({ pack, index = 0 }) {
  const fromPrice = pack.subPacks?.length
    ? Math.min(...pack.subPacks.map((subPack) => Number(subPack.price)))
    : null;

  return (
    <Link to={`/packs/${pack.slug}`} className="card group block overflow-hidden transition-all hover:-translate-y-1 hover:shadow-soft">
      <div className="relative aspect-[16/11] overflow-hidden bg-ink-raised">
        <img
          src={getPackImage(pack, index)}
          alt={pack.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa/80 via-cocoa/5 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-cocoa backdrop-blur">
          {pack.subPacks?.length || 0} {pack.subPacks?.length === 1 ? "versión" : "versiones"}
        </span>
        <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white">
          <h3 className="font-display text-2xl font-bold">{pack.name}</h3>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coral text-white transition-transform group-hover:translate-x-1">
            <Icon name="arrow-right" size={19} />
          </span>
        </div>
      </div>
      <div className="p-5">
        {pack.description && <p className="line-clamp-2 text-sm leading-relaxed text-cream-muted">{pack.description}</p>}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink-line pt-4">
          <span className="text-xs font-semibold text-cream-muted">Elegí tu nivel y ritmo</span>
          {fromPrice !== null && (
            <span className="whitespace-nowrap text-sm font-extrabold text-coral">Desde {currency.format(fromPrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
