import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { toast } from 'sonner';
import { 
  ArrowLeft, User, LogOut, Menu, UserPlus, MoreVertical, 
  Trash2, Mail, CheckCircle, Clock, BarChart3
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function StudentsPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [students, setStudents] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [userRes, studentsRes, connRes] = await Promise.all([
        fetch(`${API_URL}/api/auth/me`, { credentials: 'include' }),
        fetch(`${API_URL}/api/students`, { credentials: 'include' }),
        fetch(`${API_URL}/api/connections`, { credentials: 'include' })
      ]);

      if (userRes.ok) setUser(await userRes.json());
      if (studentsRes.ok) setStudents(await studentsRes.json());
      if (connRes.ok) setConnections(await connRes.json());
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

  const handleInvite = async () => {
    if (!inviteEmail.trim()) {
      toast.error('Please enter an email');
      return;
    }

    setInviting(true);
    try {
      const res = await fetch(`${API_URL}/api/connections/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ student_email: inviteEmail })
      });

      if (res.ok) {
        toast.success('Invitation sent!');
        setInviteEmail('');
        setDialogOpen(false);
        fetchData();
      } else {
        const error = await res.json();
        toast.error(error.detail || 'Failed to send invitation');
      }
    } catch (error) {
      toast.error('Failed to send invitation');
    } finally {
      setInviting(false);
    }
  };

  const removeConnection = async (connectionId) => {
    try {
      const res = await fetch(`${API_URL}/api/connections/${connectionId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        toast.success('Student removed');
        fetchData();
      }
    } catch (error) {
      toast.error('Failed to remove student');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary font-serif text-2xl">Loading...</div>
      </div>
    );
  }

  const pendingConnections = connections.filter(c => c.status === 'pending');
  const activeConnections = connections.filter(c => c.status === 'active');

  return (
    <div className="min-h-screen bg-background" data-testid="students-page">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/teacher')}
              className="rounded-full"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-serif text-xl font-medium text-foreground">Students</h1>
          </div>
          <div className="flex items-center gap-4">
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-full bg-primary text-primary-foreground" data-testid="invite-student-btn">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Invite Student
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-serif">Invite a Student</DialogTitle>
                  <DialogDescription>
                    Enter the student's email address to send them an invitation.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Student Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="student@example.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="rounded-xl"
                      data-testid="invite-email-input"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleInvite}
                    disabled={inviting}
                    className="rounded-full bg-primary text-primary-foreground"
                    data-testid="send-invite-btn"
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    {inviting ? 'Sending...' : 'Send Invitation'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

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
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Pending Invitations */}
        {pendingConnections.length > 0 && (
          <section className="mb-12">
            <h2 className="font-serif text-xl font-medium text-foreground mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-600" />
              Pending Invitations
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingConnections.map((conn) => (
                <Card key={conn.connection_id} className="bg-yellow-50 border-yellow-200 rounded-2xl">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {conn.student?.picture ? (
                        <img src={conn.student.picture} alt={conn.student.name} className="w-10 h-10 rounded-full" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                          <User className="w-5 h-5 text-yellow-600" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-foreground">{conn.student?.name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{conn.student?.email}</p>
                      </div>
                    </div>
                    <span className="text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-700">
                      Pending
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Connected Students */}
        <section>
          <h2 className="font-serif text-xl font-medium text-foreground mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Connected Students ({activeConnections.length})
          </h2>

          {students.length === 0 ? (
            <Card className="bg-muted/30 border-dashed border-border rounded-2xl">
              <CardContent className="p-12 text-center">
                <UserPlus className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No students connected yet</p>
                <Button
                  onClick={() => setDialogOpen(true)}
                  className="rounded-full bg-primary text-primary-foreground"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Invite Your First Student
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {students.map((student) => {
                const connection = activeConnections.find(c => c.student_id === student.user_id);
                return (
                  <Card key={student.user_id} className="bg-card border-border/50 rounded-2xl shadow-card hover:shadow-hover transition-shadow">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          {student.picture ? (
                            <img src={student.picture} alt={student.name} className="w-12 h-12 rounded-full" />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                              <User className="w-6 h-6 text-primary" />
                            </div>
                          )}
                          <div>
                            <CardTitle className="font-serif text-lg">{student.name}</CardTitle>
                            <p className="text-sm text-muted-foreground">{student.email}</p>
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigate('/teacher/assignments', { state: { studentId: student.user_id } })}>
                              <BarChart3 className="w-4 h-4 mr-2" /> View Progress
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {connection && (
                              <DropdownMenuItem 
                                onClick={() => removeConnection(connection.connection_id)}
                                className="text-destructive"
                              >
                                <Trash2 className="w-4 h-4 mr-2" /> Remove
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {student.profile && (
                        <div className="space-y-2">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            student.profile.experience_level === 'beginner' ? 'bg-green-100 text-green-700' :
                            student.profile.experience_level === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {student.profile.experience_level}
                          </span>
                        </div>
                      )}
                      
                      {student.stats && (
                        <div className="mt-4 pt-4 border-t border-border/50">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Completed</span>
                            <span className="font-medium">{student.stats.completed_assignments} / {student.stats.total_assignments}</span>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
