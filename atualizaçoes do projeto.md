### V1.02.05 (2026-12-16) - Sofia/MCP: poder total com confirmacao force=true para delete_team, delete_vehicle, delete_equipment, delete_catalog_service e delete_service_request
- **Release:** Site + Hub RRD.

### V1.02.04 (2026-12-16) - Sofia/MCP: list_archived_clients, unarchive_client, create_service_request, clientId no financeiro e mensagem clara para valor negativo
- **Release:** Site + Hub RRD.

### V1.02.03 (2026-12-16) - Correcoes Sofia/MCP: agenda por periodo, MES_ANTERIOR financeiro, cobertura, id equipes, deduplicacao CRM, validacao rascunhos e exclusao
- **Release:** Site + Hub RRD.

# Atualizações do Projeto — RR Desentupidora

## V1.02.02 — 2026-12-04 — Upgrade de Segurança Next.js (`16.4.3 → 16.5.0`)

**Commit:** `release: Version V1.02.02`
**Tipo:** PATCH — Atualização de segurança do framework Next.js para `16.5.0`, zerando todos os 7 avisos moderados do `npm audit`.

### O que mudou:
- **Segurança & Dependências:**
  - Atualizado `next` de `16.4.3` para `16.5.0` (com `package-lock.json` sincronizado via `--save-exact --ignore-scripts`).
  - `npm audit` zerado (`0` vulnerabilidades em todo o projeto, mitigando os 7 advisories da faixa `16.0.0 <= 16.4.4`, incluindo exposição `HttpOnly` em Edge, bypass SVG em otimização de imagem e encaminhamento em self-hosted).
- **Validação:**
  - `npx tsc --noEmit`, `npm run test:unit` e `npm run build` validados com `next@16.5.0`.

## V1.02.01 — 2026-12-04 — Correções P0/P1/P2 e Hardening de Recuperação de Senha

**Commit:** `release: Version V1.02.01`
**Tipo:** PATCH — Correção de links quebrados, semântica REST em serviços, governança SSR de Sofia, títulos de página e trava de origem na recuperação de senha.

### O que mudou:
- **Hardening de Origem na Recuperação de Senha:**
  - Portado `resolveRecoveryOrigin`, `RECOVERY_ALLOWED_HOSTS` (`['rrd.vibedocode.pro']`), `RECOVERY_FALLBACK_ORIGIN` e `RRD_PUBLIC_BASE_URL` para `src/lib/password-recovery.ts` e `.env.example`.
  - Rotas `POST /api/settings/people/[id]/password-recovery` (preservando `legacyPeopleGuard()`) e `POST /api/internal/password-recovery` passam a resolver a origem exclusivamente por configuração allowlisted (nunca via `req.nextUrl.origin` / `Host` header).
- **Leads (`/portal/leads`):**
  - Corrigidos links 404 `/portal/leads/${lead.id}/editar` em `LeadsClient.tsx` para `/portal/leads/${lead.id}?edit=1` com `prefetch={false}`.
  - Suporte a `searchParams.edit` em `portal/leads/[id]/page.tsx` e `initialEdit` em `LeadDetailClient.tsx` para abrir a ficha já em modo de edição.
- **Catálogo de Serviços (`PATCH /api/services/[id]`):**
  - Validador parcial dedicado em `src/lib/validation/services.ts` (`parseServicePatchPayload` e `isValidServiceId`).
  - Atualizações parciais (preço, status, descrição, etc.) não exigem mais `name` e preservam campos omitidos.
- **Governança SSR da Sofia (`/portal/settings/sofia`):**
  - Gate obrigatório `requireLocalPermission('settings.manage')` antes de qualquer consulta ao banco em `settings/sofia/page.tsx`.
  - Removido `db.insert(...).onConflictDoNothing()` do carregamento SSR da página; bootstrap em banco vazio delegado via `GET /api/settings/sofia-profiles` autorizado no `SofiaProfileEditor.tsx`.
- **Metadados de Navegação:**
  - Adicionado `export const metadata = { title: '...' }` em `contatos/page.tsx`, `agenda/page.tsx`, `financeiro/contas/page.tsx` e `settings/google/page.tsx`.
- **Testes:**
  - Novos testes automatizados em `password-recovery-origin.test.ts`, `service-patch.test.ts` e `portal-p1-fixes.test.ts`.

