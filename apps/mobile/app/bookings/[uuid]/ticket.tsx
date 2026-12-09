import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function DigitalTicketScreen() {
  const { uuid } = useLocalSearchParams<{ uuid: string }>();

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Ticket {uuid}</Text>
    </View>
  );
}
