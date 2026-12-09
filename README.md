# Estante

Uma estante virtual, minimalista, para os livros que você leu.

- **Estante** com as capas, filtros por status (lidos, lendo, quero ler), por **gênero** e favoritos, busca e ordenação
- **Adicionar livros** de 4 jeitos: buscando pelo nome (Google Books + Open Library), **escaneando o código de barras** (ISBN) com a câmera, **tirando foto da capa** (o app lê o título e procura o livro; a foto pode virar a capa) ou cadastrando manualmente
- **Avaliação com 5 estrelas** clicáveis, anotações e favoritos
- **Meu ano**: livros e páginas lidas no ano, páginas por dia, nota média, **meta de leitura** com ritmo, gráfico de **páginas por mês**, **linha do tempo** com os livros lidos em cada mês, gêneros mais lidos e destaques
- Progresso de leitura (página atual) para os livros que estão sendo lidos
- Importação do CSV do Goodreads e exportação em CSV
- Funciona no celular como app (Adicionar à tela de início) e tem modo escuro automático

## Tecnologias

React + Vite, Supabase (Auth, Postgres com RLS e Storage), `@zxing/browser` (código de barras), `tesseract.js` (leitura da capa).

## Rodar localmente

```bash
npm install
npm run dev
```

As credenciais públicas do Supabase ficam em `src/config.js` (ou em `.env`, veja `.env.example`). O esquema do banco está em `supabase/migrations/`.

## Publicar

A cada push na branch `main`, o GitHub Actions publica o site no GitHub Pages
(em *Settings → Pages*, escolha **Source: GitHub Actions**).

No Supabase, em *Authentication → URL Configuration*, coloque o endereço do site
em **Site URL** e em **Redirect URLs**, para os links de confirmação de e-mail funcionarem.
