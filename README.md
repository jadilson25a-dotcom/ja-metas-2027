# JA Metas 2027

App Android de gestão de metas para 2027. Em português, grátis e funciona sem internet.

**Baixar:** abra [Releases](../../releases/latest) e toque em `JA-Metas-2027.apk` (Android 8 ou mais novo).

## O que tem
- Metas com marcos ou com valor numérico, prazo, prioridade e diário de bordo
- Roadmap por trimestre, gráficos e ritmo do ano
- Hábitos com "+1 hoje" e sequência de dias
- Revisão mensal, relatório e backup em arquivo
- Saudação com o seu nome (toque na canetinha para mudar) e palavra do dia

Os dados ficam só no aparelho.

## Montar
`cd web && npm install && node montar.mjs` gera `web/dist`, que também pode ser publicado como PWA.
Para o APK, crie a sua própria chave (`android/chave.jks` e `android/senha.txt`) e rode `bash android/montar.sh`. A chave oficial não fica neste repositório.

Criado por Jadilson Alves.
