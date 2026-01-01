import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../store/userStore';
import { profileAPI } from '../../services/api';

export default function ProfileScreen() {
  const { profile, setProfile } = useUserStore();
  const [name, setName] = useState(profile?.name || '');
  const [age, setAge] = useState(profile?.age?.toString() || '');
  const [height, setHeight] = useState(profile?.height?.toString() || '');
  const [currentWeight, setCurrentWeight] = useState(profile?.current_weight?.toString() || '');
  const [goalWeight, setGoalWeight] = useState(profile?.goal_weight?.toString() || '');
  const [fitnessGoal, setFitnessGoal] = useState(profile?.fitness_goal || 'general');
  const [activityLevel, setActivityLevel] = useState(profile?.activity_level || 'moderate');
  const [saving, setSaving] = useState(false);

  const userId = profile?.user_id || 'demo_user';

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await profileAPI.get(userId);
      const profileData = response.data;
      setProfile(profileData);
      setName(profileData.name);
      setAge(profileData.age?.toString() || '');
      setHeight(profileData.height?.toString() || '');
      setCurrentWeight(profileData.current_weight?.toString() || '');
      setGoalWeight(profileData.goal_weight?.toString() || '');
      setFitnessGoal(profileData.fitness_goal);
      setActivityLevel(profileData.activity_level);
    } catch (error) {
      console.log('No existing profile, will create new');
    }
  };

  const saveProfile = async () => {
    if (!name) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    setSaving(true);
    try {
      const profileData = {
        user_id: userId,
        name,
        age: age ? parseInt(age) : undefined,
        height: height ? parseFloat(height) : undefined,
        current_weight: currentWeight ? parseFloat(currentWeight) : undefined,
        goal_weight: goalWeight ? parseFloat(goalWeight) : undefined,
        fitness_goal: fitnessGoal,
        activity_level: activityLevel,
      };

      await profileAPI.create(profileData);
      setProfile(profileData as any);
      Alert.alert('Success', 'Profile saved successfully!');
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const fitnessGoals = [
    { value: 'weight_loss', label: 'Weight Loss', icon: 'trending-down' },
    { value: 'muscle_gain', label: 'Muscle Gain', icon: 'barbell' },
    { value: 'endurance', label: 'Endurance', icon: 'bicycle' },
    { value: 'general', label: 'General Fitness', icon: 'fitness' },
  ];

  const activityLevels = [
    { value: 'sedentary', label: 'Sedentary' },
    { value: 'light', label: 'Light' },
    { value: 'moderate', label: 'Moderate' },
    { value: 'active', label: 'Active' },
    { value: 'very_active', label: 'Very Active' },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={saveProfile}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={48} color="#00D9FF" />
          </View>
        </View>

        {/* Basic Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          
          <Text style={styles.label}>Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your name"
            placeholderTextColor="#8E8E93"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Age</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your age"
            placeholderTextColor="#8E8E93"
            keyboardType="numeric"
            value={age}
            onChangeText={setAge}
          />

          <Text style={styles.label}>Height (cm)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your height"
            placeholderTextColor="#8E8E93"
            keyboardType="decimal-pad"
            value={height}
            onChangeText={setHeight}
          />
        </View>

        {/* Weight Goals */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weight Goals</Text>
          
          <Text style={styles.label}>Current Weight (kg)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter current weight"
            placeholderTextColor="#8E8E93"
            keyboardType="decimal-pad"
            value={currentWeight}
            onChangeText={setCurrentWeight}
          />

          <Text style={styles.label}>Goal Weight (kg)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter goal weight"
            placeholderTextColor="#8E8E93"
            keyboardType="decimal-pad"
            value={goalWeight}
            onChangeText={setGoalWeight}
          />
        </View>

        {/* Fitness Goal */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fitness Goal</Text>
          <View style={styles.goalsGrid}>
            {fitnessGoals.map((goal) => (
              <TouchableOpacity
                key={goal.value}
                style={[
                  styles.goalCard,
                  fitnessGoal === goal.value && styles.goalCardActive,
                ]}
                onPress={() => setFitnessGoal(goal.value)}
              >
                <Ionicons
                  name={goal.icon as any}
                  size={28}
                  color={fitnessGoal === goal.value ? '#00D9FF' : '#8E8E93'}
                />
                <Text
                  style={[
                    styles.goalText,
                    fitnessGoal === goal.value && styles.goalTextActive,
                  ]}
                >
                  {goal.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Activity Level */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity Level</Text>
          <View style={styles.activityContainer}>
            {activityLevels.map((level) => (
              <TouchableOpacity
                key={level.value}
                style={[
                  styles.activityButton,
                  activityLevel === level.value && styles.activityButtonActive,
                ]}
                onPress={() => setActivityLevel(level.value)}
              >
                <Text
                  style={[
                    styles.activityButtonText,
                    activityLevel === level.value && styles.activityButtonTextActive,
                  ]}
                >
                  {level.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="sparkles" size={20} color="#00D9FF" />
              <Text style={styles.infoText}>FitGenius - AI Fitness Tracker</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="code-slash" size={20} color="#8E8E93" />
              <Text style={styles.infoText}>Version 1.0.0</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="server" size={20} color="#8E8E93" />
              <Text style={styles.infoText}>Powered by GPT-5.2</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 32 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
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
  saveButton: {
    backgroundColor: '#00D9FF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    padding: 24,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1C1C1E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#AEAEB2',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#FFFFFF',
  },
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  goalCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1C1C1E',
  },
  goalCardActive: {
    borderColor: '#00D9FF',
    backgroundColor: 'rgba(0, 217, 255, 0.1)',
  },
  goalText: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 8,
    textAlign: 'center',
  },
  goalTextActive: {
    color: '#00D9FF',
    fontWeight: '600',
  },
  activityContainer: {
    gap: 8,
  },
  activityButton: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#1C1C1E',
  },
  activityButtonActive: {
    borderColor: '#00D9FF',
    backgroundColor: 'rgba(0, 217, 255, 0.1)',
  },
  activityButtonText: {
    fontSize: 16,
    color: '#8E8E93',
  },
  activityButtonTextActive: {
    color: '#00D9FF',
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#AEAEB2',
  },
});
