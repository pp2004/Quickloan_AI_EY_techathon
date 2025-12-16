export function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-accent/20 dark:to-accent/10" />
      <div 
        className="absolute -top-40 -right-40 h-80 w-80 rounded-full opacity-30 dark:opacity-20 animate-blob"
        style={{
          background: "linear-gradient(135deg, hsl(var(--primary) / 0.3), hsl(var(--accent) / 0.3))",
          filter: "blur(60px)",
          animation: "blob 7s infinite",
        }}
      />
      <div 
        className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full opacity-30 dark:opacity-20"
        style={{
          background: "linear-gradient(135deg, hsl(var(--accent) / 0.3), hsl(var(--primary) / 0.3))",
          filter: "blur(60px)",
          animation: "blob 7s infinite 2s",
        }}
      />
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full opacity-20 dark:opacity-10"
        style={{
          background: "linear-gradient(135deg, hsl(var(--chart-2) / 0.2), hsl(var(--primary) / 0.2))",
          filter: "blur(80px)",
          animation: "blob 7s infinite 4s",
        }}
      />
      <style>{`
        @keyframes blob {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
        }
      `}</style>
    </div>
  );
}
