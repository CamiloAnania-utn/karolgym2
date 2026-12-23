import { Link } from "react-router-dom";
import PriceTag from "./PriceTag";
import Icon from "./Icon";
import { getPackImage } from "../utils/images";

const LEVELS = { inicial: "Nivel inicial", intermedio: "Nivel intermedio", avanzado: "Nivel avanzado" };

export default function SubPackOption({ subPack, pack, index = 0 }) {
  return (
    <Link
      to={`/sub-packs/${subPack.id}`}
      className="card group flex items-center gap-4 p-3 transition-all hover:border-coral/30 hover:shadow-soft"
    >
      <img
        src={getPackImage(pack || subPack.pack || {}, index)}
        alt=""
        className="h-[88px] w-[76px] shrink-0 rounded-2xl object-cover sm:h-24 sm:w-24"
        loading="lazy"
      />
      <div className="min-w-0 flex-1 py-1">
        <h3 className="truncate font-display text-base font-bold sm:text-lg">{subPack.name}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-cream-muted">
          <Icon name="user" size={13} /> {LEVELS[subPack.level] || subPack.level}
        </p>
        <p className="mt-1 text-xs font-semibold text-cream/65">{subPack.daysPerWeek} días por semana</p>
        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-cream-muted">Precio de referencia</p>
        <div className="text-base"><PriceTag amount={subPack.price} /></div>
      </div>
      <span className="mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-coral/10 text-coral transition-transform group-hover:translate-x-0.5">
        <Icon name="chevron-right" size={18} />
      </span>
    </Link>
  );
}
