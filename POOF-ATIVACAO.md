# Poof — ativação da integração V4.9

A página do GitHub Pages é estática e pública. A API Poof exige chave secreta; **não cole a chave no HTML, GitHub, chat ou navegador do cliente**. O Worker incluído mantém a chave apenas no servidor.

1. Crie conta Free em https://dash.poof.bg/ e copie a chave diretamente do painel para a configuração de segredo do servidor.
2. Em https://dash.cloudflare.com/ crie um Worker JavaScript (Workers & Pages) e substitua o código de exemplo por `poof-worker.js`. Publique.
3. Nas configurações do Worker (Variables and Secrets), crie dois segredos: `POOF_API_KEY` com a chave Poof e `ACCESS_TOKEN` com uma senha aleatória forte e exclusiva, de no mínimo 24 caracteres. Não coloque valores reais no código. Publique a configuração.
4. Copie o endereço HTTPS do Worker (https://nome.subdominio.workers.dev), abra a Central, expanda Configurar Poof, informe o endereço e o código de acesso ACCESS_TOKEN (não a chave Poof).
5. Clique em Consultar saldo. Depois selecione um PNG/JPG e clique em Remover fundo com Poof.

O Worker permite o origin https://nibu3500.github.io e exige o código de acesso em cada chamada. Só processa contas Poof Free sem recarga automática, arquivos de até 20 MB, PNG/JPG, e confere o saldo antes da remoção. Não faz retentativas automáticas. O código de acesso fica apenas no campo da página durante a sessão; o endereço do Worker pode ser lembrado localmente. Não compartilhe o código. Revogue/rotacione os segredos se houver suspeita de exposição. O processamento envia a imagem ao Poof. A prévia e exportação são feitas no navegador. A integração depende da implantação do Worker e ainda precisa de teste real com uma conta Poof. Acesse o removedor manual oficial pelo atalho enquanto isso.

Referências: https://docs.poof.bg/quickstart, https://docs.poof.bg/api-reference/remove-background, https://docs.poof.bg/api-reference/account.
