import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function MovieDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Movie #{id}</Text>
    </View>
  );
}
