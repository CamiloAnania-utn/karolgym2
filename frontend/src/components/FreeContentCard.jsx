import { Link } from "react-router-dom";
import Icon from "./Icon";
import { getFreeImage } from "../utils/images";

export default function FreeContentCard({ item }) {
  return (
    <Link to={`/gratis/${item.id}`} className="card group block overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-soft">
      <div className="relative aspect-[4/3] overflow-hidden bg-ink-raised">
        <img
          src={getFreeImage(item)}
          alt={item.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-coral shadow-sm backdrop-blur">
          <Icon name="play" size={17} />
        </span>
        {item.durationMinutes && (
          <span className="absolute bottom-3 right-3 rounded-full bg-cocoa/65 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
            {item.durationMinutes} min
          </span>
        )}
      </div>
      <div className="p-4">
        <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-coral">{item.category}</span>
        <h3 className="mt-1.5 line-clamp-2 font-display text-base font-bold leading-snug sm:text-lg">{item.title}</h3>
      </div>
    </Link>
  );
}
