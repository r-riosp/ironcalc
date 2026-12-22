# IronCalc

Aplicação web **mobile-first** para cálculo de **1RM estimado** (fórmula de Epley), tabela de cargas por porcentagem arredondadas para múltiplos de **2 kg**, **cronômetro de descanso integrado** com alerta visual + vibração segura e **histórico local** no `localStorage`.

Construída com **Next.js (App Router)**, **TypeScript** e **Tailwind CSS**, sem backend e sem variáveis de ambiente — pronta para deploy automático na Vercel.

## Funcionalidades

- **Calculadora de 1RM (Epley)**: `1RM = peso * (1 + reps / 30)` com tabela de cargas úteis (`60%`, `70%`, `75%`, `80%`, `85%`, `90%`, `95%`) arredondadas para múltiplos de `2 kg`.
- **Registro de exercício com validação**: presets rápidos (`Agachamento`, `Supino`, `Terra`) + nome customizado (`Outro`), botões táteis de ajuste (`±2 kg`, `±1 rep`) e feedback visual claro para entradas vazias, zero, negativas ou inválidas.
- **Cronômetro de descanso integrado**: presets de `60s`, `90s`, `120s` e `180s`, controles `Iniciar`/`Pausar`/`Resetar`, ajustes rápidos `-15s`/`+15s`, alerta visual intenso global ao chegar em `00:00` e vibração via `navigator.vibrate` com fallback seguro.
- **Histórico local persistente**: salva os últimos `15` registros no `localStorage`, com carregamento rápido na calculadora, exclusão individual e limpeza completa com confirmação.
- **Ergonomia mobile-first (390px)**: tema escuro minimalista de alto contraste, navegação fixa na zona do polegar e zero dependências externas desnecessárias.

## Arquitetura

```text
src/
├── app/
│   ├── globals.css           # Tokens do tema escuro minimalista e animação de alerta
│   ├── layout.tsx            # Metadata, viewport e fontes Geist / Geist Mono
│   └── page.tsx              # Página raiz (App Router)
├── components/
│   ├── IronCalcApp.tsx       # Shell principal, navegação inferior e estado do timer/histórico
│   ├── CalculatorPanel.tsx   # Formulário, validação, 1RM estimado e tabela de porcentagens
│   ├── RestTimerPanel.tsx    # Cronômetro com presets, ±15s, alerta visual e feedback tátil
│   └── HistoryPanel.tsx      # Listagem dos últimos 15 registros com exclusão individual/total
└── lib/
    ├── epley.ts              # Fórmula de Epley, arredondamento 2 kg, validação e formatadores
    ├── storage.ts            # Persistência hydration-safe (useSyncExternalStore) no localStorage
    └── haptics.ts            # Wrapper seguro de navigator.vibrate com fallback
```

## Como rodar localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

## Verificação de qualidade

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Deploy na Vercel

O projeto não requer variáveis de ambiente nem serviços externos. Basta importar o repositório na Vercel com o preset padrão do Next.js.
