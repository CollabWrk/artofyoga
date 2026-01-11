import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { toast } from 'sonner';
import { 
  ArrowLeft, Play, Pause, SkipForward, SkipBack, 
  CheckCircle, RotateCcw, X
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function RoutinePlayer() {
  const navigate = useNavigate();
  const { type, routineId } = useParams();
  const location = useLocation();
  const assignmentId = location.state?.assignmentId;

  const [routine, setRoutine] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timer, setTimer] = useState(0);
  const [breathPhase, setBreathPhase] = useState('inhale'); // For breathing: inhale, hold, exhale, pause
  const [cycleCount, setCycleCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    fetchRoutine();
  }, [type, routineId]);

  const fetchRoutine = async () => {
    try {
      const endpoint = type === 'yoga' 
        ? `${API_URL}/api/routines/yoga/${routineId}`
        : `${API_URL}/api/routines/breathing/${routineId}`;
      
      const res = await fetch(endpoint, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setRoutine(data);
        if (type === 'yoga' && data.poses?.length > 0) {
          setTimer(data.poses[0].duration_seconds);
        } else if (type === 'breathing' && data.exercises?.length > 0) {
          setTimer(data.exercises[0].inhale_seconds);
        }
      }
    } catch (error) {
      toast.error('Failed to load routine');
    } finally {
      setLoading(false);
    }
  };

  const items = type === 'yoga' ? routine?.poses : routine?.exercises;
  const currentItem = items?.[currentIndex];

  // Timer logic for yoga poses
  useEffect(() => {
    if (!isPlaying || type !== 'yoga' || !currentItem) return;

    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          // Move to next pose
          if (currentIndex < items.length - 1) {
            setCurrentIndex(currentIndex + 1);
            return items[currentIndex + 1].duration_seconds;
          } else {
            setIsPlaying(false);
            handleComplete();
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, currentIndex, items, type]);

  // Timer logic for breathing exercises
  useEffect(() => {
    if (!isPlaying || type !== 'breathing' || !currentItem) return;

    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          // Progress to next phase
          const phases = ['inhale', 'hold', 'exhale', 'pause'];
          const currentPhaseIndex = phases.indexOf(breathPhase);
          const nextPhaseIndex = (currentPhaseIndex + 1) % 4;
          const nextPhase = phases[nextPhaseIndex];

          // Skip phases with 0 duration
          const durations = {
            inhale: currentItem.inhale_seconds,
            hold: currentItem.hold_seconds,
            exhale: currentItem.exhale_seconds,
            pause: currentItem.pause_seconds
          };

          let finalNextPhase = nextPhase;
          let finalDuration = durations[nextPhase];

          // Find next non-zero phase
          for (let i = 0; i < 4; i++) {
            const checkPhase = phases[(nextPhaseIndex + i) % 4];
            if (durations[checkPhase] > 0) {
              finalNextPhase = checkPhase;
              finalDuration = durations[checkPhase];
              break;
            }
          }

          // Check if completed a cycle
          if (nextPhase === 'inhale') {
            const newCycleCount = cycleCount + 1;
            setCycleCount(newCycleCount);
            
            if (newCycleCount >= currentItem.cycles) {
              // Move to next exercise
              if (currentIndex < items.length - 1) {
                setCurrentIndex(currentIndex + 1);
                setCycleCount(0);
                setBreathPhase('inhale');
                return items[currentIndex + 1].inhale_seconds;
              } else {
                setIsPlaying(false);
                handleComplete();
                return 0;
              }
            }
          }

          setBreathPhase(finalNextPhase);
          return finalDuration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, currentIndex, items, type, breathPhase, cycleCount]);

  const handleComplete = async () => {
    setCompleted(true);
    
    if (assignmentId) {
      try {
        await fetch(`${API_URL}/api/assignments/${assignmentId}/complete`, {
          method: 'POST',
          credentials: 'include'
        });
        toast.success('Routine completed! Great job!');
      } catch (error) {
        console.error('Failed to mark complete:', error);
      }
    } else {
      toast.success('Routine completed! Great job!');
    }
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const goNext = () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex(currentIndex + 1);
      if (type === 'yoga') {
        setTimer(items[currentIndex + 1].duration_seconds);
      } else {
        setTimer(items[currentIndex + 1].inhale_seconds);
        setBreathPhase('inhale');
        setCycleCount(0);
      }
    } else {
      handleComplete();
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      if (type === 'yoga') {
        setTimer(items[currentIndex - 1].duration_seconds);
      } else {
        setTimer(items[currentIndex - 1].inhale_seconds);
        setBreathPhase('inhale');
        setCycleCount(0);
      }
    }
  };

  const restart = () => {
    setCurrentIndex(0);
    setCompleted(false);
    setIsPlaying(false);
    setCycleCount(0);
    setBreathPhase('inhale');
    if (type === 'yoga' && items?.length > 0) {
      setTimer(items[0].duration_seconds);
    } else if (items?.length > 0) {
      setTimer(items[0].inhale_seconds);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
  };

  const progress = items?.length ? ((currentIndex + 1) / items.length) * 100 : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary font-serif text-2xl">Loading...</div>
      </div>
    );
  }

  if (!routine || !items?.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Routine not found or empty</p>
          <Button onClick={() => navigate(-1)} className="rounded-full">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  // Completion screen
  if (completed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6" data-testid="routine-complete-screen">
        <Card className="max-w-md w-full bg-card border-border/50 rounded-3xl shadow-card text-center">
          <CardContent className="p-12">
            <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="font-serif text-3xl font-medium text-foreground mb-4">
              Namaste!
            </h1>
            <p className="text-muted-foreground mb-8">
              You've completed "{routine.title}". Great practice!
            </p>
            <div className="flex flex-col gap-3">
              <Button
                onClick={restart}
                className="rounded-full bg-primary text-primary-foreground"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Practice Again
              </Button>
              <Button
                onClick={() => navigate(-1)}
                variant="outline"
                className="rounded-full"
              >
                Back to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="routine-player">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="rounded-full"
          >
            <X className="w-5 h-5" />
          </Button>
          <div className="text-center">
            <h1 className="font-serif text-lg font-medium text-foreground">{routine.title}</h1>
            <p className="text-xs text-muted-foreground">
              {currentIndex + 1} of {items.length}
            </p>
          </div>
          <div className="w-10"></div>
        </div>
        <Progress value={progress} className="h-1" />
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-32 px-6">
        <div className="max-w-2xl mx-auto">
          {type === 'yoga' ? (
            // Yoga Pose Display
            <div className="text-center">
              {currentItem.image_url ? (
                <img
                  src={currentItem.image_url}
                  alt={currentItem.name}
                  className="w-full max-w-md h-72 object-cover rounded-3xl mx-auto mb-8 shadow-hover"
                />
              ) : (
                <div className="w-full max-w-md h-72 bg-muted rounded-3xl mx-auto mb-8 flex items-center justify-center">
                  <span className="font-serif text-4xl text-muted-foreground">
                    {currentItem.name?.charAt(0) || '?'}
                  </span>
                </div>
              )}
              
              <h2 className="font-serif text-3xl font-medium text-foreground mb-4">
                {currentItem.name}
              </h2>
              
              <div className="text-6xl font-serif font-light text-primary mb-6">
                {formatTime(timer)}
              </div>
              
              <Card className="bg-card border-border/50 rounded-2xl shadow-card text-left">
                <CardContent className="p-6">
                  <h3 className="font-medium text-foreground mb-2">Instructions</h3>
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {currentItem.instructions || 'Follow the pose as shown above.'}
                  </p>
                </CardContent>
              </Card>
            </div>
          ) : (
            // Breathing Exercise Display
            <div className="text-center">
              {/* Breathing Circle */}
              <div className="relative w-64 h-64 mx-auto mb-8">
                <div
                  className={`absolute inset-0 rounded-full transition-all duration-1000 flex items-center justify-center ${
                    breathPhase === 'inhale' ? 'bg-primary/20 scale-100' :
                    breathPhase === 'hold' ? 'bg-primary/30 scale-110' :
                    breathPhase === 'exhale' ? 'bg-primary/10 scale-90' :
                    'bg-muted scale-95'
                  }`}
                  style={{
                    transform: isPlaying ? (
                      breathPhase === 'inhale' ? 'scale(1.3)' :
                      breathPhase === 'hold' ? 'scale(1.3)' :
                      breathPhase === 'exhale' ? 'scale(1)' :
                      'scale(1)'
                    ) : 'scale(1)',
                    transition: `transform ${
                      breathPhase === 'inhale' ? currentItem.inhale_seconds :
                      breathPhase === 'exhale' ? currentItem.exhale_seconds :
                      1
                    }s ease-in-out`
                  }}
                >
                  <div className="text-center">
                    <p className="text-2xl font-serif font-medium text-primary capitalize mb-2">
                      {breathPhase}
                    </p>
                    <p className="text-5xl font-serif font-light text-foreground">
                      {timer}
                    </p>
                  </div>
                </div>
              </div>

              <h2 className="font-serif text-2xl font-medium text-foreground mb-2">
                {currentItem.name}
              </h2>
              
              <p className="text-muted-foreground mb-6">
                Cycle {cycleCount + 1} of {currentItem.cycles}
              </p>

              {/* Timer Settings Display */}
              <div className="flex justify-center gap-4 mb-8 text-sm">
                <span className={breathPhase === 'inhale' ? 'text-primary font-medium' : 'text-muted-foreground'}>
                  Inhale {currentItem.inhale_seconds}s
                </span>
                {currentItem.hold_seconds > 0 && (
                  <span className={breathPhase === 'hold' ? 'text-primary font-medium' : 'text-muted-foreground'}>
                    Hold {currentItem.hold_seconds}s
                  </span>
                )}
                <span className={breathPhase === 'exhale' ? 'text-primary font-medium' : 'text-muted-foreground'}>
                  Exhale {currentItem.exhale_seconds}s
                </span>
                {currentItem.pause_seconds > 0 && (
                  <span className={breathPhase === 'pause' ? 'text-primary font-medium' : 'text-muted-foreground'}>
                    Pause {currentItem.pause_seconds}s
                  </span>
                )}
              </div>
              
              {currentItem.instructions && (
                <Card className="bg-card border-border/50 rounded-2xl shadow-card text-left">
                  <CardContent className="p-6">
                    <h3 className="font-medium text-foreground mb-2">Instructions</h3>
                    <p className="text-muted-foreground whitespace-pre-wrap">
                      {currentItem.instructions}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Controls */}
      <footer className="fixed bottom-0 left-0 right-0 bg-background border-t border-border/40 p-6">
        <div className="max-w-md mx-auto flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="rounded-full w-12 h-12"
            data-testid="prev-btn"
          >
            <SkipBack className="w-5 h-5" />
          </Button>
          
          <Button
            onClick={togglePlay}
            size="icon"
            className="rounded-full w-16 h-16 bg-primary text-primary-foreground hover:opacity-90"
            data-testid="play-pause-btn"
          >
            {isPlaying ? (
              <Pause className="w-7 h-7" />
            ) : (
              <Play className="w-7 h-7 ml-1" />
            )}
          </Button>
          
          <Button
            variant="outline"
            size="icon"
            onClick={goNext}
            className="rounded-full w-12 h-12"
            data-testid="next-btn"
          >
            <SkipForward className="w-5 h-5" />
          </Button>
        </div>
      </footer>
    </div>
  );
}
