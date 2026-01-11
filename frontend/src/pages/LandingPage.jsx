import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { ArrowRight, Users, Calendar, Wind, Award, ChevronRight } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

// Logo and background images
const LOGO_URL = "https://customer-assets.emergentagent.com/job_flexipose-1/artifacts/kj4pdnuo_Home%20Page%20-%20Art%20of%20Yoga.png";
const HERO_BG_URL = "https://customer-assets.emergentagent.com/job_flexipose-1/artifacts/m3p0m5ll_Home%20Page%20-%20Art%20of%20Yoga.png";

export default function LandingPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check if already logged in
    const checkAuth = async () => {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          credentials: 'include'
        });
        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
        }
      } catch (error) {
        // Not logged in
      }
    };
    checkAuth();
  }, []);

  const handleGetStarted = () => {
    if (user) {
      const routes = { teacher: '/teacher', student: '/student', admin: '/admin' };
      navigate(routes[user.role] || '/');
    } else {
      navigate('/register');
    }
  };

  const features = [
    {
      icon: <Users className="w-6 h-6" />,
      title: "Personalized Guidance",
      description: "Connect with your teacher for customized yoga and breathing routines tailored to your needs."
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: "Structured Practice",
      description: "Follow step-by-step routines with clear instructions, timing, and progress tracking."
    },
    {
      icon: <Wind className="w-6 h-6" />,
      title: "Breathing Exercises",
      description: "Master pranayama with visual breathing guides and customizable timers."
    },
    {
      icon: <Award className="w-6 h-6" />,
      title: "Track Progress",
      description: "Teachers can monitor student progress and provide feedback on completed sessions."
    }
  ];

  return (
    <div className="min-h-screen bg-background noise-texture">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center">
            <img src={LOGO_URL} alt="Art of Yoga" className="h-10 w-auto invert" />
          </Link>
          <div className="flex items-center gap-4">
            {user ? (
              <Button
                onClick={handleGetStarted}
                className="rounded-full bg-primary text-primary-foreground hover:opacity-90"
                data-testid="dashboard-btn"
              >
                Go to Dashboard
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" className="text-foreground hover:bg-accent" data-testid="login-btn">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button className="rounded-full bg-primary text-primary-foreground hover:opacity-90" data-testid="register-btn">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section with Background Image */}
      <section className="relative min-h-screen flex items-center">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${HERO_BG_URL})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/70 to-transparent"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-6 py-32">
          <div className="max-w-2xl">
            {/* Content */}
            <div className="space-y-8 animate-fade-in">
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                Yoga Instruction Platform
              </p>
              <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-medium text-foreground leading-[1.1] tracking-tight">
                Your Personal<br />
                <span className="text-primary">Yoga Journey</span><br />
                Begins Here
              </h1>
              <p className="text-lg text-muted-foreground max-w-md leading-relaxed">
                Connect with expert teachers, practice personalized routines, and transform your wellness journey with guided yoga and breathing exercises.
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Button
                  onClick={handleGetStarted}
                  size="lg"
                  className="rounded-full bg-primary text-primary-foreground hover:opacity-90 shadow-sm hover:shadow-md transition-all px-8"
                  data-testid="hero-cta-btn"
                >
                  Start Your Practice
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-full border-border hover:bg-accent bg-background/50 backdrop-blur-sm"
                  onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
                  data-testid="learn-more-btn"
                >
                  Learn More
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-4">
              Features
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-medium text-foreground tracking-tight">
              Everything You Need
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-card rounded-2xl border border-border/50 p-8 hover:border-primary/20 hover:shadow-hover transition-all duration-300 animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                  {feature.icon}
                </div>
                <h3 className="font-serif text-xl font-medium text-foreground mb-3">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-card rounded-3xl border border-border/50 p-12 md:p-16 shadow-card">
            <h2 className="font-serif text-4xl sm:text-5xl font-medium text-foreground tracking-tight mb-6">
              Ready to Transform<br />Your Practice?
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
              Join thousands of students and teachers building meaningful yoga connections.
            </p>
            <Button
              onClick={handleGetStarted}
              size="lg"
              className="rounded-full bg-primary text-primary-foreground hover:opacity-90 shadow-sm hover:shadow-md transition-all px-8"
              data-testid="cta-btn"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-border/40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <img src={LOGO_URL} alt="Art of Yoga" className="h-8 w-auto invert" />
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Art of Yoga. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
