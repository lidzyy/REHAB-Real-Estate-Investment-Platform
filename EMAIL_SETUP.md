# Configuração de Emails com Resend

Este guia explica como configurar o envio de emails transacionais (verificação e recuperação de password) usando o Resend.

## 1. Criar Conta no Resend

1. Vai a [resend.com](https://resend.com)
2. Clica em "Sign Up" ou "Get Started"
3. Cria uma conta (grátis até 3.000 emails/mês)

## 2. Verificar Domínio

### Opção A: Usar domínio próprio (Recomendado para produção)

1. No dashboard do Resend, vai a **"Domains"**
2. Clica **"Add Domain"**
3. Insere o teu domínio (ex: `rehab.pt`)
4. Adiciona os registos DNS fornecidos pelo Resend:
   - **SPF** (TXT)
   - **DKIM** (TXT)
   - **DMARC** (TXT)
5. Aguarda verificação (pode demorar até 48h, mas normalmente é rápido)

### Opção B: Usar domínio de testes (Para desenvolvimento)

O Resend permite usar `onboarding.resend.dev` para testes sem verificar domínio:
- **Só envia emails para o teu email de registo**
- Bom para desenvolvimento local
- Não funciona em produção

## 3. Obter API Key

1. No dashboard, vai a **"API Keys"**
2. Clica **"Create API Key"**
3. Dá um nome (ex: `rehab-production` ou `rehab-dev`)
4. Seleciona as permissões:
   - ✅ **Send access** (obrigatório)
   - ❌ Domains (não necessário)
5. Clica **"Add"**
6. **COPIA A KEY** (começa com `re_...`) - só aparece uma vez!

## 4. Configurar no Projeto

Adiciona as variáveis ao `.env`:

```bash
# Email Configuration
RESEND_API_KEY=re_your_actual_api_key_here
EMAIL_FROM=REHAB <noreply@rehab.pt>
```

**Notas:**
- Se usares domínio próprio: `EMAIL_FROM=REHAB <noreply@teudominio.com>`
- Se usares domínio de testes: `EMAIL_FROM=REHAB <onboarding@resend.dev>`

## 5. Testar

### Teste Local (Sem API Key)

Se não configurares `RESEND_API_KEY`, o sistema funciona em **DEV MODE**:
- Não envia emails reais
- Mostra link de verificação nos logs do servidor
- Útil para desenvolvimento sem configurar Resend

```bash
# Logs do terminal backend
[Email] DEV MODE - Verification link: http://localhost:5173/verificar?token=xxxxx
```

### Teste com Resend

1. Certifica-te que `RESEND_API_KEY` está no `.env`
2. Reinicia o backend: `npm run dev:api`
3. Faz um checkout ou pede recuperação de password
4. Verifica o email!

**Com domínio de testes:**
- Só recebes se o email for o mesmo da conta Resend
- Perfeito para testar localmente

**Com domínio próprio verificado:**
- Envia para qualquer email
- Pronto para produção!

## 6. Monitorizar Emails

No dashboard do Resend:
- **"Logs"** → Ver todos os emails enviados
- **"Analytics"** → Estatísticas de entrega
- **"Webhooks"** → Configurar notificações de bounce/delivery

## 7. Templates de Email

Os emails incluem:

### Email de Verificação
- Assunto: "Verifica o teu email - REHAB"
- Conteúdo: Link de verificação válido por 24h
- Design: Gradiente cyan-fuchsia com branding REHAB

### Email de Recuperação de Password
- Assunto: "Recupera a tua password - REHAB"
- Conteúdo: Link de reset válido por 1h
- Design: Gradiente amber-red com alerta de segurança

## 8. Customizar Emails

Para alterar os templates de email, edita:
```
server/services/emailService.js
```

Podes modificar:
- HTML/CSS inline
- Textos e mensagens
- Cores e design
- Informações adicionais

## 9. Limites e Pricing

### Free Tier (Grátis)
- **3.000 emails/mês**
- Todos os recursos
- Sem cartão de crédito necessário

### Pro ($20/mês)
- **50.000 emails/mês**
- $1 por cada 1.000 emails adicionais
- Prioridade no suporte

Para a maioria dos projetos, o free tier é suficiente!

## 10. Troubleshooting

### "Email not sent - DEV MODE"
✅ Normal se não tiveres `RESEND_API_KEY` configurado
→ Os links aparecem nos logs do servidor

### "Failed to send email"
❌ Verifica:
- API Key está correta no `.env`
- Domínio está verificado (se não for `onboarding@resend.dev`)
- Backend foi reiniciado após adicionar a key

### "Email não chegou"
🔍 Verifica:
- **Spam/Junk** folder
- Dashboard do Resend → Logs (vê se foi enviado)
- Se usas domínio de testes, só funciona para o teu email

### "Invalid API key"
- Copia a key completa (começa com `re_`)
- Não adiciona espaços antes/depois
- Cria nova key se perdeste a anterior

## 11. Produção

Para ir para produção:

1. ✅ Verifica domínio próprio no Resend
2. ✅ Cria API Key de produção
3. ✅ Adiciona `RESEND_API_KEY` nas variáveis de ambiente do servidor
4. ✅ Configura `EMAIL_FROM` com teu domínio
5. ✅ Testa envio de email em staging antes de deploy
6. ✅ Monitoriza logs do Resend após deploy

## Recursos

- 📚 [Resend Docs](https://resend.com/docs)
- 🎨 [Email Templates](https://resend.com/emails)
- 🔧 [Node.js SDK](https://resend.com/docs/send-with-nodejs)
- 💬 [Resend Discord](https://resend.com/discord)
