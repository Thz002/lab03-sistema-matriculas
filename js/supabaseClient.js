// Conexão única com o Supabase, usada por todos os services.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

export const SUPABASE_URL = 'https://fpmgyevelsvvyescnalu.supabase.co';
// Chave publicável (pública por natureza: a segurança fica nas políticas RLS do banco)
export const SUPABASE_KEY = 'sb_publishable_OXVwgfYxU9XCwEbGRATyig_vWNwPQH9';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
