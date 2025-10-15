# Database Setup - PostgreSQL com Prisma

Este documento descreve como configurar e usar a base de dados PostgreSQL no projeto REHAB usando Prisma ORM.

## Índice

- [Pré-requisitos](#pré-requisitos)
- [Opções de Base de Dados](#opções-de-base-de-dados)
- [Configuração Rápida](#configuração-rápida)
- [Scripts Disponíveis](#scripts-disponíveis)
- [Schema da Base de Dados](#schema-da-base-de-dados)
- [Migrações](#migrações)
- [Troubleshooting](#troubleshooting)

## Pré-requisitos

- Node.js 18+ instalado
- Uma das seguintes opções de PostgreSQL:
  - Conta Supabase (gratuita)
  - Conta Neon (gratuita)
  - PostgreSQL local

## Opções de Base de Dados

### Opção 1: Supabase (Recomendado)

1. Cria uma conta em [https://supabase.com](https://supabase.com)
2. Cria um novo projeto
3. Vai a **Settings → Database**
4. Copia a **Connection String** (modo Direct connection)
5. A string deve ter este formato:
   ```
   postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
   ```

### Opção 2: Neon

1. Cria uma conta em [https://neon.tech](https://neon.tech)
2. Cria um novo projeto
3. Copia a **Connection String** fornecida
4. A string deve ter este formato:
   ```
   postgresql://[user]:[password]@[neon-hostname]/[dbname]
   ```

### Opção 3: PostgreSQL Local

Se tens PostgreSQL instalado localmente:
```bash
postgresql://postgres:postgres@localhost:5432/rehab
```

## Configuração Rápida

### 1. Configurar Variáveis de Ambiente

Copia o ficheiro `.env.example` para `.env`:

```bash
cp .env.example .env
```

Edita o ficheiro `.env` e atualiza a `DATABASE_URL` com a tua connection string:

```env
DATABASE_URL=postgresql://[user]:[password]@[host]/[database]
```

### 2. Instalar Dependências

```bash
npm install
```

### 3. Gerar Cliente Prisma

```bash
npm run db:generate
```

### 4. Criar e Aplicar Migrações

```bash
npm run db:migrate
```

Isto irá:
- Criar as tabelas na base de dados
- Gerar a primeira migração
- Aplicar a migração

### 5. Popular Base de Dados (Seed)

```bash
npm run db:seed
```

Isto cria:
- 1 utilizador demo (`demo@rehab.pt` / `demo123`)
- 2 empreiteiros de exemplo
- 1 projeto de exemplo
- 1 orçamento com itens
- 2 tarefas
- 1 pagamento

### 6. Verificar Dados

Podes verificar os dados usando o Prisma Studio:

```bash
npm run db:studio
```

Isto abre uma interface web em `http://localhost:5555` onde podes ver e editar os dados.

## Scripts Disponíveis

### Desenvolvimento

```bash
# Gera o cliente Prisma (após alterar schema)
npm run db:generate

# Cria e aplica migração (development)
npm run db:migrate

# Aplica migrações pendentes (production)
npm run db:migrate:deploy

# Push schema sem criar migração (útil para prototipagem)
npm run db:push

# Popula base de dados com dados de exemplo
npm run db:seed

# Reset completo da base de dados (CUIDADO: apaga todos os dados)
npm run db:reset

# Abre Prisma Studio
npm run db:studio
```

## Schema da Base de Dados

### Tabelas Principais

#### Users
- Armazena utilizadores da aplicação
- Campos JSON para profile, subscription, verification
- Relações: projects, contractors, budgets, tasks, payments

#### Projects (Obras)
- Gestão de projetos de construção
- Campos: nome, descrição, datas, orçamento, progresso, risco, status
- Relações: budgets, tasks, payments

#### Contractors (Empreiteiros)
- Informação de fornecedores/empreiteiros
- Campos: nome, NIF, contactos, especialidades, alvará, seguro, rating
- Relações: budgets, tasks, payments

#### Budgets (Orçamentos)
- Orçamentos para projetos
- Relações: project, contractor, items (budget items), payments
- Estados: proposed, approved, paid

#### BudgetItems (Itens do Orçamento)
- Itens individuais de um orçamento
- Campos: descrição, quantidade, unidade, preço unitário, IVA

#### Tasks (Tarefas)
- Tarefas/trabalhos do projeto
- Campos: título, descrição, datas, custo estimado, progresso, status
- Relações: project, responsible (contractor)

#### Payments (Pagamentos)
- Registo de pagamentos
- Campos: marco, percentagem, valor, data, notas
- Relações: project, contractor, budget

### Enums

- **PlanId**: starter, pro, agencias
- **Billing**: monthly, yearly
- **SubscriptionStatus**: active, cancel_pending, cancelled
- **ContractorStatus**: active, inactive, blocked
- **BudgetStatus**: proposed, approved, paid
- **RiskLevel**: low, medium, high
- **ProjectStatus**: planning, in_progress, completed, on_hold
- **TaskStatus**: pending, in_progress, completed, delayed

## Migrações

### Criar Nova Migração

Após alterar o `prisma/schema.prisma`:

```bash
npm run db:migrate
```

Dá um nome descritivo à migração quando solicitado.

### Reverter Migração

```bash
# Reset completo (CUIDADO: apaga dados)
npm run db:reset
```

### Ver Estado das Migrações

```bash
npx prisma migrate status
```

## Row Level Security (RLS)

Para ativar RLS no Supabase:

1. Vai ao SQL Editor no dashboard do Supabase
2. Executa o seguinte SQL:

```sql
-- Ativa RLS em todas as tabelas
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE contractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Políticas de exemplo (ajustar conforme necessário)
-- Utilizadores podem ver apenas os seus próprios dados

-- Projects
CREATE POLICY "Users can view own projects" ON projects
  FOR SELECT USING (auth.uid()::text = "userId");

CREATE POLICY "Users can insert own projects" ON projects
  FOR INSERT WITH CHECK (auth.uid()::text = "userId");

CREATE POLICY "Users can update own projects" ON projects
  FOR UPDATE USING (auth.uid()::text = "userId");

-- (Repetir para outras tabelas conforme necessário)
```

## Troubleshooting

### Erro: "Can't reach database server"

**Solução**:
- Verifica se a `DATABASE_URL` está correta no `.env`
- Verifica se o servidor PostgreSQL está acessível
- Para Supabase/Neon, confirma que o IP está na whitelist

### Erro: "P1001: Can't reach database server"

**Solução**:
- Se usas Supabase, certifica-te que usas a **Direct connection** string, não a Pooler
- Adiciona `?sslmode=require` no final da connection string se necessário

### Erro: "Error: Schema engine error"

**Solução**:
```bash
# Limpa e regenera o cliente
rm -rf generated/prisma
npm run db:generate
```

### Reset Completo da Base de Dados

```bash
# CUIDADO: Isto apaga TODOS os dados
npm run db:reset

# Repovoar com dados de exemplo
npm run db:seed
```

### Ver Logs de Queries

Edita `server/services/prisma.js` e adiciona logs:

```javascript
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: ['query', 'info', 'warn', 'error']
})
```

## Usar Prisma no Código

### Importar Cliente

```javascript
import prisma from './services/prisma.js'
```

### Exemplos de Queries

```javascript
// Listar todos os projetos de um utilizador
const projects = await prisma.project.findMany({
  where: { userId: 'user-id' },
  include: {
    budgets: true,
    tasks: true
  }
})

// Criar novo projeto
const project = await prisma.project.create({
  data: {
    userId: 'user-id',
    name: 'Novo Projeto',
    description: 'Descrição',
    startDate: new Date(),
    endDate: new Date(),
    totalBudget: 50000,
    status: 'planning'
  }
})

// Atualizar projeto
const updated = await prisma.project.update({
  where: { id: 'project-id' },
  data: { progress: 50, status: 'in_progress' }
})

// Apagar projeto
await prisma.project.delete({
  where: { id: 'project-id' }
})
```

## Documentação Adicional

- [Prisma Documentation](https://www.prisma.io/docs/)
- [Supabase Documentation](https://supabase.com/docs)
- [Neon Documentation](https://neon.tech/docs)

## Suporte

Para questões ou problemas, consulta:
- Documentação do Prisma: https://www.prisma.io/docs
- GitHub Issues do projeto
