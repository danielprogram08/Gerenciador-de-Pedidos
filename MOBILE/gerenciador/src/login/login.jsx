import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import SpinnerLoading from '../components/spinner-loading/spinner';
import { apiFetch } from '../services/api';
import { salvarToken } from '../services/auth';
import { colors } from '../theme';

const logo = require('../../assets/Neide.jpg');

function Login() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [inputLogin, setInputLogin] = useState('');
  const [inputSenha, setInputSenha] = useState('');

  const handleLogin = async () => {
    const login = inputLogin.trim();
    const senha = inputSenha;

    if (!login || !senha) {
      Alert.alert('Atenção', 'Preencha os campos de login e senha para acessar o sistema!');
      return;
    }

    setLoading(true);

    try {
      const response = await apiFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, senha }),
      });

      if (!response.ok) {
        const error = new Error(`Erro HTTP: ${response.status}`);
        error.status = response.status;
        throw error;
      }

      const data = await response.json();
      await salvarToken(data.token);
      setInputLogin('');
      setInputSenha('');
      router.replace('/home');
    } catch (error) {
      if (error.status === 403) {
        Alert.alert('Erro', 'Login ou senha incorretos! Tente novamente.');
      } else {
        Alert.alert('Erro', 'Erro ao fazer login no sistema. Tente novamente mais tarde.');
        console.error(error);
      }
      setInputLogin('');
      setInputSenha('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.loginContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.loginForm}>
          <Image source={logo} style={styles.logo} resizeMode="cover" />
          <View style={styles.campo}>
            <Text style={styles.label}>Login</Text>
            <TextInput
              style={styles.input}
              placeholder="Login:"
              placeholderTextColor="rgba(0, 0, 0, 0.5)"
              value={inputLogin}
              onChangeText={setInputLogin}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          <View style={styles.campo}>
            <Text style={styles.label}>Senha</Text>
            <TextInput
              style={styles.input}
              placeholder="Senha:"
              placeholderTextColor="rgba(0, 0, 0, 0.5)"
              value={inputSenha}
              onChangeText={setInputSenha}
              secureTextEntry
            />
          </View>
          <Pressable
            style={({ pressed }) => [styles.botao, pressed && styles.botaoPressed]}
            onPress={handleLogin}
            disabled={loading}
          >
            {!loading && <Text style={styles.tituloBtn}>Entrar</Text>}
            {loading && <SpinnerLoading />}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loginContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  loginForm: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    width: '90%',
    borderWidth: 3,
    borderColor: colors.black,
    paddingVertical: 40,
    paddingHorizontal: 12,
  },
  logo: {
    width: '90%',
    height: 160,
    borderWidth: 3,
    borderColor: colors.black,
    marginBottom: 10,
  },
  campo: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  label: {
    marginTop: 10,
    fontWeight: 'bold',
    fontSize: 28,
    color: colors.black,
  },
  input: {
    width: '85%',
    height: 44,
    backgroundColor: colors.inputBg,
    borderWidth: 3,
    borderColor: colors.black,
    fontWeight: 'bold',
    fontSize: 20,
    paddingLeft: 20,
    color: colors.black,
  },
  botao: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 72,
    width: 245,
    marginTop: 30,
    backgroundColor: colors.green,
    borderRadius: 10,
  },
  botaoPressed: {
    backgroundColor: colors.greenBright,
    transform: [{ scale: 1.05 }],
  },
  tituloBtn: {
    color: colors.white,
    fontSize: 28,
    fontWeight: 'bold',
  },
});

export default Login;
