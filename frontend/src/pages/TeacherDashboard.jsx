import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { toast } from 'sonner';
import { 
  Plus, Users, Calendar, Wind, Menu, LogOut, User, 
  ChevronRight, MoreVertical, Edit, Trash2, Play, Send
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [yogaRoutines, setYogaRoutines] = useState([]);
  const [breathingRoutines, setBreathingRoutines] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [userRes, yogaRes, breathingRes, studentsRes] = await Promise.all([
        fetch(`${API_URL}/api/auth/me`, { credentials: 'include' }),
        fetch(`${API_URL}/api/routines/yoga`, { credentials: 'include' }),
        fetch(`${API_URL}/api/routines/breathing`, { credentials: 'include' }),
        fetch(`${API_URL}/api/students`, { credentials: 'include' })
      ]);

      if (userRes.ok) setUser(await userRes.json());
      if (yogaRes.ok) setYogaRoutines(await yogaRes.json());
      if (breathingRes.ok) setBreathingRoutines(await breathingRes.json());
      if (studentsRes.ok) setStudents(await studentsRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch(`${API_URL}/api/auth/logout`, { method: 'POST', credentials: 'include' });
    navigate('/');
  };

  const deleteYogaRoutine = async (routineId) => {
    try {
      const res = await fetch(`${API_URL}/api/routines/yoga/${routineId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        setYogaRoutines(yogaRoutines.filter(r => r.routine_id !== routineId));
        toast.success('Routine deleted');
      }
    } catch (error) {
      toast.error('Failed to delete routine');
    }
  };

  const deleteBreathingRoutine = async (routineId) => {
    try {
      const res = await fetch(`${API_URL}/api/routines/breathing/${routineId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        setBreathingRoutines(breathingRoutines.filter(r => r.routine_id !== routineId));
        toast.success('Routine deleted');
      }
    } catch (error) {
      toast.error('Failed to delete routine');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary font-serif text-2xl">Loading...</div>
      </div>
    );
  }

  const stats = [
    { label: 'Yoga Routines', value: yogaRoutines.length, icon: Calendar },
    { label: 'Breathing Routines', value: breathingRoutines.length, icon: Wind },
    { label: 'Connected Students', value: students.length, icon: Users },
  ];

  return (
    <div className="min-h-screen bg-background" data-testid="teacher-dashboard">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center">
            <img src="https://customer-assets.emergentagent.com/job_flexipose-1/artifacts/kj4pdnuo_Home%20Page%20-%20Art%20of%20Yoga.png" alt="Art of Yoga" className="h-8 w-auto invert" />
          </Link>
          
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/teacher" className="text-foreground font-medium">Dashboard</Link>
            <Link to="/teacher/students" className="text-muted-foreground hover:text-foreground transition-colors">Students</Link>
            <Link to="/teacher/assignments" className="text-muted-foreground hover:text-foreground transition-colors">Assignments</Link>
          </nav>

          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full" data-testid="user-menu-btn">
                  {user?.picture ? (
                    <img src={user.picture} alt={user.name} className="w-8 h-8 rounded-full" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-3 py-2">
                  <p className="font-medium">{user?.name}</p>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <User className="w-4 h-4 mr-2" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <nav className="md:hidden px-6 py-4 border-t border-border/40 bg-background">
            <div className="flex flex-col gap-3">
              <Link to="/teacher" className="text-foreground font-medium py-2">Dashboard</Link>
              <Link to="/teacher/students" className="text-muted-foreground py-2">Students</Link>
              <Link to="/teacher/assignments" className="text-muted-foreground py-2">Assignments</Link>
            </div>
          </nav>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl md:text-4xl font-medium text-foreground tracking-tight mb-2">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-muted-foreground">Manage your routines and students from here.</p>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-6 mb-12">
          {stats.map((stat, index) => (
            <Card key={index} className="bg-card border-border/50 rounded-2xl shadow-card">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <stat.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-serif font-semibold text-foreground">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-4 mb-12">
          <Button
            onClick={() => navigate('/teacher/yoga/new')}
            className="rounded-full bg-primary text-primary-foreground hover:opacity-90"
            data-testid="create-yoga-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Yoga Routine
          </Button>
          <Button
            onClick={() => navigate('/teacher/breathing/new')}
            variant="outline"
            className="rounded-full border-border hover:bg-accent"
            data-testid="create-breathing-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Breathing Routine
          </Button>
          <Button
            onClick={() => navigate('/teacher/students')}
            variant="outline"
            className="rounded-full border-border hover:bg-accent"
            data-testid="manage-students-btn"
          >
            <Users className="w-4 h-4 mr-2" />
            Manage Students
          </Button>
        </div>

        {/* Yoga Routines */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl font-medium text-foreground">Yoga Routines</h2>
            <Link to="/teacher/yoga/new" className="text-primary text-sm font-medium hover:underline flex items-center">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {yogaRoutines.length === 0 ? (
            <Card className="bg-muted/30 border-dashed border-border rounded-2xl">
              <CardContent className="p-12 text-center">
                <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No yoga routines yet</p>
                <Button
                  onClick={() => navigate('/teacher/yoga/new')}
                  className="rounded-full bg-primary text-primary-foreground"
                >
                  Create your first routine
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {yogaRoutines.slice(0, 6).map((routine) => (
                <Card key={routine.routine_id} className="bg-card border-border/50 rounded-2xl shadow-card hover:shadow-hover transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="font-serif text-lg">{routine.title}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          {routine.poses?.length || 0} poses • {routine.estimated_duration} min
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => navigate(`/routine/yoga/${routine.routine_id}`)}>
                            <Play className="w-4 h-4 mr-2" /> Preview
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(`/teacher/yoga/${routine.routine_id}`)}>
                            <Edit className="w-4 h-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('/teacher/assignments', { state: { routine, type: 'yoga' } })}>
                            <Send className="w-4 h-4 mr-2" /> Assign
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => deleteYogaRoutine(routine.routine_id)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {routine.description || 'No description'}
                    </p>
                    <div className="flex items-center gap-2 mt-4">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        routine.difficulty === 'beginner' ? 'bg-green-100 text-green-700' :
                        routine.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {routine.difficulty}
                      </span>
                      {routine.is_draft && (
                        <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                          Draft
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Breathing Routines */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl font-medium text-foreground">Breathing Routines</h2>
            <Link to="/teacher/breathing/new" className="text-primary text-sm font-medium hover:underline flex items-center">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {breathingRoutines.length === 0 ? (
            <Card className="bg-muted/30 border-dashed border-border rounded-2xl">
              <CardContent className="p-12 text-center">
                <Wind className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No breathing routines yet</p>
                <Button
                  onClick={() => navigate('/teacher/breathing/new')}
                  className="rounded-full bg-primary text-primary-foreground"
                >
                  Create your first routine
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {breathingRoutines.slice(0, 6).map((routine) => (
                <Card key={routine.routine_id} className="bg-card border-border/50 rounded-2xl shadow-card hover:shadow-hover transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="font-serif text-lg">{routine.title}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          {routine.exercises?.length || 0} exercises • {routine.total_duration} min
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => navigate(`/routine/breathing/${routine.routine_id}`)}>
                            <Play className="w-4 h-4 mr-2" /> Preview
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(`/teacher/breathing/${routine.routine_id}`)}>
                            <Edit className="w-4 h-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('/teacher/assignments', { state: { routine, type: 'breathing' } })}>
                            <Send className="w-4 h-4 mr-2" /> Assign
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => deleteBreathingRoutine(routine.routine_id)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {routine.description || 'No description'}
                    </p>
                    {routine.is_draft && (
                      <span className="inline-block text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground mt-4">
                        Draft
                      </span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