## V1.02.00 — 2026-11-12 — Reformulação Visual VDC-pro-Dashboard (Eliminação do AI Slop)

**Commit:** `release: Version V1.02.00`
**Tipo:** MINOR — Redesign Completo do Hub RRD baseado nos padrões mundiais Midday, Dub.co, Supabase Studio e Linear.

### O que mudou:
- **Design System Enterprise (VDC-pro-Dashboard):**
  - Substituição formal do fundo azul-marinho lavado (`#050d1a`) pela paleta **Titanium Dark** (`#09090b` canvas e `#121215` superfícies).
  - Adoção sistemática de **micro-bordas translúcidas de precisão** (`border-white/[0.08]`) e relevo zenital com luz superior (`shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]`).
  - Banimento definitivo de grades repetitivas de 4 cards "bento genéricos" com ícones redondos coloridos.
- **Régua Contínua de Métricas (Metric Strip):**
  - Métricas integradas em fita horizontal unificada com divisores de 1px e status em micro-dots suaves (emerald, amber, cyan, rose).
- **Tabelas de Alta Densidade (High-Density Data Tables):**
  - Transformação das listas de cards amadores em tabelas densas, ordenáveis e compactas (38-42px de altura por linha), com tipografia numérica tabular (`font-mono tabular-nums tracking-tight`).
- **Telas Reformuladas:**
  - `PortalLayout` e Sidebar: nova navegação monocromática refinada, breadcrumbs contextuais e tags de versão discretas.
  - `Serviços`: tabela densa com busca dinâmica em tempo real, tabs de status e alternador de visualização.
  - `Chamados`: tabela de ordens de serviço com busca debounced, código `#OS-XXXX` em mono, prioridade e ações rápidas.
  - `Dashboard Executivo`: faturamento, despesas e KPIs operacionais em régua contínua com comparativo e gráfico de barras polido.
  - `CRM Clientes`: tabela com LTV acumulado, pendências em destaque financeiro e gestão de clientes arquivados.
  - `Leads`: pipeline pré-atendimento comercial com contadores e tabela de qualificação.
  - `Contatos`: lista de pessoas com avatar de iniciais, atalho direto para a empresa no CRM e formulário elegante.
  - `Estoque & Almoxarifado`: controle de insumos com avisos de nível crítico e botões de ajuste de entrada/saída.
  - `Gestão Financeira`: conciliação mensal/anual, receitas, despesas e documentos fiscais em alta densidade.
  - `Propostas Comerciais`: métricas de pipeline e tabela de aprovação/recusa.
- **Garantia de Qualidade:**
  - 100% de conformidade TypeScript (`npx tsc --noEmit` com 0 erros).
  - 100% dos testes unitários passando (329/329).
  - Build de produção compilado com sucesso para todas as 38 rotas do App Router.

## V1.01.00 — 2026-11-12 — Módulo Operacional: Colaboradores, Equipes Flexíveis e Custos em OS

**Commit:** `release: Version V1.01.00`
**Tipo:** MINOR — Gestão de colaboradores individuais, equipes dinâmicas com veículos e apuração de custos/materiais em OS com blindagem para o cliente.

### O que mudou:
- Modelagem de dados: tabelas `collaborators`, `service_request_materials`, `service_request_expenses` e alteração em `teams` e `service_requests` (migração `0023`).
- Painel de Gestão Operacional em `/portal/operacional` com abas para colaboradores, equipes e frotas.
- Cálculo de margem de lucro operacional em tempo real nas Ordens de Serviço.
- Emissão de PDF com blindagem absoluta (zero vazamento de custos internos para clientes e condomínios).

## V0.13.00 — 2026-09-30

### Added
- Adiciona o módulo independente de Leads: cadastro obrigatório por nome e telefone, identificação normalizada, consulta e acompanhamento no Portal.
- Adiciona solicitações e propostas comerciais próprias de Leads, mantendo o fluxo de Clientes existente inalterado.
- Converte Lead aprovado para Cliente somente de forma transacional, auditável e idempotente; em duplicidade ambígua do CRM legado, bloqueia a conversão para revisão comercial em vez de criar dado incerto.
- Inclui navegação de Leads para desktop e mobile, com permissões locais de CRM.

