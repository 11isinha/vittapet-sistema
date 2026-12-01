# VittaPet — Sistema de Gestão Veterinária

Aplicação web para gestão de uma clínica veterinária, desenvolvida com **React + Vite + JavaScript + Tailwind CSS + CSS** e banco de dados **Supabase**.

## Funcionalidades entregues

- Login validado pela função `autenticar_usuario` do Supabase.
- Exibição do nome do usuário conectado e opção de sair.
- Dashboard com indicadores de tutores, pets e agendamentos.
- Cadastro, listagem, pesquisa, edição e exclusão de tutores.
- CPF enviado às funções RPC `cadastrar_tutor`, `listar_tutores` e `atualizar_tutor`, que fazem a criptografia/descriptografia no banco.
- Cadastro, listagem, pesquisa, edição e exclusão de pets.
- Obrigatoriedade de associar cada pet a um tutor.
- Cadastro, listagem, pesquisa, edição e exclusão de agendamentos.
- Agendamentos ordenados por data e hora, exibindo pet e tutor.
- Interface responsiva para desktop e celular, com mensagens de sucesso/erro.

## 1. Pré-requisitos

- Node.js 20 ou superior (recomendado).
- npm.
- Projeto Supabase criado.
- Git instalado.
- Conta GitHub e conta Vercel para publicação.

## 2. Configurar o banco Supabase

Você informou que já executou o script SQL de criação das tabelas e funções. Portanto, **não execute o script de criação novamente sem conferir o que já existe**, para evitar duplicação dos dados iniciais.

No painel Supabase:
1. Abra seu projeto.
2. Entre em **Project Settings → API**.
3. Copie a **Project URL** e a chave **anon/public**.
4. Abra **SQL Editor** e confira se existem as tabelas `usuarios`, `tutores`, `pets`, `agendamentos` e as funções RPC `autenticar_usuario`, `cadastrar_tutor`, `listar_tutores`, `atualizar_tutor`.

### Atenção importante sobre segurança

O SQL fornecido para a atividade usa uma chave de criptografia fixa escrita dentro das funções, desativa RLS e utiliza uma tabela própria de usuários/senhas. Isso pode ser aceito como demonstração didática se essa foi a especificação da atividade, mas **não é uma configuração segura para produção**. Não publique dados reais de clientes ou CPFs nesse ambiente.

Para uma implantação real:
- Ative RLS em todas as tabelas e crie políticas restritas.
- Prefira Supabase Auth para autenticação e autorização.
- Não deixe funções `SECURITY DEFINER` acessíveis anonimamente sem validar permissões.
- Armazene a chave de criptografia fora do código SQL versionado e faça rotação da chave.
- Não exponha a chave `service_role` no frontend. Use somente a chave `anon/public` no navegador.
- Avalie também trilha de auditoria, consentimento, retenção e acesso aos dados pessoais conforme a LGPD.

O login deste projeto reproduz o mecanismo RPC do SQL que você já forneceu. O estado de login no navegador é uma solução de demonstração acadêmica, não substitui uma sessão autenticada e autorizada no servidor.

## 3. Instalar e executar localmente

Descompacte o projeto e abra a pasta `vittapet-sistema` no VS Code.

No terminal:

```bash
npm install
```

Crie o arquivo `.env` na raiz, copiando `.env.example`:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_PUBLICA
```

Inicie:

```bash
npm run dev
```

O Vite mostrará um endereço local, normalmente `http://localhost:5173`.

Para testar a versão de produção:

```bash
npm run build
npm run preview
```

## 4. Usuários de demonstração

O script SQL informado cria estes usuários com a senha inicial `123456`:

| E-mail | Senha |
|---|---|
| helena@vittapet.com | 123456 |
| marcos@vittapet.com | 123456 |
| atendimento@vittapet.com | 123456 |

Troque as senhas antes de qualquer uso além da demonstração.

## 5. Estrutura de pastas

```text
vittapet-sistema/
├── public/
├── docs/
│   ├── diagrama-er.mmd
│   └── documentacao-tecnica.md
├── src/
│   ├── lib/
│   │   ├── format.js
│   │   └── supabase.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
└── README.md
```

## 6. Publicar no GitHub

Crie um repositório vazio no GitHub, por exemplo `vittapet-sistema`. Dentro da pasta do projeto:

```bash
git init
git add .
git commit -m "feat: sistema VittaPet completo"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/vittapet-sistema.git
git push -u origin main
```

**Não envie o arquivo `.env`**. O `.gitignore` já impede esse arquivo de ser versionado. Envie somente `.env.example`, sem valores reais.

## 7. Publicar na Vercel

1. Entre em https://vercel.com e selecione **Add New → Project**.
2. Importe o repositório do GitHub.
3. A Vercel identifica Vite automaticamente. Confira:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Em **Environment Variables**, cadastre:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Clique em **Deploy**.
6. A cada `git push` na branch conectada, a Vercel fará novo deploy.

## 8. Tecnologias

- React: componentes e estado da interface.
- Vite: ambiente de desenvolvimento e build.
- JavaScript: lógica da aplicação.
- Tailwind CSS: configuração de utilitários e tema; CSS próprio complementa o design.
- Supabase: PostgreSQL, consultas e funções RPC.
- Git/GitHub: versionamento e hospedagem do código.
- Vercel: publicação da aplicação.

## 9. Regras de negócio atendidas

1. O login valida e-mail e senha no banco e apresenta mensagem em caso de falha.
2. O CPF do tutor é gravado e recuperado por funções RPC com criptografia no banco.
3. A tela principal exibe o nome do usuário conectado e permite encerrar a sessão.
4. O gerenciamento de tutores permite inserir, listar, pesquisar e editar.
5. O gerenciamento de pets exige a seleção de um tutor.
6. Os agendamentos são ordenados pela data e mostram informações do pet e do tutor.
7. A edição de um agendamento atualiza a data, horário, motivo, pet e status no banco.

## 10. Observações de implementação

- O sistema usa os nomes de tabela, colunas e RPCs do SQL compartilhado.
- A listagem de tutores utiliza `listar_tutores`; o CPF não é lido diretamente da tabela.
- A edição de tutor utiliza `atualizar_tutor`.
- Os relacionamentos `pets → tutores` e `agendamentos → pets` dependem das foreign keys definidas no banco.
- A exclusão de um tutor/pet pode excluir registros dependentes por causa de `ON DELETE CASCADE`. O sistema exibe confirmação antes da exclusão.
