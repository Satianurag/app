import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../store/userStore';
import { aiAPI, workoutAPI } from '../../services/api';

export default function AICoachScreen() {
  const { profile } = useUserStore();
  const [recommendation, setRecommendation] = useState('');
  const [loading, setLoading] = useState(false);

  const userId = profile?.user_id || 'demo_user';

  const getRecommendation = async () => {
    if (!profile) {
      Alert.alert('Setup Required', 'Please complete your profile first!');
      return;
    }

    setLoading(true);
    try {
      // Get recent workout history
      const workoutsRes = await workoutAPI.getAll(userId);
      const recentWorkouts = workoutsRes.data.slice(0, 5);
      const workoutHistory = recentWorkouts
        .map((w: any) => `${w.workout_type}: ${w.exercises.length} exercises, ${w.duration} min`)
        .join('; ');

      const response = await aiAPI.getRecommendations({
        user_id: userId,
        fitness_goal: profile.fitness_goal,
        activity_level: profile.activity_level,
        current_workout_history: workoutHistory || 'No recent workouts',
      });

      setRecommendation(response.data.recommendation);
    } catch (error) {
      console.error('Error getting AI recommendation:', error);
      Alert.alert('Error', 'Failed to get AI recommendation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>AI Fitness Coach</Text>
        <Text style={styles.subtitle}>Get personalized workout recommendations</Text>
      </View>

      <View style={styles.content}>
        {!recommendation && !loading && (
          <View style={styles.emptyState}>
            <View style={styles.iconContainer}>
              <Ionicons name="sparkles" size={64} color="#00D9FF" />
            </View>
            <Text style={styles.emptyTitle}>Your AI Fitness Coach</Text>
            <Text style={styles.emptyText}>
              Get personalized workout plans based on your goals, activity level, and workout
              history powered by advanced AI.
            </Text>
            
            <View style={styles.features}>
              <View style={styles.feature}>
                <Ionicons name="checkbox-outline" size={24} color="#00D9FF" />
                <Text style={styles.featureText}>Customized workout plans</Text>
              </View>
              <View style={styles.feature}>
                <Ionicons name="checkbox-outline" size={24} color="#00D9FF" />
                <Text style={styles.featureText}>Exercise recommendations</Text>
              </View>
              <View style={styles.feature}>
                <Ionicons name="checkbox-outline" size={24} color="#00D9FF" />
                <Text style={styles.featureText}>Nutrition guidance</Text>
              </View>
              <View style={styles.feature}>
                <Ionicons name="checkbox-outline" size={24} color="#00D9FF" />
                <Text style={styles.featureText}>Recovery tips</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.button}
              onPress={getRecommendation}
              disabled={loading}
            >
              <Ionicons name="sparkles" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Get AI Recommendation</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#00D9FF" />
            <Text style={styles.loadingText}>Generating your personalized plan...</Text>
          </View>
        )}

        {recommendation && !loading && (
          <View style={styles.recommendationContainer}>
            <View style={styles.recommendationHeader}>
              <View style={styles.badgeContainer}>
                <Ionicons name="sparkles" size={20} color="#00D9FF" />
                <Text style={styles.badgeText}>AI Generated</Text>
              </View>
              <TouchableOpacity onPress={getRecommendation}>
                <Ionicons name="refresh" size={24} color="#00D9FF" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.recommendationContent}>
              <Text style={styles.recommendationText}>{recommendation}</Text>
            </View>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setRecommendation('')}
            >
              <Text style={styles.secondaryButtonText}>Start New Session</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    padding: 24,
    paddingTop: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#8E8E93',
  },
  content: {
    padding: 24,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 32,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(0, 217, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  features: {
    width: '100%',
    marginBottom: 32,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  featureText: {
    fontSize: 16,
    color: '#AEAEB2',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00D9FF',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 8,
    width: '100%',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingTop: 64,
  },
  loadingText: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 24,
  },
  recommendationContainer: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 20,
  },
  recommendationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 217, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#00D9FF',
  },
  recommendationContent: {
    marginBottom: 20,
  },
  recommendationText: {
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 24,
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    paddingVertical: 14,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#00D9FF',
  },
});
