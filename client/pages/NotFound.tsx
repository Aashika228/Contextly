import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { MapPinOff, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
          <MapPinOff size={40} className="text-primary" />
        </div>
        <h1 className="text-6xl font-black mb-4 tracking-tight">404</h1>
        <h2 className="text-2xl font-bold mb-4">You've wandered off the map</h2>
        <p className="text-muted-foreground mb-10 leading-relaxed">
          The place you're looking for doesn't exist or has been moved. Let's get you back to the right context.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-bold px-8 py-4 rounded-2xl shadow-xl hover:shadow-primary/20 transition-all hover:-translate-y-1"
        >
          <ArrowLeft size={20} />
          Return to Explore
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
