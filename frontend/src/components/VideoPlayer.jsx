// Reproductor de video compartido (rutinas y contenido gratuito).
// Extrae el markup del contenedor (aspect-video bg-ink-surface...) + <video> que
// antes estaba duplicado en RoutineDetailPage y FreeContentDetailPage.
// Si se pasan children, se renderizan dentro del contenedor en lugar del video
// (para estados como el gate de login o el boton "Comenzar").
export default function VideoPlayer({ src, poster, onEnded, autoPlay = false, controls = true, children }) {
  return (
    <div className="aspect-video bg-ink-surface border border-ink-line mt-6 flex items-center justify-center">
      {children !== undefined ? (
        children
      ) : (
        <video
          src={src}
          poster={poster}
          controls={controls}
          autoPlay={autoPlay}
          onEnded={onEnded}
          className="w-full h-full"
        />
      )}
    </div>
  );
}
