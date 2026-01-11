import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';
import { 
  ArrowLeft, Plus, Trash2, GripVertical, Save, Upload, Eye, Wind
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function BreathingRoutineCreator() {
  const navigate = useNavigate();
  const { routineId } = useParams();
  const isEditing = !!routineId;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    total_duration: 10,
    exercises: [],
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
      const res = await fetch(`${API_URL}/api/routines/breathing/${routineId}`, {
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
        ? `${API_URL}/api/routines/breathing/${routineId}`
        : `${API_URL}/api/routines/breathing`;
      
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

  const addExercise = () => {
    const newExercise = {
      exercise_id: `ex_${Date.now()}`,
      name: '',
      image_url: '',
      instructions: '',
      inhale_seconds: 4,
      hold_seconds: 4,
      exhale_seconds: 4,
      pause_seconds: 0,
      cycles: 5,
      order: formData.exercises.length
    };
    setFormData({ ...formData, exercises: [...formData.exercises, newExercise] });
  };

  const updateExercise = (index, field, value) => {
    const updatedExercises = [...formData.exercises];
    updatedExercises[index] = { ...updatedExercises[index], [field]: value };
    setFormData({ ...formData, exercises: updatedExercises });
  };

  const removeExercise = (index) => {
    const updatedExercises = formData.exercises.filter((_, i) => i !== index);
    updatedExercises.forEach((ex, i) => ex.order = i);
    setFormData({ ...formData, exercises: updatedExercises });
  };

  const moveExercise = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= formData.exercises.length) return;
    
    const updatedExercises = [...formData.exercises];
    [updatedExercises[index], updatedExercises[newIndex]] = [updatedExercises[newIndex], updatedExercises[index]];
    updatedExercises.forEach((ex, i) => ex.order = i);
    setFormData({ ...formData, exercises: updatedExercises });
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
        updateExercise(index, 'image_url', data.url);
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
    <div className="min-h-screen bg-background" data-testid="breathing-routine-creator">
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
              {isEditing ? 'Edit Breathing Routine' : 'Create Breathing Routine'}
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
                placeholder="e.g., Box Breathing for Relaxation"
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
                placeholder="Describe the benefits and focus of this breathing routine..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="rounded-xl min-h-[100px]"
                data-testid="routine-description-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration" className="font-medium">Total Duration (min)</Label>
              <Input
                id="duration"
                type="number"
                min="1"
                value={formData.total_duration}
                onChange={(e) => setFormData({ ...formData, total_duration: parseInt(e.target.value) || 0 })}
                className="rounded-xl w-32"
                data-testid="duration-input"
              />
            </div>
          </CardContent>
        </Card>

        {/* Exercises */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium text-foreground">Breathing Exercises</h2>
          <Button
            onClick={addExercise}
            className="rounded-full bg-primary text-primary-foreground"
            data-testid="add-exercise-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Exercise
          </Button>
        </div>

        {formData.exercises.length === 0 ? (
          <Card className="bg-muted/30 border-dashed border-border rounded-2xl">
            <CardContent className="p-12 text-center">
              <Wind className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-4">No exercises added yet</p>
              <Button
                onClick={addExercise}
                className="rounded-full bg-primary text-primary-foreground"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add your first exercise
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {formData.exercises.map((exercise, index) => (
              <Card key={exercise.exercise_id} className="bg-card border-border/50 rounded-2xl shadow-card">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col gap-1 pt-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => moveExercise(index, -1)}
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
                        onClick={() => moveExercise(index, 1)}
                        disabled={index === formData.exercises.length - 1}
                      >
                        <GripVertical className="w-4 h-4 rotate-90" />
                      </Button>
                    </div>

                    <div className="flex-1 space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="font-medium">Exercise Name</Label>
                          <Input
                            placeholder="e.g., Box Breathing"
                            value={exercise.name}
                            onChange={(e) => updateExercise(index, 'name', e.target.value)}
                            className="rounded-xl"
                            data-testid={`exercise-name-input-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-medium">Cycles</Label>
                          <Input
                            type="number"
                            min="1"
                            value={exercise.cycles}
                            onChange={(e) => updateExercise(index, 'cycles', parseInt(e.target.value) || 1)}
                            className="rounded-xl"
                            data-testid={`exercise-cycles-input-${index}`}
                          />
                        </div>
                      </div>

                      {/* Timer Settings */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="space-y-2">
                          <Label className="font-medium text-sm">Inhale (sec)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={exercise.inhale_seconds}
                            onChange={(e) => updateExercise(index, 'inhale_seconds', parseInt(e.target.value) || 1)}
                            className="rounded-xl"
                            data-testid={`exercise-inhale-input-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-medium text-sm">Hold (sec)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={exercise.hold_seconds}
                            onChange={(e) => updateExercise(index, 'hold_seconds', parseInt(e.target.value) || 0)}
                            className="rounded-xl"
                            data-testid={`exercise-hold-input-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-medium text-sm">Exhale (sec)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={exercise.exhale_seconds}
                            onChange={(e) => updateExercise(index, 'exhale_seconds', parseInt(e.target.value) || 1)}
                            className="rounded-xl"
                            data-testid={`exercise-exhale-input-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-medium text-sm">Pause (sec)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={exercise.pause_seconds}
                            onChange={(e) => updateExercise(index, 'pause_seconds', parseInt(e.target.value) || 0)}
                            className="rounded-xl"
                            data-testid={`exercise-pause-input-${index}`}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium">Instructions</Label>
                        <Textarea
                          placeholder="Detailed instructions for this breathing exercise..."
                          value={exercise.instructions}
                          onChange={(e) => updateExercise(index, 'instructions', e.target.value)}
                          className="rounded-xl min-h-[80px]"
                          data-testid={`exercise-instructions-input-${index}`}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium">Image (Optional)</Label>
                        <div className="flex items-center gap-4">
                          {exercise.image_url ? (
                            <img
                              src={exercise.image_url}
                              alt={exercise.name}
                              className="w-24 h-24 object-cover rounded-xl"
                            />
                          ) : (
                            <div className="w-24 h-24 bg-muted rounded-xl flex items-center justify-center">
                              <Wind className="w-6 h-6 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <Input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(e) => handleImageUpload(index, e.target.files[0])}
                              className="hidden"
                              id={`exercise-image-${index}`}
                            />
                            <Label
                              htmlFor={`exercise-image-${index}`}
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
                      onClick={() => removeExercise(index)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      data-testid={`remove-exercise-btn-${index}`}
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
              to={`/routine/breathing/${routineId}`}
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
