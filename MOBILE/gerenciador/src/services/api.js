import { obterToken } from './auth';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.18.171:8080';

export async function apiFetch(path, options = {}) {
  const token = await obterToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  return fetch(`${API_URL}${path}`, { ...options, headers });
}

export function dataLocalISO() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .substring(0, 19);
}

export function formatarDataPedido(dataPedido) {
  if (!dataPedido) return '';
  const data = new Date(dataPedido);
  if (Number.isNaN(data.getTime())) return String(dataPedido);
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatarMoeda(valor) {
  const numero = Number(valor);
  if (Number.isNaN(numero)) return '0.00';
  return numero.toFixed(2);
}
