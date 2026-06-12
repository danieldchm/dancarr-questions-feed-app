# AI/R Questions Feed

O **AI/R Questions Feed** é uma plataforma interativa de perguntas e respostas (Q&A) desenvolvida especificamente para apresentações, conferências, *all-hands meetings* e eventos corporativos. 

Inspirado em ferramentas como o Dory, mas construído com a identidade visual da **AI/R (Avenue Code)**, o projeto foca em **alta legibilidade para projetores**, **interatividade em tempo real** e **fácil moderação**, eliminando a necessidade de passar o microfone pela plateia.

---

## 📖 O que é o projeto?

É uma aplicação web que permite que o público de um evento interaja ativamente com o palestrante. Em vez de interromper a apresentação, os participantes acessam um link ou leem um QR Code para enviar perguntas, votar nas dúvidas de outros colegas, adicionar comentários e até mesmo enviar reações (emojis) que aparecem voando no telão.

Tudo isso ocorre em **tempo real** e possui suporte **bilíngue** (Português e Inglês), podendo ser alternado diretamente na interface de forma dinâmica.

---

## ⚙️ Como funciona? (Arquitetura)

O sistema foi construído pensando em portabilidade, performance e segurança.

- **Stack Tecnológico**: Desenvolvido com **Next.js 16** (App Router), **React 19** e **TypeScript**.
- **Persistência de Dados (JSON Local)**: A aplicação **não** exige um banco de dados externo (como PostgreSQL ou MongoDB). Todo o estado das sessões, perguntas e interações é salvo de forma atômica em arquivos `.json` na pasta `/data/sessions`. Isso torna o deploy incrivelmente simples e barato (ideal para rodar via Docker ou GCP Cloud Run com volume montado).
- **Tempo Real**: Utiliza um mecanismo otimizado de *polling* nos clientes para garantir que novas perguntas, votos, comentários e emojis apareçam quase instantaneamente nas telas de todos, sem a complexidade de manter conexões WebSocket abertas no servidor.
- **Arquivamento Automático ("Virada do Dia")**: As sessões têm uma vida útil estrita focada no evento do dia. Ao cruzar a meia-noite (baseado no horário de criação versus o dia atual), o sistema bloqueia e **arquiva** a sessão automaticamente. Sessões arquivadas tornam-se "somente leitura" — ninguém mais pode enviar ou votar em perguntas.

---

## 🚀 Como utilizar?

O sistema possui duas visões principais: a do **Participante** (celular/notebook) e a do **Host/Projetor** (telão).

### 👨‍🏫 Para o Apresentador / Host (Moderação)
1. **Criar uma Sessão**: Na página inicial, insira um título, uma descrição opcional e uma **senha de host**. Esta senha é o que garante que apenas você tenha poderes de moderação.
2. **Compartilhar com o Público**: A aplicação gera automaticamente um **QR Code** e um link curto. Coloque o QR Code no primeiro slide da sua apresentação.
3. **Modo Projetor (Admin)**: Clique no ícone de "Escudo" (Moderação) na página inicial ou acesse via aba superior. No modo projetor, você verá uma tela de alto contraste (fundo branco, fontes limpas *Inter*) ideal para telões.
4. **Responder e Destacar**: Ao clicar em "Responder" em uma pergunta, ela ganha destaque no telão. 
5. **Comentários ao Vivo**: Enquanto uma pergunta está em destaque, o telão exibe um feed em tempo real com comentários do público discutindo aquela dúvida.
6. **Limpeza e Exclusão**: No painel do host, você pode excluir perguntas individuais, "Limpar Tudo" ou clicar no botão vermelho **Excluir Sessão** para deletar o arquivo do servidor permanentemente.

### 🙋‍♀️ Para os Participantes
1. **Acessar**: Basta ler o QR Code no telão com a câmera do celular.
2. **Enviar Perguntas**: Escreva sua dúvida. Você pode optar por enviá-la de forma **Anônima** se preferir.
3. **Votar**: Viu uma pergunta interessante? Clique na setinha para cima (upvote). As perguntas com mais votos sobem para o topo da fila do apresentador.
4. **Comentar**: Clique em uma pergunta para abrir a "thread" e participar da discussão em texto.
5. **Reagir (Emojis)**: Durante a apresentação de uma pergunta, botões de emojis ficarão disponíveis. Ao clicar neles, animações flutuantes de emojis aparecerão na tela do telão em tempo real!

---

## 🛠 Instalação e Deploy Local

Para rodar a aplicação em sua própria máquina ou servidor:

### Pré-requisitos
- **Node.js** v18+ ou **Docker**.

### Opção 1: Rodando via Docker (Recomendado)
A forma mais fácil de subir o sistema garantindo que os dados não sejam perdidos é utilizando o **Docker Compose**. Ele criará um volume seguro para seus arquivos JSON.

```bash
# Constrói a imagem e sobe o container em segundo plano
docker compose up -d --build
```
Acesse `http://localhost:8080` no navegador.

### Opção 2: Rodando via NPM local
```bash
# Instala as dependências
npm install

# Inicia o servidor de desenvolvimento
npm run dev

# (Ou) Inicia a versão otimizada de produção
npm run build
npm start
```
Acesse `http://localhost:3000` no navegador. *(Nota: a pasta `data/sessions` será criada automaticamente na raiz do projeto).*

---

## 👥 Créditos

Idealizado, desenhado e desenvolvido para a AI/R por **Daniel Carrança · AI/R Avenue Code**.
