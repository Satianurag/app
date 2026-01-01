import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useUserStore } from '../../store/userStore';
import { progressAPI } from '../../services/api';
import { LineChart } from 'react-native-gifted-charts';

export default function ProgressScreen() {
  const { profile } = useUserStore();
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);

  // Form state
  const [weight, setWeight] = useState('');
  const [photoBase64, setPhotoBase64] = useState('');
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [arms, setArms] = useState('');
  const [thighs, setThighs] = useState('');
  const [notes, setNotes] = useState('');

  const userId = profile?.user_id || 'demo_user';

  useEffect(() => {
    loadProgress();
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions');
    }
  };

  const loadProgress = async () => {
    try {
      const response = await progressAPI.getAll(userId);
      setEntries(response.data);
    } catch (error) {
      console.error('Error loading progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImagePickerAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setPhotoBase64(`data:image/jpeg;base64,${result.assets[0].base64}`);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const saveProgress = async () => {
    if (!weight && !photoBase64 && !chest && !waist && !hips && !arms && !thighs) {
      Alert.alert('Error', 'Please enter at least one measurement or photo');
      return;
    }

    try {
      const entry = {
        user_id: userId,
        weight: weight ? parseFloat(weight) : undefined,
        photo: photoBase64 || undefined,
        chest: chest ? parseFloat(chest) : undefined,
        waist: waist ? parseFloat(waist) : undefined,
        hips: hips ? parseFloat(hips) : undefined,
        arms: arms ? parseFloat(arms) : undefined,
        thighs: thighs ? parseFloat(thighs) : undefined,
        notes: notes || undefined,
      };

      await progressAPI.create(entry);
      Alert.alert('Success', 'Progress saved successfully!');
      setModalVisible(false);
      resetForm();
      loadProgress();
    } catch (error) {
      console.error('Error saving progress:', error);
      Alert.alert('Error', 'Failed to save progress');
    }
  };

  const resetForm = () => {
    setWeight('');
    setPhotoBase64('');
    setChest('');
    setWaist('');
    setHips('');
    setArms('');
    setThighs('');
    setNotes('');
  };

  const getWeightData = () => {
    const weightEntries = entries
      .filter((e) => e.weight)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    if (weightEntries.length === 0) return [];

    return weightEntries.map((e) => ({
      value: e.weight,
      label: new Date(e.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    }));
  };

  const weightData = getWeightData();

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
          <Text style={styles.title}>Progress</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Weight Chart */}
        {weightData.length > 0 && (
          <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Weight Progress</Text>
            <View style={styles.chartWrapper}>
              <LineChart
                data={weightData}
                width={320}
                height={200}
                spacing={weightData.length > 5 ? 40 : 60}
                color="#00D9FF"
                thickness={3}
                startFillColor="rgba(0, 217, 255, 0.3)"
                endFillColor="rgba(0, 217, 255, 0.01)"
                startOpacity={0.9}
                endOpacity={0.2}
                initialSpacing={20}
                noOfSections={4}
                yAxisColor="#3A3A3C"
                xAxisColor="#3A3A3C"
                yAxisTextStyle={{ color: '#8E8E93' }}
                xAxisLabelTextStyle={{ color: '#8E8E93', fontSize: 10 }}
                hideDataPoints={false}
                dataPointsColor="#00D9FF"
                dataPointsRadius={4}
                curved
                areaChart
              />
            </View>
          </View>
        )}

        {/* Progress Photos */}
        {entries.some((e) => e.photo) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Progress Photos</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.photosContainer}>
                {entries
                  .filter((e) => e.photo)
                  .map((entry, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.photoCard}
                      onPress={() => {
                        setSelectedPhoto(entry.photo);
                        setPhotoModalVisible(true);
                      }}
                    >
                      <Image source={{ uri: entry.photo }} style={styles.photo} />
                      <Text style={styles.photoDate}>
                        {new Date(entry.created_at).toLocaleDateString()}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Measurements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Measurements</Text>
          {entries.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="stats-chart-outline" size={48} color="#8E8E93" />
              <Text style={styles.emptyText}>No progress entries yet</Text>
              <Text style={styles.emptySubtext}>Start tracking your journey!</Text>
            </View>
          ) : (
            entries.slice(0, 5).map((entry, index) => (
              <View key={index} style={styles.entryCard}>
                <View style={styles.entryHeader}>
                  <Text style={styles.entryDate}>
                    {new Date(entry.created_at).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
                <View style={styles.measurements}>
                  {entry.weight && (
                    <Text style={styles.measurement}>Weight: {entry.weight} kg</Text>
                  )}
                  {entry.chest && <Text style={styles.measurement}>Chest: {entry.chest} cm</Text>}
                  {entry.waist && <Text style={styles.measurement}>Waist: {entry.waist} cm</Text>}
                  {entry.hips && <Text style={styles.measurement}>Hips: {entry.hips} cm</Text>}
                  {entry.arms && <Text style={styles.measurement}>Arms: {entry.arms} cm</Text>}
                  {entry.thighs && <Text style={styles.measurement}>Thighs: {entry.thighs} cm</Text>}
                </View>
                {entry.notes && <Text style={styles.entryNotes}>{entry.notes}</Text>}
              </View>
            ))
          )}
        </View>
        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Add Progress Modal */}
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
            <Text style={styles.modalTitle}>Add Progress</Text>
            <TouchableOpacity onPress={saveProgress}>
              <Text style={styles.saveButton}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Photo */}
            <Text style={styles.label}>Progress Photo</Text>
            <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
              {photoBase64 ? (
                <Image source={{ uri: photoBase64 }} style={styles.previewPhoto} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Ionicons name="camera" size={48} color="#8E8E93" />
                  <Text style={styles.photoPlaceholderText}>Take Photo</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Weight */}
            <Text style={styles.label}>Weight (kg)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter weight"
              placeholderTextColor="#8E8E93"
              keyboardType="decimal-pad"
              value={weight}
              onChangeText={setWeight}
            />

            {/* Body Measurements */}
            <Text style={styles.label}>Body Measurements (cm)</Text>
            <TextInput
              style={styles.input}
              placeholder="Chest"
              placeholderTextColor="#8E8E93"
              keyboardType="decimal-pad"
              value={chest}
              onChangeText={setChest}
            />
            <TextInput
              style={styles.input}
              placeholder="Waist"
              placeholderTextColor="#8E8E93"
              keyboardType="decimal-pad"
              value={waist}
              onChangeText={setWaist}
            />
            <TextInput
              style={styles.input}
              placeholder="Hips"
              placeholderTextColor="#8E8E93"
              keyboardType="decimal-pad"
              value={hips}
              onChangeText={setHips}
            />
            <TextInput
              style={styles.input}
              placeholder="Arms"
              placeholderTextColor="#8E8E93"
              keyboardType="decimal-pad"
              value={arms}
              onChangeText={setArms}
            />
            <TextInput
              style={styles.input}
              placeholder="Thighs"
              placeholderTextColor="#8E8E93"
              keyboardType="decimal-pad"
              value={thighs}
              onChangeText={setThighs}
            />

            {/* Notes */}
            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="How do you feel today?"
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

      {/* Photo View Modal */}
      <Modal
        visible={photoModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setPhotoModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.photoViewModal}
          activeOpacity={1}
          onPress={() => setPhotoModalVisible(false)}
        >
          <View style={styles.photoViewContainer}>
            {selectedPhoto && (
              <Image source={{ uri: selectedPhoto }} style={styles.fullPhoto} />
            )}
            <TouchableOpacity
              style={styles.closePhotoButton}
              onPress={() => setPhotoModalVisible(false)}
            >
              <Ionicons name="close" size={32} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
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
  chartContainer: {
    padding: 24,
    backgroundColor: '#1C1C1E',
    marginHorizontal: 24,
    marginBottom: 24,
    borderRadius: 16,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  chartWrapper: {
    alignItems: 'center',
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  photosContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  photoCard: {
    width: 140,
    marginRight: 12,
  },
  photo: {
    width: 140,
    height: 180,
    borderRadius: 12,
    backgroundColor: '#1C1C1E',
  },
  photoDate: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 8,
    textAlign: 'center',
  },
  entryCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  entryHeader: {
    marginBottom: 12,
  },
  entryDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  measurements: {
    gap: 6,
  },
  measurement: {
    fontSize: 14,
    color: '#AEAEB2',
  },
  entryNotes: {
    fontSize: 14,
    color: '#8E8E93',
    fontStyle: 'italic',
    marginTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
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
  input: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 12,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  photoButton: {
    marginBottom: 16,
  },
  previewPhoto: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    backgroundColor: '#1C1C1E',
  },
  photoPlaceholder: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#1C1C1E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#3A3A3C',
    borderStyle: 'dashed',
  },
  photoPlaceholderText: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 12,
  },
  photoViewModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoViewContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullPhoto: {
    width: '90%',
    height: '70%',
    resizeMode: 'contain',
  },
  closePhotoButton: {
    position: 'absolute',
    top: 60,
    right: 24,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(28, 28, 30, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
