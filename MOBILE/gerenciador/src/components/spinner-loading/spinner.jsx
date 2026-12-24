import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { colors } from '../../theme';

function SpinnerLoading({ color = colors.white, size = 'large' }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size={size} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default SpinnerLoading;