### Database
- Inclui somente a migration aditiva `0020_leads_isolated.sql`, com tabelas e índices `lead_*`; nenhuma tabela, coluna, restrição ou dado do CRM legado foi alterado.
- A migration está versionada e validada em PostgreSQL descartável, mas não foi aplicada no banco de produção neste release.

### Verification
- Revisão independente aprovada após validações de concorrência para aprovação, proposta e conversão.
- 86 testes unitários, 94 testes de segurança, TypeScript, build de produção e `git diff --check` aprovados.

> Seguir norma VibeDoCode: `V[MAJOR].[MINOR].[PATCH]`

## V0.10.00 — 2026-09-04 — Lançamento do Hub RRD (MVP Interno Operacional)

**Commit:** `release: Version V0.10.00`
**Tipo:** MINOR — Fundação e Sistema Operacional de Campo da RR Desentupidora (Auth Server-side + Drizzle ORM + CRM + Chamados + PDFs Canônicos + Sofia WhatsApp API)

### O que mudou
- **Arquitetura & Fundação do Hub RRD:**
  - Sistema operacional sob medida construído no App Router (`/portal/*`) para gestão de atendimentos em Niterói e Região Metropolitana.
  - Conexão relacional persistente via **Drizzle ORM + PostgreSQL** (`src/db/index.ts` e `src/db/schema.ts`).
  - Isolamento total do Hub RRD (sem dependências ou cruzamentos de banco com outros projetos).
- **Autenticação Server-Side Real:**
  - Login autenticado via `POST /api/auth/login` com hash seguro **scrypt nativo Node.js**.
  - Sessão gravada em banco (`sessions`) e protegida por cookie **`HttpOnly`**, `Secure` e `SameSite=Lax` (`src/lib/auth.ts`).
  - **`middleware.ts`** interceptando e protegendo todas as rotas `/portal/*` no servidor.
  - Script de seed seguro (`scripts/seed-rafael.ts`) para cadastro do operador master **Rafael** (`5521996699191`) via `INITIAL_RAFAEL_PASSWORD` do `.env` (zero senhas ou hashes expostos no repositório).
- **Schema Operacional Relacional (`schema.ts`):**
  - Tabelas: `users`, `sessions`, `clients`, `client_addresses`, `service_requests`, `official_documents`, `attachments`, `sofia_events`, `teams`, `vehicles`, `equipment`.
  - Normalização de telefone (`normalizedPhone`), notas de acesso de imóvel (subsolo/VACOL), snapshot imutável em JSONB (`documentPayloadSnapshot`) e índices otimizados.
- **Módulos da Interface Operacional (`/portal`):**
  - **`/portal/login`:** Interface executiva server-side com feedback de erros e redirecionamento pós-login.
  - **`/portal/dashboard`:** Visão geral operacional com métricas em tempo real (Clientes, Chamados Pendentes, Rascunhos da Sofia e Documentos).
  - **`/portal/crm` & `/portal/crm/novo`:** Cadastro e busca instantânea de clientes (PF/PJ/Restaurantes/Condomínios) por telefone normalizado e bairro.
  - **`/portal/chamados` & `/portal/chamados/novo`:** Abertura e controle de ordens de serviço por prioridade (Normal / Urgente 24h).
  - **`/portal/documentos` & `/portal/documentos/preview/[id]`:** Central de documentos com snapshot congelado e visualizador fiel para impressão PDF.
  - **`/portal/sofia-drafts`:** Fila de revisão de áudios e mensagens capturados pela Sofia no WhatsApp, permitindo emissão do PDF oficial em 1 clique pelo Rafael.
  - **`/portal/settings`:** Configurações de equipes de campo, frota própria (Vácuo / VACOL), equipamentos e política de garantia.
- **Endpoint Seguro da Sofia (WhatsApp API):**
  - `POST /api/sofia/dispatch` com validação **Zod**, secret Bearer, `Idempotency-Key` e verificação do telefone do Rafael (`5521996699191`).
  - Suporte a dados incompletos via status `PENDING_REVIEW` com link direto para a central `/portal/sofia-drafts`.
- **Gerador de PDFs Canônicos Fiel:**
  - Templates HTML/CSS fiéis aos modelos oficiais em `Docs Modelos/Recibo_de_Pagamento_RRD.pdf` e `Ordem_de_Servico_Relatorio_Tecnico_RRD.pdf`.
  - Suporte a visualização no navegador e salvamento/impressão em PDF A4 sem distorções.
