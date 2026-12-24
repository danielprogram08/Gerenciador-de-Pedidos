import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { apiFetch, dataLocalISO, formatarMoeda } from '../services/api';
import { getPedidoAtual } from '../store/pedidoStore';
import { colors } from '../theme';

function AddEdit() {
  const router = useRouter();
  const pedidoParaEditar = getPedidoAtual();
  const isEditMode = !!pedidoParaEditar;

  const [inputNome, setInputNome] = useState('');
  const [inputEndereco, setInputEndereco] = useState('');
  const [inputTelefone, setInputTelefone] = useState('');
  const [inputProduto, setInputProduto] = useState('');
  const [inputQuantidade, setInputQuantidade] = useState('');
  const [inputValor, setInputValor] = useState('');
  const [inputTaxa, setInputTaxa] = useState('');
  const [itens, setItens] = useState([]);

  useEffect(() => {
    if (isEditMode && pedidoParaEditar) {
      setInputNome(pedidoParaEditar.cliente || '');
      setInputEndereco(pedidoParaEditar.endereco || '');
      setInputTelefone(pedidoParaEditar.telefone || '');
      setItens(pedidoParaEditar.itens || []);
    }
  }, [isEditMode, pedidoParaEditar]);

  const addItem = () => {
    const novoItem = {
      nome: inputProduto,
      preco: parseFloat(String(inputValor).replace(',', '.')),
      quantidade: parseInt(inputQuantidade, 10),
      taxa: parseFloat(String(inputTaxa).replace(',', '.')) || 0,
    };

    if (!novoItem.nome || Number.isNaN(novoItem.quantidade) || Number.isNaN(novoItem.preco)) {
      Alert.alert('Atenção', 'Preencha todos os campos do item!');
      return;
    }

    novoItem.total = novoItem.preco * novoItem.quantidade + novoItem.taxa;
    setItens([...itens, novoItem]);
    setInputProduto('');
    setInputQuantidade('');
    setInputValor('');
    setInputTaxa('');
  };

  const removerItem = (indexParaRemover) => {
    setItens(itens.filter((_, index) => index !== indexParaRemover));
  };

  const handleEdit = async () => {
    const pedidoAtualizado = {
      cliente: inputNome,
      endereco: inputEndereco,
      dataPedido: dataLocalISO(),
      itens,
      telefone: inputTelefone,
      status: pedidoParaEditar.status,
    };

    if (
      pedidoAtualizado.itens.length === 0 ||
      pedidoAtualizado.cliente === '' ||
      pedidoAtualizado.endereco === '' ||
      pedidoAtualizado.telefone === ''
    ) {
      Alert.alert('Atenção', 'Preencha todos os campos do pedido!');
      return;
    }

    try {
      const response = await apiFetch(`/pedidos/atualizar?id=${pedidoParaEditar.id}`, {
        method: 'PUT',
        body: JSON.stringify(pedidoAtualizado),
      });

      if (response.ok) {
        Alert.alert('Sucesso', 'Pedido editado com sucesso!');
        router.replace('/home');
      } else {
        Alert.alert('Erro', 'Falha ao editar o pedido. Verifique sua sessão.');
      }
    } catch (error) {
      console.error('Erro ao editar pedido:', error);
    }
  };

  const cadastrarPedido = async () => {
    const novoPedido = {
      cliente: inputNome,
      endereco: inputEndereco,
      telefone: inputTelefone,
      itens,
      dataPedido: dataLocalISO(),
      status: 'pendente',
    };

    if (
      novoPedido.itens.length === 0 ||
      !novoPedido.cliente ||
      !novoPedido.endereco ||
      !novoPedido.telefone
    ) {
      Alert.alert('Atenção', 'Preencha todos os campos e adicione pelo menos um item!');
      return;
    }

    try {
      const response = await apiFetch('/pedidos/cadastrar', {
        method: 'POST',
        body: JSON.stringify(novoPedido),
      });

      if (response.ok) {
        Alert.alert('Sucesso', 'Pedido cadastrado com sucesso!');
        setItens([]);
        router.replace('/home');
      } else {
        Alert.alert('Sessão', 'Sessão expirada ou sem permissão. Faça login novamente.');
        router.replace('/');
      }
    } catch (error) {
      console.error('Erro ao salvar pedido:', error);
    }
  };

  const onSubmit = () => {
    if (isEditMode) {
      handleEdit();
    } else {
      cadastrarPedido();
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.tituloBanner}>
          <Text style={styles.titulo}>{isEditMode ? 'Editar Pedido' : 'Adicionar Pedido'}</Text>
        </View>

        <View style={styles.formulario}>
          <View style={styles.grupo}>
            <Text style={styles.label}>Nome do Cliente:</Text>
            <TextInput
              style={styles.input}
              placeholder="Nome do Cliente:"
              placeholderTextColor="rgba(0, 0, 0, 0.45)"
              value={inputNome}
              onChangeText={setInputNome}
            />
            <Text style={styles.label}>Endereço de Entrega:</Text>
            <TextInput
              style={styles.input}
              placeholder="Endereço de Entrega:"
              placeholderTextColor="rgba(0, 0, 0, 0.45)"
              value={inputEndereco}
              onChangeText={setInputEndereco}
            />
            <Text style={styles.label}>Telefone:</Text>
            <TextInput
              style={styles.input}
              placeholder="Telefone:"
              placeholderTextColor="rgba(0, 0, 0, 0.45)"
              value={inputTelefone}
              onChangeText={setInputTelefone}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.grupo}>
            <Text style={styles.label}>Produto:</Text>
            <TextInput
              style={styles.input}
              placeholder="Item:"
              placeholderTextColor="rgba(0, 0, 0, 0.45)"
              value={inputProduto}
              onChangeText={setInputProduto}
            />
            <Text style={styles.label}>Quantidade:</Text>
            <TextInput
              style={styles.input}
              placeholder="Quantidade do item:"
              placeholderTextColor="rgba(0, 0, 0, 0.45)"
              value={inputQuantidade}
              onChangeText={setInputQuantidade}
              keyboardType="number-pad"
            />
            <Text style={styles.label}>Valor:</Text>
            <TextInput
              style={styles.input}
              placeholder="Valor do item:"
              placeholderTextColor="rgba(0, 0, 0, 0.45)"
              value={inputValor}
              onChangeText={setInputValor}
              keyboardType="decimal-pad"
            />
            <Text style={styles.label}>Taxa:</Text>
            <TextInput
              style={styles.input}
              placeholder="Valor da taxa:"
              placeholderTextColor="rgba(0, 0, 0, 0.45)"
              value={inputTaxa}
              onChangeText={setInputTaxa}
              keyboardType="decimal-pad"
            />
          </View>

          <Pressable
            style={({ pressed }) => [styles.btnAdicionar, pressed && styles.btnAdicionarPressed]}
            onPress={addItem}
          >
            <Ionicons name="add-circle" size={30} color={colors.white} />
            <Text style={styles.btnAdicionarTexto}>Adicionar Item</Text>
          </Pressable>
        </View>

        <View style={styles.listaItens}>
          <Text style={styles.listaTitulo}>Lista de Itens</Text>
          {itens.map((item, index) => (
            <View key={`${item.nome}-${index}`} style={styles.itemCard}>
              <Text style={styles.itemLinha}>Produto: {item.nome}</Text>
              <Text style={styles.itemLinha}>Quantidade: {item.quantidade}</Text>
              <Text style={styles.itemLinha}>Valor: R$ {formatarMoeda(item.preco)}</Text>
              <Text style={styles.itemLinha}>Taxa: R$ {formatarMoeda(item.taxa)}</Text>
              <Text style={styles.itemLinha}>Total: R$ {formatarMoeda(item.total)}</Text>
              <Pressable style={styles.btnRemover} onPress={() => removerItem(index)}>
                <Text style={styles.btnRemoverTexto}>Remover</Text>
              </Pressable>
            </View>
          ))}
        </View>

        <View style={styles.botoes}>
          <Pressable
            style={({ pressed }) => [styles.btnCancelar, pressed && styles.btnCancelarPressed]}
            onPress={() => router.replace('/home')}
          >
            <Text style={styles.btnAcaoTexto}>Cancelar</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.btnSalvar, pressed && styles.btnSalvarPressed]}
            onPress={onSubmit}
          >
            <Text style={styles.btnAcaoTexto}>Salvar Pedido</Text>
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
  container: {
    alignItems: 'center',
    paddingBottom: 32,
  },
  tituloBanner: {
    width: '90%',
    backgroundColor: colors.burgundyAlpha,
    borderRadius: 10,
    marginTop: 20,
    marginBottom: 20,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: {
    fontWeight: 'bold',
    fontSize: 24,
    color: colors.gold,
    textAlign: 'center',
  },
  formulario: {
    width: '90%',
    backgroundColor: colors.burgundyAlpha,
    borderRadius: 10,
    padding: 15,
    gap: 15,
  },
  grupo: {
    width: '100%',
    gap: 15,
  },
  label: {
    fontWeight: 'bold',
    fontSize: 18,
    color: colors.gold,
    marginBottom: -8,
  },
  input: {
    width: '100%',
    padding: 10,
    borderRadius: 5,
    backgroundColor: colors.white,
    color: colors.black,
  },
  btnAdicionar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.addItem,
    height: 50,
    width: '100%',
    borderRadius: 5,
    marginTop: 10,
  },
  btnAdicionarPressed: {
    backgroundColor: 'brown',
  },
  btnAdicionarTexto: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
  listaItens: {
    width: '90%',
    backgroundColor: colors.gold,
    borderRadius: 10,
    padding: 20,
    marginTop: 15,
    minHeight: 150,
    alignItems: 'center',
  },
  listaTitulo: {
    fontWeight: 'bold',
    fontSize: 22,
    color: colors.burgundyAlpha,
    marginBottom: 10,
  },
  itemCard: {
    width: '100%',
    marginBottom: 12,
  },
  itemLinha: {
    color: colors.burgundy,
    fontSize: 16,
  },
  btnRemover: {
    height: 50,
    width: 100,
    backgroundColor: colors.red,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingHorizontal: 10,
  },
  btnRemoverTexto: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  botoes: {
    width: '90%',
    gap: 15,
    marginTop: 20,
  },
  btnCancelar: {
    backgroundColor: colors.red,
    borderRadius: 5,
    padding: 15,
    alignItems: 'center',
  },
  btnCancelarPressed: {
    backgroundColor: colors.redHover,
  },
  btnSalvar: {
    backgroundColor: colors.greenDark,
    borderRadius: 5,
    padding: 15,
    alignItems: 'center',
  },
  btnSalvarPressed: {
    backgroundColor: '#088008',
  },
  btnAcaoTexto: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 20,
  },
});

export default AddEdit;
