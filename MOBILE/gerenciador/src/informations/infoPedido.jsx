import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import * as Print from 'expo-print';
import { useRouter } from 'expo-router';
import { apiFetch, formatarMoeda } from '../services/api';
import { getPedidoAtual, setPedidoAtual } from '../store/pedidoStore';
import { colors } from '../theme';

const logo = require('../../assets/Neide.jpg');

function InfoPedido() {
  const router = useRouter();
  const pedido = getPedidoAtual();

  const homepage = () => {
    router.replace('/home');
  };

  const editPedido = () => {
    setPedidoAtual(pedido);
    router.push('/AddEdit');
  };

  const gerarTextoPedido = () => {
    const itens = pedido.itens || [];
    const totalPedido = itens.reduce((acc, item) => acc + (item.total || 0), 0);
    const itensTexto = itens.map((item) => `- ${item.nome || item.produto} (x${item.quantidade})`).join('\n');

    return `
====𝐍𝐄𝐈𝐃𝐄 𝐂𝐎𝐍𝐒𝐓𝐑𝐔ÇÕ𝐄𝐒 & 𝐑𝐀ÇÕ𝐄𝐒====

*𝐎𝐑Ç𝐀𝐌𝐄𝐍𝐓𝐎:*

*𝐂𝐋𝐈𝐄𝐍𝐓𝐄:* ${pedido.cliente}

*𝐄𝐍𝐃𝐄𝐑𝐄Ç𝐎:* ${pedido.endereco}

*𝐈𝐓𝐄𝐍𝐒:*
${itensTexto}

*𝐓𝐎𝐓𝐀𝐋:* R$ ${totalPedido.toFixed(2)}

*𝐎𝐁𝐒: 𝐄𝐍𝐓𝐑𝐄𝐆𝐀𝐒 𝐀 𝐏𝐀𝐑𝐓𝐈𝐑 𝐃𝐄 𝐑$ 25,𝟎𝟎*

*𝐅𝐑𝐄𝐓𝐄 𝐆𝐑Á𝐓𝐈𝐒 𝐏𝐀𝐑𝐀 𝐂𝐎𝐌𝐏𝐑𝐀𝐒 𝐀𝐂𝐈𝐌𝐀 𝐃𝐄 𝐑$ 𝟓𝟎,𝟎𝟎*

======================================`.trim();
  };

  const enviarWhatsapp = async () => {
    const telefone = pedido.telefone;
    if (!telefone) {
      Alert.alert('Atenção', 'Número de telefone não encontrado para este pedido.');
      return;
    }

    const texto = encodeURIComponent(gerarTextoPedido());
    let telefoneSanitizado = telefone.replace(/\D/g, '');
    if (telefoneSanitizado.length === 10 || telefoneSanitizado.length === 11) {
      telefoneSanitizado = `55${telefoneSanitizado}`;
    }

    const url = `https://wa.me/${telefoneSanitizado}?text=${texto}`;
    const podeAbrir = await Linking.canOpenURL(url);
    if (!podeAbrir) {
      Alert.alert('Erro', 'Não foi possível abrir o WhatsApp neste dispositivo.');
      return;
    }
    await Linking.openURL(url);
  };

  const imprimirPedido = async () => {
    const texto = gerarTextoPedido();
    const html = `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <style>
            body {
              font-family: 'Courier New', Courier, monospace;
              padding: 10px;
            }
            pre {
              white-space: pre-wrap;
              word-wrap: break-word;
            }
          </style>
        </head>
        <body>
          <pre>${texto}</pre>
        </body>
      </html>
    `;

    try {
      await Print.printAsync({ html });
    } catch (error) {
      console.error('Erro ao imprimir pedido:', error);
      Alert.alert('Erro', 'Não foi possível imprimir o pedido.');
    }
  };

  const marcarComoEntregue = async () => {
    try {
      const response = await apiFetch(
        `/pedidos/atualizarStatus?id=${pedido.id}&novoStatus=entregue`,
        { method: 'PUT' }
      );

      if (response.ok) {
        Alert.alert('Sucesso', 'Pedido marcado como entregue com sucesso!');
        router.replace('/home');
      } else {
        Alert.alert('Erro', 'Falha ao marcar o pedido como entregue. Verifique sua sessão.');
      }
    } catch (error) {
      console.error('Erro ao marcar o pedido como entregue:', error);
      Alert.alert(
        'Erro de rede',
        'Não foi possível conectar ao servidor. Verifique sua conexão e se a API está online.'
      );
    }
  };

  if (!pedido) {
    return (
      <View style={styles.container}>
        <Text style={styles.naoEncontrado}>Pedido não encontrado.</Text>
        <Pressable style={styles.btnVoltar} onPress={homepage}>
          <Text style={styles.btnVoltarTexto}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.tituloPd}>
        <Pressable onPress={homepage}>
          <Image source={logo} style={styles.logo} resizeMode="cover" />
        </Pressable>
        <View style={styles.tituloBanner}>
          <Text style={styles.tituloH1}>Informações do Pedido</Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.infoBloco}>
          <Text style={styles.infoLabel}>Cliente</Text>
          <Text style={styles.infoValor}>{pedido.cliente}</Text>
        </View>
        <View style={styles.infoBloco}>
          <Text style={styles.infoLabel}>Endereço</Text>
          <Text style={styles.infoValor}>{pedido.endereco}</Text>
        </View>
        <View style={styles.infoBloco}>
          <Text style={styles.infoLabel}>Data do Pedido</Text>
          <Text style={styles.infoValor}>{pedido.dataPedido}</Text>
        </View>
        <View style={styles.infoBloco}>
          <Text style={styles.infoLabel}>Telefone</Text>
          <Text style={styles.infoValor}>{pedido.telefone}</Text>
        </View>

        <Text style={styles.itensTitulo}>Itens</Text>
        {pedido.itens &&
          pedido.itens.map((item, index) => (
            <View key={item.id || index} style={styles.itemLinha}>
              <Text style={styles.itemTexto}>Produto: {item.nome || item.produto}</Text>
              <Text style={styles.itemTexto}>Quantidade: {item.quantidade}</Text>
              <Text style={styles.itemTexto}>Preço: R$ {formatarMoeda(item.preco)}</Text>
              <Text style={styles.itemTexto}>Taxa: R$ {formatarMoeda(item.taxa)}</Text>
              <Text style={styles.itemTexto}>Valor Total: R$ {formatarMoeda(item.total)}</Text>
            </View>
          ))}

        <View style={styles.botoesOpcionais}>
          <Pressable style={styles.iconeBotao} onPress={enviarWhatsapp}>
            <FontAwesome name="whatsapp" size={30} color={colors.white} />
          </Pressable>
          <Pressable style={styles.iconeBotao} onPress={imprimirPedido}>
            <FontAwesome name="print" size={30} color={colors.white} />
          </Pressable>
        </View>
      </View>

      <View style={styles.botoes}>
        <Pressable
          style={({ pressed }) => [styles.editar, pressed && styles.editarPressed]}
          onPress={editPedido}
        >
          <Text style={styles.editarTexto}>Editar</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.entregue, pressed && styles.entreguePressed]}
          onPress={marcarComoEntregue}
        >
          <Text style={styles.entregueTexto}>Marcar como entregue</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingBottom: 24,
  },
  naoEncontrado: {
    marginTop: 40,
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.burgundy,
  },
  btnVoltar: {
    marginTop: 20,
    backgroundColor: colors.burgundy,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 5,
  },
  btnVoltarTexto: {
    color: colors.gold,
    fontWeight: 'bold',
    fontSize: 18,
  },
  tituloPd: {
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
  },
  logo: {
    width: 150,
    height: 90,
    marginBottom: 12,
  },
  tituloBanner: {
    width: '90%',
    backgroundColor: colors.burgundyAlpha,
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tituloH1: {
    fontWeight: 'bold',
    fontSize: 22,
    color: colors.gold,
    textAlign: 'center',
  },
  card: {
    width: '95%',
    padding: 10,
    marginTop: 20,
    backgroundColor: colors.burgundyAlpha,
    borderRadius: 10,
  },
  infoBloco: {
    backgroundColor: colors.burgundySoft,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.gold,
    padding: 10,
    marginBottom: 8,
  },
  infoLabel: {
    color: colors.gold,
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 4,
  },
  infoValor: {
    color: colors.gold,
    fontSize: 16,
  },
  itensTitulo: {
    color: colors.gold,
    fontWeight: 'bold',
    fontSize: 18,
    marginTop: 8,
    marginBottom: 8,
    textAlign: 'center',
  },
  itemLinha: {
    backgroundColor: colors.burgundySoft,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.gold,
    padding: 10,
    marginBottom: 8,
  },
  itemTexto: {
    color: colors.gold,
    fontSize: 14,
  },
  botoesOpcionais: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 50,
    marginTop: 10,
  },
  iconeBotao: {
    width: 50,
    height: 50,
    backgroundColor: colors.burgundy,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botoes: {
    width: '100%',
    alignItems: 'center',
    gap: 15,
    marginTop: 10,
  },
  editar: {
    width: '80%',
    maxWidth: 300,
    height: 50,
    backgroundColor: colors.burgundy,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editarPressed: {
    backgroundColor: 'rgb(138, 12, 7)',
  },
  editarTexto: {
    color: colors.gold,
    fontWeight: 'bold',
    fontSize: 20,
  },
  entregue: {
    width: '80%',
    maxWidth: 300,
    height: 50,
    backgroundColor: 'darkgreen',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  entreguePressed: {
    backgroundColor: 'rgb(1, 202, 1)',
  },
  entregueTexto: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 15,
    textAlign: 'center',
  },
});

export default InfoPedido;