- **Build & Versionamento:**
  - Compilação estática e dinâmica verificada com **0 erros** (`npm run build`).
  - Versão atualizada para **`V0.10.00`** em `package.json`, `package-lock.json` e `src/lib/version.ts`.

---

## V0.05.01 — 2026-09-04 — Fotografias da Frota Limpas (Sem Banners de Anúncio) + Logo Oficial Aplicada

**Commit:** `release: Version V0.05.01`
**Tipo:** PATCH — Recriação/Tratamento das fotografias da frota KON com remoção de textos publicitários e estampagem da marca oficial RR em alta definição

### O que mudou
- **Fotografias de Frota Limpas (`site/public/assets/clean/`):**
  - Processadas as 6 principais fotografias operacionais da pasta `Criativos do KON` via script de corte inteligente e tratamento de contraste
  - Removidos banners e textos publicitários sobrepostos das imagens originais, isolando os caminhões heavy-duty, veículos compactos VACOL, equipamentos de sucção e equipe uniformizada
  - Estampagem da marca oficial `Logo Horizontal RR` sobreposta com alta definição e acabamento webp
- **Navegação & Build:**
  - `page.tsx` atualizado para exibir as novas imagens limpas na seção `Frota Real` (`#frota`)
  - `npm run build` static validado com 0 erros (5/5 páginas)

---

## V0.05.00 — 2026-09-04 — Marca Oficial RR, Galeria da Frota Real KON & Medidor Circular de Scroll

**Commit:** `release: Version V0.05.00`
**Tipo:** MINOR — Identidade oficial (Logo Horizontal + Favicon), Galeria da Frota Real (`#frota`) e Botão Voltar ao Topo com indicador de scroll

### O que mudou
- **Identidade Oficial da Marca:**
  - `site/public/assets/logo-horizontal.png`: Aplicada no Header, Footer e PortalGate com suporte retina/HD
  - `site/public/favicon.jpg`: Configurado via `metadata.icons` em `layout.tsx`
- **Seção "Nossa Frota Própria & Operação Real" (`#frota`):**
  - Galeria visual com 6 fotografias reais da operação RR em Niterói extraídas da pasta `Criativos do KON`
  - Apresentação de caminhões heavy-duty, equipe uniformizada, veículos compactos e equipamentos de hidrojateamento
- **Botão Voltar ao Topo + Medidor Circular de Scroll:**
  - Componente flutuante no canto inferior direito com anel de progresso em SVG preenchido de 0% a 100% conforme a rolagem do usuário
  - Suporte a rolagem suave (`smooth scroll`) de volta ao topo e indicador com porcentagem no hover
- **Navegação & Menu:**
  - Header e Drawer Mobile atualizados com o atalho `Frota Real` (`#frota`)
- **Build & Versão:**
  - `npm run build` static compilado com sucesso (5/5 páginas)
  - Versão atualizada para `V0.05.00` em `version.ts` e `package.json`

---

## V0.04.00 — 2026-09-04 — Expansão Comercial: Seções Dedicadas de Hidrojateamento, Caixa de Gordura e VACOL Compacto

**Commit:** `release: Version V0.04.00`
**Tipo:** MINOR — Incorporação completa do acervo técnico/comercial nas seções dedicadas da Landing Page

### O que mudou
- **Hidrojateamento Profissional (`#hidrojateamento`):**
  - Seção técnica premium dedicada com badge de alta pressão (1.500 BAR) e 100% ecológica
  - Aplicações (Tubulações/Dutos, Drenos/Esgotos, Superfícies/Equipamentos, Resíduos Comerciais/Industriais)
  - Benefícios (sem química, redução de custos de manutenção, homologação INEA, certificações NR-33/NR-35)
  - Visual fotográfico HD (`/assets/hidro.png`) e CTA direto para orçamento via WhatsApp
- **Especialistas em Caixa de Gordura (`#caixa-de-gordura`):**
  - Seção com 4 Sinais de Alerta (Transbordamento, Mau Cheiro, Escoamento Lento, Pragas)
  - Processo de sucção e limpeza em 4 passos (Inspeção, Sucção a Vácuo, Rasparia & Hidro, Descarte INEA com Laudo Ambiental)
  - Quadro explicativo Manutenção Preventiva vs Emergencial para restaurantes, condomínios e residências
