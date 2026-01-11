import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Checkbox } from '../components/ui/checkbox';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { toast } from 'sonner';
import { 
  ArrowLeft, User, LogOut, Play, Calendar, Wind, 
  CheckCircle, Clock, Send, Filter
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AssignmentsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [yogaRoutines, setYogaRoutines] = useState([]);
  const [breathingRoutines, setBreathingRoutines] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, pending, completed
  const [dialogOpen, setDialogOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  
  // Assignment form state
  const [selectedRoutine, setSelectedRoutine] = useState('');
  const [selectedRoutineType, setSelectedRoutineType] = useState('yoga');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [assignmentNotes, setAssignmentNotes] = useState('');

  // Pre-populate from navigation state
  useEffect(() => {
    if (location.state?.routine) {
      setSelectedRoutine(location.state.routine.routine_id);
      setSelectedRoutineType(location.state.type);
      setDialogOpen(true);
    }
    if (location.state?.studentId) {
      setSelectedStudents([location.state.studentId]);
    }
  }, [location.state]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [userRes, assignRes, yogaRes, breathRes, studentsRes] = await Promise.all([
        fetch(`${API_URL}/api/auth/me`, { credentials: 'include' }),
        fetch(`${API_URL}/api/assignments`, { credentials: 'include' }),
        fetch(`${API_URL}/api/routines/yoga`, { credentials: 'include' }),
        fetch(`${API_URL}/api/routines/breathing`, { credentials: 'include' }),
        fetch(`${API_URL}/api/students`, { credentials: 'include' }).catch(() => ({ ok: false }))
      ]);

      if (userRes.ok) setUser(await userRes.json());
      if (assignRes.ok) setAssignments(await assignRes.json());
      if (yogaRes.ok) setYogaRoutines(await yogaRes.json());
      if (breathRes.ok) setBreathingRoutines(await breathRes.json());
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

  const handleAssign = async () => {
    if (!selectedRoutine) {
      toast.error('Please select a routine');
      return;
    }
    if (selectedStudents.length === 0) {
      toast.error('Please select at least one student');
      return;
    }

    setAssigning(true);
    
    // Use XMLHttpRequest to bypass fetch interceptors
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/api/assignments`, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.withCredentials = true;
    
    xhr.onload = function() {
      setAssigning(false);
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          toast.success('Routine assigned successfully!');
          setDialogOpen(false);
          setSelectedRoutine('');
          setSelectedStudents([]);
          setAssignmentNotes('');
          fetchData();
        } else {
          toast.error(data?.detail || 'Failed to assign routine');
        }
      } catch (e) {
        toast.error('Failed to assign routine');
      }
    };
    
    xhr.onerror = function() {
      setAssigning(false);
      toast.error('Network error - please try again');
    };
    
    xhr.send(JSON.stringify({
      routine_id: selectedRoutine,
      routine_type: selectedRoutineType,
      student_ids: selectedStudents,
      notes: assignmentNotes || null
    }));
  };

  const toggleStudentSelection = (studentId) => {
    setSelectedStudents(prev => 
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary font-serif text-2xl">Loading...</div>
      </div>
    );
  }

  const isTeacher = user?.role === 'teacher';
  const dashboardRoute = isTeacher ? '/teacher' : '/student';
  const routines = selectedRoutineType === 'yoga' ? yogaRoutines : breathingRoutines;

  const filteredAssignments = assignments.filter(a => {
    if (filter === 'pending') return !a.completed;
    if (filter === 'completed') return a.completed;
    return true;
  });

  return (
    <div className="min-h-screen bg-background" data-testid="assignments-page">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(dashboardRoute)}
              className="rounded-full"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-serif text-xl font-medium text-foreground">
              {isTeacher ? 'Assignments' : 'My Routines'}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {isTeacher && (
              <Button
                onClick={() => setDialogOpen(true)}
                className="rounded-full bg-primary text-primary-foreground"
                data-testid="assign-routine-btn"
              >
                <Send className="w-4 h-4 mr-2" />
                Assign Routine
              </Button>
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
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Filters */}
        <div className="flex items-center gap-4 mb-8">
          <Filter className="w-5 h-5 text-muted-foreground" />
          <div className="flex gap-2">
            {['all', 'pending', 'completed'].map((f) => (
              <Button
                key={f}
                variant={filter === f ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter(f)}
                className={`rounded-full capitalize ${filter === f ? 'bg-primary text-primary-foreground' : ''}`}
              >
                {f}
              </Button>
            ))}
          </div>
        </div>

        {/* Assignments List */}
        {filteredAssignments.length === 0 ? (
          <Card className="bg-muted/30 border-dashed border-border rounded-2xl">
            <CardContent className="p-12 text-center">
              <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                {filter === 'all' ? 'No assignments yet' : `No ${filter} assignments`}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAssignments.map((assignment) => (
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
                    {assignment.completed ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <Clock className="w-5 h-5 text-yellow-600" />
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
                  
                  {isTeacher && assignment.student && (
                    <div className="flex items-center gap-2 mb-4">
                      {assignment.student.picture ? (
                        <img src={assignment.student.picture} alt="" className="w-6 h-6 rounded-full" />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                          <User className="w-3 h-3" />
                        </div>
                      )}
                      <span className="text-sm text-muted-foreground">{assignment.student.name}</span>
                    </div>
                  )}

                  {!isTeacher && assignment.teacher && (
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
                    data-testid={`view-routine-btn-${assignment.assignment_id}`}
                  >
                    <Play className="w-4 h-4 mr-2" />
                    {assignment.completed ? 'Practice Again' : 'Start Practice'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Assign Dialog */}
        {isTeacher && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-serif">Assign Routine</DialogTitle>
                <DialogDescription>
                  Select a routine and students to assign it to.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6 py-4">
                {/* Routine Type */}
                <div className="space-y-2">
                  <Label className="font-medium">Routine Type</Label>
                  <Select
                    value={selectedRoutineType}
                    onValueChange={(value) => {
                      setSelectedRoutineType(value);
                      setSelectedRoutine('');
                    }}
                  >
                    <SelectTrigger className="rounded-xl" data-testid="routine-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yoga">Yoga Routine</SelectItem>
                      <SelectItem value="breathing">Breathing Routine</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Routine Selection */}
                <div className="space-y-2">
                  <Label className="font-medium">Select Routine</Label>
                  <Select
                    value={selectedRoutine}
                    onValueChange={setSelectedRoutine}
                  >
                    <SelectTrigger className="rounded-xl" data-testid="routine-select">
                      <SelectValue placeholder="Choose a routine" />
                    </SelectTrigger>
                    <SelectContent>
                      {routines.filter(r => !r.is_draft).map((routine) => (
                        <SelectItem key={routine.routine_id} value={routine.routine_id}>
                          {routine.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Student Selection */}
                <div className="space-y-2">
                  <Label className="font-medium">Select Students</Label>
                  <div className="max-h-48 overflow-y-auto border rounded-xl p-4 space-y-3">
                    {students.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No connected students. Invite students first.
                      </p>
                    ) : (
                      students.map((student) => (
                        <label
                          key={student.user_id}
                          className="flex items-center gap-3 cursor-pointer"
                        >
                          <Checkbox
                            checked={selectedStudents.includes(student.user_id)}
                            onCheckedChange={() => toggleStudentSelection(student.user_id)}
                          />
                          <div className="flex items-center gap-2">
                            {student.picture ? (
                              <img src={student.picture} alt="" className="w-8 h-8 rounded-full" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                                <User className="w-4 h-4" />
                              </div>
                            )}
                            <span>{student.name}</span>
                          </div>
                        </label>
                      ))
                    )}
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label className="font-medium">Notes (Optional)</Label>
                  <Textarea
                    placeholder="Add any special instructions or notes for students..."
                    value={assignmentNotes}
                    onChange={(e) => setAssignmentNotes(e.target.value)}
                    className="rounded-xl"
                    data-testid="assignment-notes-input"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  className="rounded-full"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAssign}
                  disabled={assigning || !selectedRoutine || selectedStudents.length === 0}
                  className="rounded-full bg-primary text-primary-foreground"
                  data-testid="confirm-assign-btn"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {assigning ? 'Assigning...' : 'Assign'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </main>
    </div>
  );
}
