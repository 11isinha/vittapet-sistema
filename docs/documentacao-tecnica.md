# Documentação técnica — VittaPet

## 1. Objetivo

O VittaPet é um sistema web para apoiar a rotina de uma clínica veterinária, centralizando o cadastro de usuários internos, tutores, pacientes (pets) e agendamentos.

## 2. Perfis e autenticação

A aplicação utiliza os usuários previamente cadastrados na tabela `usuarios`. O formulário envia e-mail e senha para a função `autenticar_usuario`. Se a função não retornar um usuário, a interface informa que as credenciais são inválidas. Após autenticação, o nome do usuário aparece na interface e o botão de sair encerra a sessão local de demonstração.

## 3. Módulos

### 3.1 Login
- Campos de e-mail e senha.
- Validação de campos obrigatórios.
- Chamada RPC `autenticar_usuario(p_email, p_senha)`.
- Mensagem para credenciais incorretas ou erro de conexão.

### 3.2 Dashboard
- Nome do usuário conectado.
- Quantidade de tutores.
- Quantidade de pets.
- Quantidade de agendamentos do dia.
- Quantidade de agendamentos futuros.
- Lista dos próximos cinco atendimentos e atalhos de cadastro.

### 3.3 Tutores
- Cadastro com nome, CPF, telefone, e-mail e endereço.
- Listagem e pesquisa.
- Edição de dados.
- Exclusão com confirmação.
- O CPF é tratado pelas funções RPC do banco: `cadastrar_tutor`, `listar_tutores` e `atualizar_tutor`.

### 3.4 Pets
- Cadastro com nome, espécie, raça e idade.
- Associação obrigatória a um tutor existente.
- Listagem, pesquisa, edição e exclusão.
- Exibição do nome do tutor responsável.

### 3.5 Agendamentos
- Cadastro vinculado a um pet existente.
- Data e hora, motivo e status.
- Listagem crescente por data/hora.
- Exibição do pet e tutor relacionado.
- Edição e exclusão com confirmação.

## 4. Modelo de dados

### usuarios
| Campo | Tipo | Regra |
|---|---|---|
| id | UUID | PK |
| nome | VARCHAR(100) | obrigatório |
| email | VARCHAR(120) | obrigatório e único |
| senha | VARCHAR(255) | hash da senha |
| criado_em | TIMESTAMPTZ | padrão NOW() |

### tutores
| Campo | Tipo | Regra |
|---|---|---|
| id | UUID | PK |
| nome | VARCHAR(100) | obrigatório |
| cpf_criptografado | TEXT | obrigatório |
| telefone | VARCHAR(20) | obrigatório |
| email | VARCHAR(120) | opcional |
| endereco | VARCHAR(200) | opcional |
| criado_em | TIMESTAMPTZ | padrão NOW() |

### pets
| Campo | Tipo | Regra |
|---|---|---|
| id | UUID | PK |
| tutor_id | UUID | FK → tutores.id |
| nome | VARCHAR(80) | obrigatório |
| especie | VARCHAR(50) | obrigatório |
| raca | VARCHAR(80) | opcional |
| idade | INTEGER | opcional |
| criado_em | TIMESTAMPTZ | padrão NOW() |

### agendamentos
| Campo | Tipo | Regra |
|---|---|---|
| id | UUID | PK |
| pet_id | UUID | FK → pets.id |
| data_agendamento | TIMESTAMPTZ | obrigatório |
| motivo | VARCHAR(150) | obrigatório |
| status | VARCHAR(30) | padrão 'Agendado' |
| criado_em | TIMESTAMPTZ | padrão NOW() |

## 5. Relacionamentos

- Um tutor pode possuir vários pets (1:N).
- Um pet pertence a um único tutor (N:1).
- Um pet pode possuir vários agendamentos (1:N).
- Um agendamento pertence a um único pet (N:1).
- Usuários são contas internas e não possuem relacionamento obrigatório com os registros clínicos no modelo fornecido.

## 6. Integração com Supabase

A conexão é inicializada em `src/lib/supabase.js`, usando variáveis de ambiente Vite. A chave pública `anon` é utilizada pelo navegador. A chave `service_role` nunca deve ser adicionada ao frontend.

| Operação | Recurso Supabase |
|---|---|
| Entrar | RPC `autenticar_usuario` |
| Listar tutores | RPC `listar_tutores` |
| Cadastrar tutor | RPC `cadastrar_tutor` |
| Editar tutor | RPC `atualizar_tutor` |
| Listar/cadastrar/editar/excluir pets | tabela `pets` |
| Listar/cadastrar/editar/excluir agendamentos | tabela `agendamentos` |

## 7. Segurança e LGPD

O SQL inicial é uma configuração de demonstração: desativa RLS e define a chave de criptografia do CPF diretamente nas funções. Isso não deve ser considerado seguro para dados pessoais reais. Para produção, implementar autenticação Supabase Auth, políticas RLS por perfil, controle de autorização no servidor, gestão externa de chaves, auditoria, política de retenção e revisão jurídica dos fluxos LGPD. A chave `anon` pode estar no frontend; a `service_role` e segredos de criptografia, não.

## 8. Testes manuais recomendados

1. Tentar login com senha incorreta e verificar a mensagem de erro.
2. Entrar com um usuário válido e conferir o nome no painel.
3. Cadastrar tutor e confirmar que aparece na listagem.
4. Editar tutor e conferir a atualização.
5. Cadastrar pet selecionando um tutor.
6. Tentar cadastrar pet sem tutor: o formulário deve impedir.
7. Cadastrar agendamentos para datas diferentes e conferir a ordenação.
8. Conferir se cada agendamento exibe o pet e o tutor.
9. Editar data/hora de um agendamento e conferir a nova ordem.
10. Sair do sistema e verificar o retorno à tela de login.