- **VACOL Compacto (`#vacol-compacto`):**
  - Apresentação do diferencial exclusivo da frota própria RR para garagens subterrâneas (subsolos) e ruas estreitas de Niterói/São Gonçalo
  - Grid de 6 vantagens (Acesso a locais restritos, Zero bloqueio de vias, Agilidade, Alta potência de sucção, Menos transtorno, Multisserviços)
- **Navegação:**
  - Header e Drawer Mobile atualizados com os links diretos para as 3 novas seções
- **Build & Versão:**
  - `npm run build` static compilado com sucesso (5/5 páginas)
  - Versão atualizada para `V0.04.00` em `version.ts` e `package.json`

---

## V0.03.01 — 2026-09-04 — Geração de Assets Visuais High-Res & Deploy Ready

**Commit:** `release: Version V0.03.01`
**Tipo:** PATCH — Assets visuais ultra high-res (Logo 3D e Hero photograph) + Selos INEA/NR-33/NR-35 em site/public

### O que mudou
- **Assets visuais gerados com IA (`generate_image`):**
  - `/assets/rr-logo.webp` / `rr-logo.png`: Logo 3D monograma moderno cromado azul cyan/royal com gota d'água sob fundo dark navy (#050d1a)
  - `/assets/hero.png`: Fotografia dramática e cinematográfica de técnico especialista em operação de hidrojateamento com van e iluminação cyan em Niterói
- **Selos Regulatórios:**
  - Cópia dos selos oficiais de homologação (`inea.png`, `nr33.png`, `nr35.jpeg`) para `site/public/images/`
- **Validação de Build:**
  - `npm run build` executado com sucesso (5/5 static pages)
  - Versão atualizada para `V0.03.01` em `version.ts` e `package.json`

---

## V0.03.00 — 2026-09-04 — Efeito UAU: Redesign Completo do Site Público

**Commit:** `release: Version V0.03.00`
**Tipo:** MINOR — Redesign visual completo + novas funcionalidades de conversão

### O que mudou
- **globals.css:** Design System completo — tokens CSS (`--rr-bg`, `--rr-cyan`, `--rr-royal`, `--rr-danger`, `--rr-success`), glassmorphism (`.glass`, `.glass-strong`, `.glass-hover`), animações (`pulse-dot`, `pulse-ring`, `shake`, `float-up`), `cert-badge`, `area-pill`, scrollbar estilizada
- **layout.tsx:** Fontes Google (Outfit + Plus Jakarta Sans) via `next/font/google`, SEO metadata completo com OG, canonical e robots
- **page.tsx:** Rewrite completo da landing page — Hero com badge 24h pulsante + contadores animados + visual glassmorphism; Seção Serviços (6 cards); Diferenciais + Selos INEA/NR-33/NR-35 com hover 3D; Avaliações Google 5★; Áreas com pills; Widget de Orçamento com WhatsApp dinâmico (seleção de serviço, tipo de local, urgência 24h); CTA Final com garantia; Footer institucional; FloatingWhatsApp com pulso; Header com drawer mobile + scroll opacity; ProgressBar de leitura
- **PortalGate.tsx:** Redesign executivo premium — ícone de cadeado, show/hide senha, shake animation no erro, rate limiting (3 tentativas → 30s lockout com contador regressivo), estado de sucesso com Unlock animado
- **version.ts:** Bumped V0.02.01 → V0.03.00
- **.env.example:** Criado com `NEXT_PUBLIC_DEMO_HUB_PASS`

### Tasks executadas (vc-auto)
- 001: Setup Design System ✅
- 002-009: UI de todas as seções ✅
- 010: Scroll animations (Framer Motion) ✅
- 011: Widget WhatsApp dinâmico ✅
- 012: Auth Portal com rate limiting ✅
- 013: Header mobile + scroll ✅
- 014: SEO + versão + .env.example ✅
- 015: Build validado ✅ (zero erros TypeScript)

### Build
```
Route /         → 13.3 kB (First Load 168 kB) — Static ○
Route /portal   →  2.85 kB (First Load 157 kB) — Static ○
```

---

## V0.02.01 — 2026-09-04 — Setup Inicial do Projeto
- Estrutura Next.js 15 App Router + Tailwind v4 criada
- Configuração inicial da paleta, globais e versão
