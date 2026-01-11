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
  User, LogOut, Menu, Play, CheckCircle, Clock, 
  Calendar, Wind, UserCheck, Bell
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [connections, setConnections] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [userRes, assignRes, connRes, pendingRes] = await Promise.all([
        fetch(`${API_URL}/api/auth/me`, { credentials: 'include' }),
        fetch(`${API_URL}/api/assignments`, { credentials: 'include' }),
        fetch(`${API_URL}/api/connections`, { credentials: 'include' }),
        fetch(`${API_URL}/api/connections/pending`, { credentials: 'include' })
      ]);

      if (userRes.ok) setUser(await userRes.json());
      if (assignRes.ok) setAssignments(await assignRes.json());
      if (connRes.ok) setConnections(await connRes.json());
      if (pendingRes.ok) setPendingInvites(await pendingRes.json());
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

  const acceptInvite = async (connectionId) => {
    try {
      const res = await fetch(`${API_URL}/api/connections/${connectionId}/accept`, {
        method: 'POST',
        credentials: 'include'
      });
      if (res.ok) {
        toast.success('Connection accepted!');
        fetchData();
      } else {
        const error = await res.json();
        toast.error(error.detail || 'Failed to accept');
      }
    } catch (error) {
      toast.error('Failed to accept invitation');
    }
  };

  const rejectInvite = async (connectionId) => {
    try {
      const res = await fetch(`${API_URL}/api/connections/${connectionId}/reject`, {
        method: 'POST',
        credentials: 'include'
      });
      if (res.ok) {
        toast.success('Invitation declined');
        fetchData();
      }
    } catch (error) {
      toast.error('Failed to reject invitation');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary font-serif text-2xl">Loading...</div>
      </div>
    );
  }

  const activeTeacher = connections.find(c => c.status === 'active')?.teacher;
  const pendingAssignments = assignments.filter(a => !a.completed);
  const completedAssignments = assignments.filter(a => a.completed);

  return (
    <div className="min-h-screen bg-background" data-testid="student-dashboard">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center">
            <img src="https://customer-assets.emergentagent.com/job_flexipose-1/artifacts/kj4pdnuo_Home%20Page%20-%20Art%20of%20Yoga.png" alt="Art of Yoga" className="h-8 w-auto invert" />
          </Link>
          
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/student" className="text-foreground font-medium">Dashboard</Link>
            <Link to="/student/assignments" className="text-muted-foreground hover:text-foreground transition-colors">My Routines</Link>
          </nav>

          <div className="flex items-center gap-4">
            {pendingInvites.length > 0 && (
              <div className="relative">
                <Bell className="w-5 h-5 text-primary" />
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center">
                  {pendingInvites.length}
                </span>
              </div>
            )}
            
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

        {mobileMenuOpen && (
          <nav className="md:hidden px-6 py-4 border-t border-border/40 bg-background">
            <div className="flex flex-col gap-3">
              <Link to="/student" className="text-foreground font-medium py-2">Dashboard</Link>
              <Link to="/student/assignments" className="text-muted-foreground py-2">My Routines</Link>
            </div>
          </nav>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl md:text-4xl font-medium text-foreground tracking-tight mb-2">
            Welcome, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-muted-foreground">Your yoga journey continues here.</p>
        </div>

        {/* Pending Invitations */}
        {pendingInvites.length > 0 && (
          <section className="mb-8">
            <h2 className="font-serif text-xl font-medium text-foreground mb-4">Pending Invitations</h2>
            <div className="space-y-4">
              {pendingInvites.map((invite) => (
                <Card key={invite.connection_id} className="bg-primary/5 border-primary/20 rounded-2xl">
                  <CardContent className="p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {invite.teacher?.picture ? (
                        <img src={invite.teacher.picture} alt={invite.teacher.name} className="w-12 h-12 rounded-full" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="w-6 h-6 text-primary" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-foreground">{invite.teacher?.name}</p>
                        <p className="text-sm text-muted-foreground">Wants to connect with you</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => acceptInvite(invite.connection_id)}
                        className="rounded-full bg-primary text-primary-foreground"
                        data-testid="accept-invite-btn"
                      >
                        Accept
                      </Button>
                      <Button
                        onClick={() => rejectInvite(invite.connection_id)}
                        variant="outline"
                        className="rounded-full"
                        data-testid="reject-invite-btn"
                      >
                        Decline
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Connected Teacher */}
        <section className="mb-8">
          <h2 className="font-serif text-xl font-medium text-foreground mb-4">Your Teacher</h2>
          {activeTeacher ? (
            <Card className="bg-card border-border/50 rounded-2xl shadow-card">
              <CardContent className="p-6 flex items-center gap-4">
                {activeTeacher.picture ? (
                  <img src={activeTeacher.picture} alt={activeTeacher.name} className="w-16 h-16 rounded-full" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-8 h-8 text-primary" />
                  </div>
                )}
                <div>
                  <p className="font-serif text-xl font-medium text-foreground">{activeTeacher.name}</p>
                  <p className="text-sm text-muted-foreground">{activeTeacher.email}</p>
                  <div className="flex items-center gap-1 mt-2 text-green-600">
                    <UserCheck className="w-4 h-4" />
                    <span className="text-sm">Connected</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-muted/30 border-dashed border-border rounded-2xl">
              <CardContent className="p-12 text-center">
                <UserCheck className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No teacher connected yet</p>
                <p className="text-sm text-muted-foreground mt-2">Wait for a teacher to send you an invitation</p>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-6 mb-8">
          <Card className="bg-card border-border/50 rounded-2xl shadow-card">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-serif font-semibold text-foreground">{pendingAssignments.length}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border/50 rounded-2xl shadow-card">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-serif font-semibold text-foreground">{completedAssignments.length}</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border/50 rounded-2xl shadow-card">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-serif font-semibold text-foreground">{assignments.length}</p>
                <p className="text-sm text-muted-foreground">Total Routines</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Assigned Routines */}
        <section>
          <h2 className="font-serif text-2xl font-medium text-foreground mb-6">Your Routines</h2>
          
          {assignments.length === 0 ? (
            <Card className="bg-muted/30 border-dashed border-border rounded-2xl">
              <CardContent className="p-12 text-center">
                <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No routines assigned yet</p>
                <p className="text-sm text-muted-foreground mt-2">Your teacher will assign routines for you to practice</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {assignments.map((assignment) => (
                <Card 
                  key={assignment.assignment_id} 
                  className={`bg-card border-border/50 rounded-2xl shadow-card hover:shadow-hover transition-shadow ${
                    assignment.completed ? 'opacity-75' : ''
                  }`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {assignment.routine_type === 'yoga' ? (
                          <Calendar className="w-5 h-5 text-primary" />
                        ) : (
                          <Wind className="w-5 h-5 text-primary" />
                        )}
                        <span className="text-xs uppercase tracking-wider text-muted-foreground">
                          {assignment.routine_type}
                        </span>
                      </div>
                      {assignment.completed && (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      )}
                    </div>
                    <CardTitle className="font-serif text-lg mt-2">
                      {assignment.routine?.title || 'Routine'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                      {assignment.routine?.description || assignment.notes || 'No description'}
                    </p>
                    
                    {assignment.teacher && (
                      <p className="text-xs text-muted-foreground mb-4">
                        From: {assignment.teacher.name}
                      </p>
                    )}

                    <Button
                      onClick={() => navigate(`/routine/${assignment.routine_type}/${assignment.routine_id}`, {
                        state: { assignmentId: assignment.assignment_id }
                      })}
                      className={`w-full rounded-full ${
                        assignment.completed
                          ? 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                          : 'bg-primary text-primary-foreground hover:opacity-90'
                      }`}
                      data-testid={`start-routine-btn-${assignment.assignment_id}`}
                    >
                      <Play className="w-4 h-4 mr-2" />
                      {assignment.completed ? 'Practice Again' : 'Start Practice'}
                    </Button>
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
