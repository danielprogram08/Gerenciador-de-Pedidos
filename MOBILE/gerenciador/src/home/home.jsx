import { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { apiFetch, formatarDataPedido } from '../services/api';
import { removerToken } from '../services/auth';
import { setPedidoAtual, clearPedidoAtual } from '../store/pedidoStore';
import { colors } from '../theme';

const logo = require('../../assets/Neide.jpg');

function Home() {
  const router = useRouter();
  const [pedidos, setPedidos] = useState([]);
  const [atrasado, setAtrasado] = useState(false);
  const [pendente, setPendente] = useState(false);
  const [entregue, setEntregue] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const carregarPedidos = useCallback(async () => {
    try {
      const response = await apiFetch('/pedidos/projection', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          Alert.alert('Sessão expirada', 'Faça login novamente.');
          await removerToken();
          router.replace('/');
        }
        throw new Error(`Erro HTTP: ${response.status}`);
      }

      const data = await response.json();
      const agora = new Date();
      const pedidosAtualizados = data.map((pedido) => {
        const dataDoPedido = new Date(pedido.dataPedido);
        const horasPassadas = (agora - dataDoPedido) / (1000 * 60 * 60);

        if (horasPassadas > 1 && pedido.status?.toLowerCase() === 'pendente') {
          apiFetch(`/pedidos/atualizarStatus?id=${pedido.id}&novoStatus=atrasado`, {
            method: 'PUT',
          }).catch((error) => console.error('Erro ao atualizar status para atrasado:', error));

          return { ...pedido, status: 'atrasado' };
        }
        return pedido;
      });

      setPedidos(pedidosAtualizados);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      carregarPedidos();
    }, [carregarPedidos])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await carregarPedidos();
    setRefreshing(false);
  };

  const PedidoAtrasado = () => {
    setAtrasado(!atrasado);
    setPendente(false);
    setEntregue(false);
  };

  const PedidoPendente = () => {
    setPendente(!pendente);
    setAtrasado(false);
    setEntregue(false);
  };

  const PedidoEntregue = () => {
    setEntregue(!entregue);
    setAtrasado(false);
    setPendente(false);
  };

  const sair = async () => {
    await removerToken();
    router.replace('/');
  };

  const addPedido = () => {
    clearPedidoAtual();
    router.push('/AddEdit');
  };

  const infoPedido = async (id) => {
    try {
      const response = await apiFetch(`/pedidos/listar?id=${id}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error(`Erro HTTP: ${response.status}`);

      const dataPedido = await response.json();
      setPedidoAtual(dataPedido);
      router.push('/infoPedido');
    } catch (error) {
      console.error('Erro ao buscar os detalhes do pedido:', error);
      Alert.alert('Erro', 'Não foi possível carregar os dados deste pedido.');
    }
  };

  const deletePedido = (id) => {
    Alert.alert('Excluir pedido', 'Deseja realmente excluir este pedido?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await apiFetch(`/pedidos/excluir?id=${id}`, {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
            });

            if (!response.ok) throw new Error(`Erro HTTP: ${response.status}`);

            setPedidos((atual) => atual.filter((pedido) => pedido.id !== id));
          } catch (error) {
            console.error('Erro ao excluir o pedido:', error);
            Alert.alert('Erro', 'Não foi possível excluir o pedido.');
          }
        },
      },
    ]);
  };

  const pedidosFiltrados = pedidos.filter((pedido) => {
    if (atrasado) return pedido.status?.toLowerCase() === 'atrasado';
    if (pendente) return pedido.status?.toLowerCase() === 'pendente';
    if (entregue) return pedido.status?.toLowerCase() === 'entregue';
    return true;
  });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.titulo}>
          <Image source={logo} style={styles.logo} resizeMode="cover" />
          <View style={styles.tituloBanner}>
            <Text style={styles.tituloH1}>Gerenciador de Pedidos</Text>
          </View>
        </View>

        <View style={styles.status}>
          <Pressable
            style={[styles.filtro, atrasado ? styles.atrasado : styles.atrasadoTransparente]}
            onPress={PedidoAtrasado}
          >
            <Text style={[styles.filtroTexto, atrasado ? styles.textoBranco : styles.textoAtrasadoOff]}>
              Atrasado
            </Text>
          </Pressable>
          <Pressable
            style={[styles.filtro, pendente ? styles.pendente : styles.pendenteTransparente]}
            onPress={PedidoPendente}
          >
            <Text style={[styles.filtroTexto, pendente ? styles.textoPreto : styles.textoPendenteOff]}>
              Pendente
            </Text>
          </Pressable>
          <Pressable
            style={[styles.filtro, entregue ? styles.entregue : styles.entregueTransparente]}
            onPress={PedidoEntregue}
          >
            <Text style={[styles.filtroTexto, entregue ? styles.textoBranco : styles.textoEntregueOff]}>
              Entregue
            </Text>
          </Pressable>
        </View>

        <View style={styles.pedidos}>
          <View style={styles.tituloLista}>
            <Text style={[styles.coluna, styles.colunaId, styles.tituloListaTexto]}>ID</Text>
            <Text style={[styles.coluna, styles.colunaCliente, styles.tituloListaTexto]}>Cliente</Text>
            <Text style={[styles.coluna, styles.colunaData, styles.tituloListaTexto]}>Data do Pedido</Text>
            <View style={styles.colunaAcao} />
          </View>

          {pedidosFiltrados.map((pedido) => (
            <Pressable key={pedido.id} style={styles.lista} onPress={() => infoPedido(pedido.id)}>
              <Text style={[styles.coluna, styles.colunaId, styles.itemTexto]}>{pedido.id}</Text>
              <Text style={[styles.coluna, styles.colunaCliente, styles.itemTexto]} numberOfLines={2}>
                {pedido.cliente}
              </Text>
              <Text style={[styles.coluna, styles.colunaData, styles.itemTexto]}>
                {formatarDataPedido(pedido.dataPedido)}
              </Text>
              <Pressable
                style={styles.colunaAcao}
                onPress={() => deletePedido(pedido.id)}
                hitSlop={8}
              >
                <FontAwesome name="trash" size={16} color={colors.white} />
              </Pressable>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View style={styles.botoes}>
        <Pressable style={({ pressed }) => [styles.sair, pressed && styles.sairPressed]} onPress={sair}>
          <Text style={styles.sairTexto}>Sair</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.addPedido, pressed && styles.addPedidoPressed]}
          onPress={addPedido}
        >
          <Text style={styles.addPedidoTexto}>Adicionar Pedido</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    alignItems: 'center',
    paddingBottom: 16,
  },
  titulo: {
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
  },
  logo: {
    width: 150,
    height: 90,
    marginBottom: 20,
  },
  tituloBanner: {
    width: '90%',
    backgroundColor: colors.burgundyAlpha,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tituloH1: {
    fontWeight: 'bold',
    fontSize: 24,
    color: colors.gold,
    textAlign: 'center',
  },
  status: {
    width: '90%',
    alignItems: 'center',
    gap: 15,
    marginTop: 16,
    marginBottom: 20,
  },
  filtro: {
    width: 138,
    height: 50,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  filtroTexto: {
    fontWeight: 'bold',
    fontSize: 20,
  },
  atrasadoTransparente: {
    backgroundColor: colors.atrasadoSoft,
  },
  pendenteTransparente: {
    backgroundColor: colors.pendenteSoft,
  },
  entregueTransparente: {
    backgroundColor: colors.entregueSoft,
  },
  atrasado: {
    backgroundColor: colors.atrasado,
    transform: [{ scale: 1.1 }],
  },
  pendente: {
    backgroundColor: colors.pendente,
    transform: [{ scale: 1.1 }],
  },
  entregue: {
    backgroundColor: colors.entregue,
    transform: [{ scale: 1.1 }],
  },
  textoBranco: { color: colors.white },
  textoPreto: { color: colors.black },
  textoAtrasadoOff: { color: 'rgba(255, 255, 255, 0.66)' },
  textoPendenteOff: { color: 'rgba(0, 0, 0, 0.53)' },
  textoEntregueOff: { color: 'rgba(255, 255, 255, 0.53)' },
  pedidos: {
    width: '95%',
    padding: 10,
    marginTop: 8,
    backgroundColor: colors.burgundyAlpha,
    borderRadius: 10,
  },
  tituloLista: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    marginBottom: 6,
  },
  tituloListaTexto: {
    color: colors.gold,
    fontWeight: 'bold',
    fontSize: 14,
  },
  lista: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    backgroundColor: colors.burgundySoft,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.gold,
    marginBottom: 8,
  },
  coluna: {
    color: colors.gold,
  },
  colunaId: {
    width: 36,
    fontWeight: 'bold',
    fontSize: 14,
  },
  colunaCliente: {
    flex: 2,
    fontWeight: 'bold',
    fontSize: 14,
  },
  colunaData: {
    flex: 2,
    fontWeight: 'bold',
    fontSize: 12,
  },
  colunaAcao: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTexto: {
    color: colors.gold,
  },
  botoes: {
    width: '90%',
    alignSelf: 'center',
    gap: 15,
    marginBottom: 20,
    marginTop: 8,
  },
  sair: {
    backgroundColor: colors.redSoft,
    height: 50,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  sairPressed: {
    backgroundColor: colors.red,
  },
  sairTexto: {
    color: 'rgba(255, 255, 255, 0.74)',
    fontWeight: 'bold',
    fontSize: 25,
  },
  addPedido: {
    backgroundColor: colors.greenDark,
    height: 50,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  addPedidoPressed: {
    transform: [{ scale: 1.05 }],
  },
  addPedidoTexto: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
});

export default Home;
