import { cadastrar, confirmarCodigo, criarPerfil } from '@/features/sessao/conta';

const mockSupabase = {
  auth: { signUp: jest.fn(), verifyOtp: jest.fn(), updateUser: jest.fn() },
  rpc: jest.fn(),
};

jest.mock('@/lib/supabase', () => ({
  get supabase() {
    return mockSupabase;
  },
}));

describe('conta', () => {
  it('trata usuário de fachada como e-mail já cadastrado', async () => {
    mockSupabase.auth.signUp.mockResolvedValue({ data: { user: { identities: [] } }, error: null });
    expect(await cadastrar('a@b.com', '12345678')).toEqual({
      erro: 'Este e-mail já tem conta. Quer entrar?',
      codigo: 'user_already_exists',
    });
  });

  it('cadastro novo não tem erro', async () => {
    mockSupabase.auth.signUp.mockResolvedValue({ data: { user: { identities: [{}] } }, error: null });
    expect((await cadastrar('a@b.com', '12345678')).erro).toBeNull();
  });

  it('código errado ou vencido oferece reenviar', async () => {
    mockSupabase.auth.verifyOtp.mockResolvedValue({ error: { code: 'otp_expired' } });
    expect((await confirmarCodigo('a@b.com', '000000')).erro).toContain('Reenviar código');
    expect(mockSupabase.auth.verifyOtp).toHaveBeenCalledWith({
      email: 'a@b.com',
      token: '000000',
      type: 'email',
    });
  });

  it('depois do código certo, vale a senha digitada agora', async () => {
    mockSupabase.auth.verifyOtp.mockResolvedValue({ error: null });
    mockSupabase.auth.updateUser.mockResolvedValue({ error: null });
    expect((await confirmarCodigo('a@b.com', '123456', 'senhanova1')).erro).toBeNull();
    expect(mockSupabase.auth.updateUser).toHaveBeenCalledWith({ password: 'senhanova1' });
  });

  it('perfil que já existe conta como sucesso', async () => {
    mockSupabase.rpc.mockResolvedValue({ error: { message: 'PERFIL_JA_EXISTE' } });
    expect((await criarPerfil('idoso', ' Maria ', true)).erro).toBeNull();
    expect(mockSupabase.rpc).toHaveBeenCalledWith('criar_perfil', {
      p_papel: 'idoso',
      p_nome: 'Maria',
      p_versao_termos: 'rascunho-1',
      p_aceita_saude: true,
    });
  });
});
