export function verificar({ data, error }) {
  if (error) {
    const msg = error.code === '23505' ? 'Registro duplicado.' : error.message;
    throw new Error(msg || 'Erro ao acessar o banco de dados.');
  }
  return data;
}
