import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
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
import { toast } from 'sonner';
import { 
  ArrowLeft, Plus, Trash2, GripVertical, Save, Upload, Eye
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function YogaRoutineCreator() {
  const navigate = useNavigate();
  const { routineId } = useParams();
  const isEditing = !!routineId;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    difficulty: 'beginner',
    estimated_duration: 30,
    poses: [],
    is_draft: true
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (isEditing) {
      fetchRoutine();
    }
  }, [routineId]);

  const fetchRoutine = async () => {
    try {
      const res = await fetch(`${API_URL}/api/routines/yoga/${routineId}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setFormData(data);
      }
    } catch (error) {
      toast.error('Failed to load routine');
    }
  };

  const handleSubmit = async (isDraft = true) => {
    if (!formData.title.trim()) {
      toast.error('Please enter a title');
      return;
    }

    setLoading(true);
    try {
      const url = isEditing 
        ? `${API_URL}/api/routines/yoga/${routineId}`
        : `${API_URL}/api/routines/yoga`;
      
      const res = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...formData, is_draft: isDraft })
      });

      if (res.ok) {
        toast.success(isDraft ? 'Routine saved as draft' : 'Routine published!');
        navigate('/teacher');
      } else {
        throw new Error('Failed to save routine');
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const addPose = () => {
    const newPose = {
      pose_id: `pose_${Date.now()}`,
      name: '',
      image_url: '',
      instructions: '',
      duration_seconds: 30,
      repetitions: null,
      order: formData.poses.length
    };
    setFormData({ ...formData, poses: [...formData.poses, newPose] });
  };

  const updatePose = (index, field, value) => {
    const updatedPoses = [...formData.poses];
    updatedPoses[index] = { ...updatedPoses[index], [field]: value };
    setFormData({ ...formData, poses: updatedPoses });
  };

  const removePose = (index) => {
    const updatedPoses = formData.poses.filter((_, i) => i !== index);
    // Update order for remaining poses
    updatedPoses.forEach((pose, i) => pose.order = i);
    setFormData({ ...formData, poses: updatedPoses });
  };

  const movePose = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= formData.poses.length) return;
    
    const updatedPoses = [...formData.poses];
    [updatedPoses[index], updatedPoses[newIndex]] = [updatedPoses[newIndex], updatedPoses[index]];
    updatedPoses.forEach((pose, i) => pose.order = i);
    setFormData({ ...formData, poses: updatedPoses });
  };

  const handleImageUpload = async (index, file) => {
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
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);

      const res = await fetch(`${API_URL}/api/upload`, {
        method: 'POST',
        credentials: 'include',
        body: formDataUpload
      });

      if (res.ok) {
        const data = await res.json();
        updatePose(index, 'image_url', data.url);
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

  return (
    <div className="min-h-screen bg-background" data-testid="yoga-routine-creator">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/40">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/teacher')}
              className="rounded-full"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-serif text-xl font-medium text-foreground">
              {isEditing ? 'Edit Yoga Routine' : 'Create Yoga Routine'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => handleSubmit(true)}
              disabled={loading}
              className="rounded-full"
              data-testid="save-draft-btn"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Draft
            </Button>
            <Button
              onClick={() => handleSubmit(false)}
              disabled={loading}
              className="rounded-full bg-primary text-primary-foreground"
              data-testid="publish-btn"
            >
              Publish
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Basic Info */}
        <Card className="bg-card border-border/50 rounded-2xl shadow-card mb-8">
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title" className="font-medium">Title</Label>
              <Input
                id="title"
                placeholder="e.g., Morning Sun Salutation"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="rounded-xl"
                data-testid="routine-title-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="font-medium">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe what this routine focuses on..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="rounded-xl min-h-[100px]"
                data-testid="routine-description-input"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="font-medium">Difficulty</Label>
                <Select
                  value={formData.difficulty}
                  onValueChange={(value) => setFormData({ ...formData, difficulty: value })}
                >
                  <SelectTrigger className="rounded-xl" data-testid="difficulty-select">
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
                <Label htmlFor="duration" className="font-medium">Estimated Duration (min)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="1"
                  value={formData.estimated_duration}
                  onChange={(e) => setFormData({ ...formData, estimated_duration: parseInt(e.target.value) || 0 })}
                  className="rounded-xl"
                  data-testid="duration-input"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Poses */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium text-foreground">Poses</h2>
          <Button
            onClick={addPose}
            className="rounded-full bg-primary text-primary-foreground"
            data-testid="add-pose-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Pose
          </Button>
        </div>

        {formData.poses.length === 0 ? (
          <Card className="bg-muted/30 border-dashed border-border rounded-2xl">
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground mb-4">No poses added yet</p>
              <Button
                onClick={addPose}
                className="rounded-full bg-primary text-primary-foreground"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add your first pose
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {formData.poses.map((pose, index) => (
              <Card key={pose.pose_id} className="bg-card border-border/50 rounded-2xl shadow-card">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col gap-1 pt-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => movePose(index, -1)}
                        disabled={index === 0}
                      >
                        <GripVertical className="w-4 h-4 rotate-90" />
                      </Button>
                      <span className="text-sm font-medium text-muted-foreground text-center">
                        {index + 1}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => movePose(index, 1)}
                        disabled={index === formData.poses.length - 1}
                      >
                        <GripVertical className="w-4 h-4 rotate-90" />
                      </Button>
                    </div>

                    <div className="flex-1 space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="font-medium">Pose Name</Label>
                          <Input
                            placeholder="e.g., Downward Dog"
                            value={pose.name}
                            onChange={(e) => updatePose(index, 'name', e.target.value)}
                            className="rounded-xl"
                            data-testid={`pose-name-input-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-medium">Duration (seconds)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={pose.duration_seconds}
                            onChange={(e) => updatePose(index, 'duration_seconds', parseInt(e.target.value) || 0)}
                            className="rounded-xl"
                            data-testid={`pose-duration-input-${index}`}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium">Instructions</Label>
                        <Textarea
                          placeholder="Step-by-step instructions for this pose..."
                          value={pose.instructions}
                          onChange={(e) => updatePose(index, 'instructions', e.target.value)}
                          className="rounded-xl min-h-[80px]"
                          data-testid={`pose-instructions-input-${index}`}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium">Image</Label>
                        <div className="flex items-center gap-4">
                          {pose.image_url ? (
                            <img
                              src={pose.image_url}
                              alt={pose.name}
                              className="w-24 h-24 object-cover rounded-xl"
                            />
                          ) : (
                            <div className="w-24 h-24 bg-muted rounded-xl flex items-center justify-center">
                              <Upload className="w-6 h-6 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <Input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(e) => handleImageUpload(index, e.target.files[0])}
                              className="hidden"
                              id={`pose-image-${index}`}
                            />
                            <Label
                              htmlFor={`pose-image-${index}`}
                              className="cursor-pointer inline-flex items-center px-4 py-2 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                            >
                              <Upload className="w-4 h-4 mr-2" />
                              {uploading ? 'Uploading...' : 'Upload Image'}
                            </Label>
                          </div>
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removePose(index)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      data-testid={`remove-pose-btn-${index}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Preview Link */}
        {isEditing && (
          <div className="mt-8 text-center">
            <Link
              to={`/routine/yoga/${routineId}`}
              className="text-primary hover:underline inline-flex items-center"
            >
              <Eye className="w-4 h-4 mr-2" />
              Preview Routine
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
