-- VittaPet — script original fornecido para a atividade.
-- ATENÇÃO: este script desativa RLS e usa uma chave fixa de criptografia.
-- Execute somente no projeto de demonstração da atividade. Não use com dados reais.
-- Se você já executou este SQL no Supabase, NÃO execute novamente sem revisar os INSERTs.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    senha VARCHAR(255) NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tutores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(100) NOT NULL,
    cpf_criptografado TEXT NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    email VARCHAR(120),
    endereco VARCHAR(200),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutor_id UUID NOT NULL REFERENCES tutores(id) ON DELETE CASCADE,
    nome VARCHAR(80) NOT NULL,
    especie VARCHAR(50) NOT NULL,
    raca VARCHAR(80),
    idade INTEGER,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agendamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    data_agendamento TIMESTAMP WITH TIME ZONE NOT NULL,
    motivo VARCHAR(150) NOT NULL,
    status VARCHAR(30) DEFAULT 'Agendado',
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION cadastrar_tutor(
    p_nome VARCHAR,
    p_cpf VARCHAR,
    p_telefone VARCHAR,
    p_email VARCHAR,
    p_endereco VARCHAR
) RETURNS UUID AS $$
DECLARE
    novo_id UUID;
    chave_secreta TEXT := 'CHAVE_MESTRA_VITTAPET_2026_LGPD';
BEGIN
    INSERT INTO tutores (nome, cpf_criptografado, telefone, email, endereco)
    VALUES (
        p_nome,
        encode(pgp_sym_encrypt(p_cpf, chave_secreta), 'base64'),
        p_telefone,
        p_email,
        p_endereco
    ) RETURNING id INTO novo_id;
    RETURN novo_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION listar_tutores(p_busca VARCHAR DEFAULT '')
RETURNS TABLE (
    id UUID,
    nome VARCHAR,
    cpf VARCHAR,
    telefone VARCHAR,
    email VARCHAR,
    endereco VARCHAR
) AS $$
DECLARE
    chave_secreta TEXT := 'CHAVE_MESTRA_VITTAPET_2026_LGPD';
BEGIN
    RETURN QUERY
    SELECT
        t.id,
        t.nome,
        pgp_sym_decrypt(decode(t.cpf_criptografado, 'base64'), chave_secreta)::VARCHAR AS cpf,
        t.telefone,
        t.email,
        t.endereco
    FROM tutores t
    WHERE p_busca = '' OR t.nome ILIKE concat('%', p_busca, '%')
    ORDER BY t.nome ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION atualizar_tutor(
    p_id UUID,
    p_nome VARCHAR,
    p_cpf VARCHAR,
    p_telefone VARCHAR,
    p_email VARCHAR,
    p_endereco VARCHAR
) RETURNS VOID AS $$
DECLARE
    chave_secreta TEXT := 'CHAVE_MESTRA_VITTAPET_2026_LGPD';
BEGIN
    UPDATE tutores
    SET
        nome = p_nome,
        cpf_criptografado = encode(pgp_sym_encrypt(p_cpf, chave_secreta), 'base64'),
        telefone = p_telefone,
        email = p_email,
        endereco = p_endereco
    WHERE id = p_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

INSERT INTO usuarios (nome, email, senha) VALUES
('Dra. Helena Costa', 'helena@vittapet.com', crypt('123456', gen_salt('bf'))),
('Dr. Marcos Silva', 'marcos@vittapet.com', crypt('123456', gen_salt('bf'))),
('Recepção Clínica', 'atendimento@vittapet.com', crypt('123456', gen_salt('bf')))
ON CONFLICT (email) DO NOTHING;

CREATE OR REPLACE FUNCTION autenticar_usuario(p_email VARCHAR, p_senha VARCHAR)
RETURNS TABLE (id UUID, nome VARCHAR, email VARCHAR) AS $$
BEGIN
    RETURN QUERY
    SELECT u.id, u.nome, u.email
    FROM usuarios u
    WHERE u.email = p_email AND u.senha = crypt(p_senha, u.senha);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

SELECT cadastrar_tutor('Carlos Eduardo Lima', '111.222.333-44', '(15) 99123-4567', 'carlos@email.com', 'Rua das Flores, 120');
SELECT cadastrar_tutor('Mariana Almeida', '555.666.777-88', '(15) 99234-5678', 'mariana@email.com', 'Av. Brasil, 450');
SELECT cadastrar_tutor('Roberto Ferreira', '999.888.777-66', '(15) 99345-6789', 'roberto@email.com', 'Rua Sete de Setembro, 89');

INSERT INTO pets (tutor_id, nome, especie, raca, idade)
SELECT id, 'Thor', 'Cachorro', 'Golden Retriever', 3 FROM tutores WHERE nome = 'Carlos Eduardo Lima';

INSERT INTO pets (tutor_id, nome, especie, raca, idade)
SELECT id, 'Mia', 'Gato', 'Siamês', 2 FROM tutores WHERE nome = 'Mariana Almeida';

INSERT INTO pets (tutor_id, nome, especie, raca, idade)
SELECT id, 'Bob', 'Cachorro', 'Bulldog Francês', 4 FROM tutores WHERE nome = 'Roberto Ferreira';

INSERT INTO agendamentos (pet_id, data_agendamento, motivo, status)
SELECT id, NOW() + INTERVAL '1 day', 'Vacinação Polivalente V10', 'Confirmado' FROM pets WHERE nome = 'Thor';

INSERT INTO agendamentos (pet_id, data_agendamento, motivo, status)
SELECT id, NOW() + INTERVAL '2 days', 'Consulta de Rotina e Check-up', 'Agendado' FROM pets WHERE nome = 'Mia';

INSERT INTO agendamentos (pet_id, data_agendamento, motivo, status)
SELECT id, NOW() + INTERVAL '3 days', 'Exame Dermatológico', 'Agendado' FROM pets WHERE nome = 'Bob';

-- O script fornecido desativa RLS para facilitar a demonstração acadêmica.
-- Isso permite acesso amplo pela API e não é apropriado para produção.
ALTER TABLE usuarios DISABLE ROW LEVEL SECURITY;
ALTER TABLE tutores DISABLE ROW LEVEL SECURITY;
ALTER TABLE pets DISABLE ROW LEVEL SECURITY;
ALTER TABLE agendamentos DISABLE ROW LEVEL SECURITY;
