import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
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
import { ArrowLeft, User, LogOut, Menu, Save, Upload } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API_URL}/api/profile`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setProfile(data.profile || {});
      }
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch(`${API_URL}/api/auth/logout`, { method: 'POST', credentials: 'include' });
    navigate('/');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updateData = {
        name: user.name,
        picture: user.picture,
        ...profile
      };

      const res = await fetch(`${API_URL}/api/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updateData)
      });

      if (res.ok) {
        toast.success('Profile updated');
      } else {
        throw new Error('Failed to update');
      }
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPEG, PNG, and WebP images are allowed');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_URL}/api/upload`, {
        method: 'POST',
        credentials: 'include',
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        setUser({ ...user, picture: data.url });
        toast.success('Image uploaded');
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary font-serif text-2xl">Loading...</div>
      </div>
    );
  }

  const dashboardRoute = user?.role === 'teacher' ? '/teacher' : user?.role === 'admin' ? '/admin' : '/student';

  return (
    <div className="min-h-screen bg-background" data-testid="profile-page">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(dashboardRoute)}
              className="rounded-full"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-serif text-xl font-medium text-foreground">Profile Settings</h1>
          </div>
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
                <p className="text-sm text-muted-foreground capitalize">{user?.role}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        {/* Profile Picture */}
        <Card className="bg-card border-border/50 rounded-2xl shadow-card mb-8">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              {user?.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  className="w-24 h-24 rounded-full object-cover"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-12 h-12 text-primary" />
                </div>
              )}
              <div>
                <h2 className="font-serif text-xl font-medium text-foreground">{user?.name}</h2>
                <p className="text-muted-foreground">{user?.email}</p>
                <p className="text-sm text-primary capitalize mt-1">{user?.role}</p>
                <div className="mt-4">
                  <Input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleImageUpload(e.target.files[0])}
                    className="hidden"
                    id="profile-picture"
                  />
                  <Label
                    htmlFor="profile-picture"
                    className="cursor-pointer inline-flex items-center px-4 py-2 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors text-sm"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {uploading ? 'Uploading...' : 'Change Photo'}
                  </Label>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Info */}
        <Card className="bg-card border-border/50 rounded-2xl shadow-card mb-8">
          <CardContent className="p-6 space-y-6">
            <h3 className="font-serif text-lg font-medium text-foreground">Basic Information</h3>
            
            <div className="space-y-2">
              <Label htmlFor="name" className="font-medium">Full Name</Label>
              <Input
                id="name"
                value={user?.name || ''}
                onChange={(e) => setUser({ ...user, name: e.target.value })}
                className="rounded-xl"
                data-testid="name-input"
              />
            </div>

            <div className="space-y-2">
              <Label className="font-medium">Email</Label>
              <Input
                value={user?.email || ''}
                disabled
                className="rounded-xl bg-muted"
              />
            </div>
          </CardContent>
        </Card>

        {/* Role-specific fields */}
        {user?.role === 'teacher' && (
          <Card className="bg-card border-border/50 rounded-2xl shadow-card mb-8">
            <CardContent className="p-6 space-y-6">
              <h3 className="font-serif text-lg font-medium text-foreground">Teacher Profile</h3>
              
              <div className="space-y-2">
                <Label htmlFor="bio" className="font-medium">Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell students about yourself and your teaching style..."
                  value={profile.bio || ''}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  className="rounded-xl min-h-[100px]"
                  data-testid="bio-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="experience" className="font-medium">Years of Experience</Label>
                <Input
                  id="experience"
                  type="number"
                  min="0"
                  value={profile.years_experience || ''}
                  onChange={(e) => setProfile({ ...profile, years_experience: parseInt(e.target.value) || 0 })}
                  className="rounded-xl w-32"
                  data-testid="experience-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="specialties" className="font-medium">Specialties (comma-separated)</Label>
                <Input
                  id="specialties"
                  placeholder="Hatha, Vinyasa, Meditation..."
                  value={profile.specialties?.join(', ') || ''}
                  onChange={(e) => setProfile({ ...profile, specialties: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  className="rounded-xl"
                  data-testid="specialties-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="certifications" className="font-medium">Certifications (comma-separated)</Label>
                <Input
                  id="certifications"
                  placeholder="RYT-200, E-RYT-500..."
                  value={profile.certifications?.join(', ') || ''}
                  onChange={(e) => setProfile({ ...profile, certifications: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  className="rounded-xl"
                  data-testid="certifications-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact" className="font-medium">Contact Info (Optional)</Label>
                <Input
                  id="contact"
                  placeholder="Phone, website, social media..."
                  value={profile.contact_info || ''}
                  onChange={(e) => setProfile({ ...profile, contact_info: e.target.value })}
                  className="rounded-xl"
                  data-testid="contact-input"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {user?.role === 'student' && (
          <Card className="bg-card border-border/50 rounded-2xl shadow-card mb-8">
            <CardContent className="p-6 space-y-6">
              <h3 className="font-serif text-lg font-medium text-foreground">Student Profile</h3>
              
              <div className="space-y-2">
                <Label className="font-medium">Experience Level</Label>
                <Select
                  value={profile.experience_level || 'beginner'}
                  onValueChange={(value) => setProfile({ ...profile, experience_level: value })}
                >
                  <SelectTrigger className="rounded-xl" data-testid="experience-level-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="health" className="font-medium">Health Considerations (Optional)</Label>
                <Textarea
                  id="health"
                  placeholder="Any injuries, limitations, or conditions your teacher should know about..."
                  value={profile.health_considerations || ''}
                  onChange={(e) => setProfile({ ...profile, health_considerations: e.target.value })}
                  className="rounded-xl"
                  data-testid="health-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="goals" className="font-medium">Goals (Optional)</Label>
                <Textarea
                  id="goals"
                  placeholder="What do you hope to achieve through your yoga practice?"
                  value={profile.goals || ''}
                  onChange={(e) => setProfile({ ...profile, goals: e.target.value })}
                  className="rounded-xl"
                  data-testid="goals-input"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-xl bg-primary text-primary-foreground h-12"
          data-testid="save-profile-btn"
        >
          <Save className="w-4 h-4 mr-2" />
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </main>
    </div>
  );
}
