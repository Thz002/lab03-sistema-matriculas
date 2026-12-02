// Converte o retorno { data, error } do supabase-js em valor ou exceção.
export function verificar({ data, error }) {
  if (error) {
    // Mensagens dos triggers (raise exception) chegam em error.message
    const msg = error.code === '23505' ? 'Registro duplicado.' : error.message;
    throw new Error(msg || 'Erro ao acessar o banco de dados.');
  }
  return data;
}
