# Ativar Stripe em Produção

## Estado Atual
- ✅ **Desenvolvimento**: Contas são criadas diretamente na base de dados sem pagamento
- ⏳ **Produção**: Stripe configurado mas apenas ativa quando `NODE_ENV !== 'development'`

## Como Ativar o Stripe em Produção

### 1. Configurar Variáveis de Ambiente (Produção)

No teu servidor de produção (Vercel/Netlify/Railway/etc), configura:

```env
NODE_ENV=production
STRIPE_SECRET_KEY=sk_live_xxxxx  # Substituir por chave LIVE
STRIPE_PUBLISHABLE_KEY=pk_live_xxxxx  # Substituir por chave LIVE
STRIPE_WEBHOOK_SECRET=whsec_xxxxx  # Criar no passo 2
```

⚠️ **IMPORTANTE**: As chaves atuais no `.env` são de **teste** (`sk_test_`, `pk_test_`). Para produção, precisas das chaves **LIVE** do Stripe Dashboard.

### 2. Configurar Webhook no Stripe Dashboard

1. Acede a: https://dashboard.stripe.com/webhooks
2. Clica em "Add endpoint"
3. Endpoint URL: `https://teu-dominio.com/webhook/stripe`
4. Seleciona os eventos:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Copia o **Signing secret** (`whsec_...`) e adiciona como `STRIPE_WEBHOOK_SECRET`

### 3. Testar Webhook Localmente (Opcional)

Para testar o fluxo completo durante o desenvolvimento:

```bash
# Instalar Stripe CLI
brew install stripe/stripe-cli/stripe

# Login no Stripe
stripe login

# Redirecionar webhooks para localhost
stripe listen --forward-to localhost:3001/webhook/stripe

# Isto dá-te um webhook secret temporário para desenvolvimento
# Adiciona-o ao .env como STRIPE_WEBHOOK_SECRET
```

### 4. Fluxo de Checkout em Produção

Quando `NODE_ENV !== 'development'`:

1. Utilizador preenche formulário de checkout
2. Backend cria Stripe Checkout Session
3. Frontend redireciona para `session.url` (página de pagamento do Stripe)
4. Utilizador completa o pagamento
5. Stripe chama o webhook `/webhook/stripe`
6. Handler `handleCheckoutCompleted()` cria a conta na base de dados
7. Stripe redireciona para `/checkout/success` (tens de criar esta página)

### 5. Páginas de Sucesso/Cancelamento

Criar estas rotas no frontend:
- `/checkout/success` - Mostrar mensagem de sucesso e fazer login automático
- `/checkout/cancel` - Permitir ao utilizador voltar e tentar novamente

### 6. Preços dos Produtos no Stripe

No Stripe Dashboard, cria os produtos com os preços corretos:

**Starter:**
- Mensal: €49.00/mês
- Anual: €490.00/ano

**Pro:**
- Mensal: €99.00/mês
- Anual: €990.00/ano

Depois, atualiza as referências de preços no código se necessário.

## Código Relevante

- **Checkout**: `server/routes/auth.js` linha 56-216
- **Webhook**: `server/routes/stripe.js` linha 23-79
- **Handler de Checkout**: `server/routes/stripe.js` linha 89-174
- **Frontend Checkout**: `src/lib/auth.ts` linha 53-79
- **Página de Planos**: `src/pages/Plans.tsx` linha 122-150

## Notas Importantes

- ✅ Webhook já implementado e testado
- ✅ Integração Prisma funcional
- ✅ CSRF protection configurado
- ✅ Audit logs implementados
- ⚠️ Em desenvolvimento, **Stripe é ignorado** - contas criadas instantaneamente
- ⚠️ Em produção, **precisa de webhook configurado** - contas criadas após pagamento
