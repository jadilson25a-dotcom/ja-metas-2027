# JA Metas 2027

App Android de gestão de metas para 2027. Em português, grátis e funciona sem internet.

## [Baixar o APK](https://github.com/jadilson25a-dotcom/ja-metas-2027/raw/main/JA-Metas-2027.apk)

Versão 2.7, para Android 8 ou mais novo. Depois de baixar, abra o arquivo no celular. Se o Android pedir, autorize instalar apps desta fonte.

## O que tem
- Metas com marcos ou com valor numérico, prazo, prioridade e diário de bordo
- Roadmap por trimestre, gráficos e ritmo do ano
- Hábitos com "+1 hoje" e sequência de dias
- Leitura da Bíblia em 365 dias, do Gênesis ao Apocalipse, marcando cada versículo
- Revisão mensal, relatório e backup em arquivo
- Saudação com o seu nome (toque na canetinha para mudar) e palavra do dia

Os dados ficam só no aparelho.

## Montar
`cd web && npm install && node montar.mjs` gera `web/dist`, que também pode ser publicado como PWA.
Para o APK, crie a sua própria chave (`android/chave.jks` e `android/senha.txt`) e rode `bash android/montar.sh`. A chave oficial não fica neste repositório.

Criado por Jadilson Alves.
