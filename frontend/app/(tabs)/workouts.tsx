import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../store/userStore';
import { workoutAPI, exerciseAPI } from '../../services/api';

export default function WorkoutsScreen() {
  const { profile } = useUserStore();
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [exercises, setExercises] = useState<any[]>([]);
  const [selectedType, setSelectedType] = useState('strength');
  
  // Form state
  const [exerciseName, setExerciseName] = useState('');
  const [sets, setSets] = useState('');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [duration, setDuration] = useState('');
  const [calories, setCalories] = useState('');
  const [notes, setNotes] = useState('');
  const [currentExercises, setCurrentExercises] = useState<any[]>([]);

  const userId = profile?.user_id || 'demo_user';

  useEffect(() => {
    loadWorkouts();
  }, []);

  const loadWorkouts = async () => {
    try {
      const response = await workoutAPI.getAll(userId);
      setWorkouts(response.data);
    } catch (error) {
      console.error('Error loading workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const addExercise = () => {
    if (!exerciseName || !sets || !reps) {
      Alert.alert('Error', 'Please fill in exercise name, sets, and reps');
      return;
    }

    const exercise = {
      name: exerciseName,
      sets: parseInt(sets),
      reps: parseInt(reps),
      weight: weight ? parseFloat(weight) : undefined,
      duration: undefined,
      notes: undefined,
    };

    setCurrentExercises([...currentExercises, exercise]);
    setExerciseName('');
    setSets('');
    setReps('');
    setWeight('');
  };

  const removeExercise = (index: number) => {
    setCurrentExercises(currentExercises.filter((_, i) => i !== index));
  };

  const saveWorkout = async () => {
    if (currentExercises.length === 0) {
      Alert.alert('Error', 'Please add at least one exercise');
      return;
    }

    if (!duration) {
      Alert.alert('Error', 'Please enter workout duration');
      return;
    }

    try {
      const workout = {
        user_id: userId,
        workout_type: selectedType,
        exercises: currentExercises,
        duration: parseInt(duration),
        calories_burned: calories ? parseInt(calories) : undefined,
        notes: notes || undefined,
      };

      await workoutAPI.create(workout);
      Alert.alert('Success', 'Workout logged successfully!');
      setModalVisible(false);
      resetForm();
      loadWorkouts();
    } catch (error) {
      console.error('Error saving workout:', error);
      Alert.alert('Error', 'Failed to save workout');
    }
  };

  const resetForm = () => {
    setCurrentExercises([]);
    setExerciseName('');
    setSets('');
    setReps('');
    setWeight('');
    setDuration('');
    setCalories('');
    setNotes('');
    setSelectedType('strength');
  };

  const deleteWorkout = async (workoutId: string) => {
    Alert.alert(
      'Delete Workout',
      'Are you sure you want to delete this workout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await workoutAPI.delete(workoutId);
              loadWorkouts();
            } catch (error) {
              console.error('Error deleting workout:', error);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00D9FF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>My Workouts</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {workouts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={64} color="#8E8E93" />
            <Text style={styles.emptyText}>No workouts yet</Text>
            <Text style={styles.emptySubtext}>Start tracking your fitness journey!</Text>
          </View>
        ) : (
          workouts.map((workout, index) => (
            <TouchableOpacity
              key={index}
              style={styles.workoutCard}
              onLongPress={() => deleteWorkout(workout.id)}
            >
              <View style={styles.workoutHeader}>
                <View>
                  <Text style={styles.workoutType}>{workout.workout_type}</Text>
                  <Text style={styles.workoutDate}>
                    {new Date(workout.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
                <View style={styles.workoutStats}>
                  <Text style={styles.workoutDuration}>{workout.duration} min</Text>
                  {workout.calories_burned && (
                    <Text style={styles.workoutCalories}>
                      {workout.calories_burned} cal
                    </Text>
                  )}
                </View>
              </View>
              <View style={styles.exercisesList}>
                {workout.exercises.map((ex: any, idx: number) => (
                  <Text key={idx} style={styles.exerciseText}>
                    • {ex.name}: {ex.sets}x{ex.reps}
                    {ex.weight ? ` @ ${ex.weight}kg` : ''}
                  </Text>
                ))}
              </View>
              {workout.notes && (
                <Text style={styles.workoutNotes}>{workout.notes}</Text>
              )}
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Add Workout Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Log Workout</Text>
            <TouchableOpacity onPress={saveWorkout}>
              <Text style={styles.saveButton}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Workout Type */}
            <Text style={styles.label}>Workout Type</Text>
            <View style={styles.typeSelector}>
              {['strength', 'cardio', 'flexibility', 'sports'].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    selectedType === type && styles.typeButtonActive,
                  ]}
                  onPress={() => setSelectedType(type)}
                >
                  <Text
                    style={[
                      styles.typeButtonText,
                      selectedType === type && styles.typeButtonTextActive,
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Add Exercise Section */}
            <Text style={styles.sectionTitle}>Add Exercises</Text>
            <View style={styles.exerciseForm}>
              <TextInput
                style={styles.input}
                placeholder="Exercise name"
                placeholderTextColor="#8E8E93"
                value={exerciseName}
                onChangeText={setExerciseName}
              />
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.smallInput]}
                  placeholder="Sets"
                  placeholderTextColor="#8E8E93"
                  keyboardType="numeric"
                  value={sets}
                  onChangeText={setSets}
                />
                <TextInput
                  style={[styles.input, styles.smallInput]}
                  placeholder="Reps"
                  placeholderTextColor="#8E8E93"
                  keyboardType="numeric"
                  value={reps}
                  onChangeText={setReps}
                />
                <TextInput
                  style={[styles.input, styles.smallInput]}
                  placeholder="Weight (kg)"
                  placeholderTextColor="#8E8E93"
                  keyboardType="numeric"
                  value={weight}
                  onChangeText={setWeight}
                />
              </View>
              <TouchableOpacity style={styles.addExerciseButton} onPress={addExercise}>
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.addExerciseText}>Add Exercise</Text>
              </TouchableOpacity>
            </View>

            {/* Current Exercises */}
            {currentExercises.length > 0 && (
              <View style={styles.currentExercises}>
                <Text style={styles.label}>Exercises ({currentExercises.length})</Text>
                {currentExercises.map((ex, idx) => (
                  <View key={idx} style={styles.exerciseItem}>
                    <Text style={styles.exerciseItemText}>
                      {ex.name}: {ex.sets}x{ex.reps}
                      {ex.weight ? ` @ ${ex.weight}kg` : ''}
                    </Text>
                    <TouchableOpacity onPress={() => removeExercise(idx)}>
                      <Ionicons name="trash" size={20} color="#FF3B30" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Workout Details */}
            <Text style={styles.label}>Workout Details</Text>
            <TextInput
              style={styles.input}
              placeholder="Duration (minutes)"
              placeholderTextColor="#8E8E93"
              keyboardType="numeric"
              value={duration}
              onChangeText={setDuration}
            />
            <TextInput
              style={styles.input}
              placeholder="Calories burned (optional)"
              placeholderTextColor="#8E8E93"
              keyboardType="numeric"
              value={calories}
              onChangeText={setCalories}
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Notes (optional)"
              placeholderTextColor="#8E8E93"
              multiline
              numberOfLines={3}
              value={notes}
              onChangeText={setNotes}
            />
            <View style={{ height: 32 }} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingTop: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#00D9FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workoutCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 24,
    marginBottom: 16,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  workoutType: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  workoutDate: {
    fontSize: 14,
    color: '#8E8E93',
  },
  workoutStats: {
    alignItems: 'flex-end',
  },
  workoutDuration: {
    fontSize: 16,
    fontWeight: '600',
    color: '#00D9FF',
  },
  workoutCalories: {
    fontSize: 14,
    color: '#FF6B35',
    marginTop: 4,
  },
  exercisesList: {
    marginTop: 8,
  },
  exerciseText: {
    fontSize: 14,
    color: '#AEAEB2',
    marginBottom: 4,
  },
  workoutNotes: {
    fontSize: 14,
    color: '#8E8E93',
    fontStyle: 'italic',
    marginTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
    marginTop: 64,
  },
  emptyText: {
    fontSize: 18,
    color: '#8E8E93',
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#636366',
    marginTop: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveButton: {
    fontSize: 16,
    color: '#00D9FF',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#AEAEB2',
    marginBottom: 8,
    marginTop: 16,
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#3A3A3C',
  },
  typeButtonActive: {
    backgroundColor: '#00D9FF',
    borderColor: '#00D9FF',
  },
  typeButtonText: {
    fontSize: 14,
    color: '#AEAEB2',
    textTransform: 'capitalize',
  },
  typeButtonTextActive: {
    color: '#000000',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 24,
    marginBottom: 12,
  },
  exerciseForm: {
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  smallInput: {
    flex: 1,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  addExerciseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00D9FF',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  addExerciseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  currentExercises: {
    marginTop: 16,
  },
  exerciseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  exerciseItemText: {
    fontSize: 14,
    color: '#FFFFFF',
  },
});
